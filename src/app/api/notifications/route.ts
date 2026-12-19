import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { normalizePhoneForNotification } from '@/lib/notifications';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface ViewerContext {
  portal: 'patient' | 'hospital' | 'doctor';
  viewerKey: string | null;
  userId: string | null;
  phone: string | null;
  district: string | null;
  hospitalId: string | null;
  doctorId: string | null;
}

async function resolveViewerContext(request: Request): Promise<ViewerContext> {
  const { searchParams } = new URL(request.url);
  const portalParam = searchParams.get('portal');
  const portal: 'patient' | 'hospital' | 'doctor' =
    portalParam === 'hospital' ? 'hospital' : portalParam === 'doctor' ? 'doctor' : 'patient';

  const session = await getSession().catch(() => null);
  const cookieStore = cookies();
  const doctorCookieId = cookieStore.get('cddoctor_session')?.value || null;

  let userPhone: string | null = null;
  let userDistrict: string | null = session?.district || null;

  if (session?.userId && session.userId !== 'super-admin-root' && session.userId !== 'demo-patient-user-01') {
    const dbUser = await db.user
      .findUnique({
        where: { id: session.userId },
        select: { phone: true, district: true },
      })
      .catch(() => null);
    if (dbUser?.phone) userPhone = normalizePhoneForNotification(dbUser.phone);
    if (dbUser?.district) userDistrict = dbUser.district;
  }

  const hospitalId = searchParams.get('hospitalId') || session?.hospitalId || null;
  const doctorId = searchParams.get('doctorId') || doctorCookieId || null;

  let viewerKey: string | null = null;
  if (portal === 'hospital') {
    viewerKey = hospitalId ? `hospital:${hospitalId}` : session?.userId ? `user:${session.userId}` : null;
  } else if (portal === 'doctor') {
    viewerKey = doctorId ? `doctor:${doctorId}` : null;
  } else {
    viewerKey = session?.userId ? `user:${session.userId}` : null;
  }

  return {
    portal,
    viewerKey,
    userId: session?.userId || null,
    phone: userPhone,
    district: userDistrict,
    hospitalId,
    doctorId,
  };
}

function buildAudienceWhere(ctx: ViewerContext) {
  const now = new Date();
  const activeTimeFilter = {
    isActive: true,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };

  if (ctx.portal === 'hospital') {
    return {
      AND: [
        activeTimeFilter,
        {
          OR: [
            { targetAudience: 'ALL' },
            {
              targetAudience: 'HOSPITALS',
              OR: [
                { targetHospitalId: null },
                ...(ctx.hospitalId ? [{ targetHospitalId: ctx.hospitalId }] : []),
              ],
            },
          ],
        },
      ],
    };
  }

  if (ctx.portal === 'doctor') {
    return {
      AND: [
        activeTimeFilter,
        {
          OR: [
            { targetAudience: 'ALL' },
            {
              targetAudience: 'DOCTORS',
              OR: [
                { targetDoctorId: null },
                ...(ctx.doctorId ? [{ targetDoctorId: ctx.doctorId }] : []),
              ],
            },
          ],
        },
      ],
    };
  }

  // Patient / Public Portal (Strictly isolate USER_PRIVATE to matching authenticated user/phone)
  const patientConditions: any[] = [
    {
      targetAudience: { in: ['ALL', 'PATIENTS'] },
      OR: [
        { targetDistrict: null },
        ...(ctx.district ? [{ targetDistrict: { contains: ctx.district } }] : []),
      ],
    },
  ];

  if (ctx.userId) {
    const privateMatches: any[] = [{ targetUserId: ctx.userId }];
    if (ctx.phone) {
      privateMatches.push({ targetPhone: ctx.phone });
    }
    patientConditions.push({
      targetAudience: 'USER_PRIVATE',
      OR: privateMatches,
    });
  }

  return {
    AND: [
      activeTimeFilter,
      { OR: patientConditions },
    ],
  };
}

export async function GET(request: Request) {
  try {
    const ctx = await resolveViewerContext(request);
    const whereClause = buildAudienceWhere(ctx);

    const rawNotifications = await db.notification.findMany({
      where: whereClause,
      include: ctx.viewerKey
        ? {
            states: {
              where: { viewerKey: ctx.viewerKey },
              select: { isRead: true, isDeleted: true },
            },
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 60,
    });

    const formatted = rawNotifications
      .filter((n: any) => !(n.states && n.states[0]?.isDeleted))
      .map((n: any) => {
        let parsedDetails: string[] | undefined = undefined;
        if (n.details) {
          try {
            const d = JSON.parse(n.details);
            if (Array.isArray(d)) parsedDetails = d;
          } catch {
            parsedDetails = [n.details];
          }
        }

        return {
          id: n.id,
          title: n.title,
          summary: n.summary,
          message: n.summary,
          details: parsedDetails,
          imageUrl: n.imageUrl || undefined,
          type: n.type,
          time: new Date(n.createdAt).toLocaleString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          }),
          createdAt: n.createdAt,
          expiresAt: n.expiresAt,
          link: n.link || undefined,
          actionText: n.actionText || undefined,
          targetAudience: n.targetAudience,
          isRead: Boolean(n.states && n.states[0]?.isRead),
        };
      });

    return NextResponse.json(
      {
        success: true,
        authenticated: Boolean(ctx.viewerKey),
        unreadCount: formatted.filter((n) => !n.isRead).length,
        notifications: formatted,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    console.error('Error loading notifications:', error);
    return NextResponse.json(
      { success: false, notifications: [], error: 'Failed to load notifications' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await resolveViewerContext(request);
    if (!ctx.viewerKey) {
      return NextResponse.json({ success: true, persisted: false });
    }

    const body = await request.json();
    const { id, action } = body;

    if (action === 'markAllRead') {
      const visible = await db.notification.findMany({
        where: buildAudienceWhere(ctx),
        select: { id: true },
      });

      await db.$transaction(
        visible.map((n) =>
          db.notificationState.upsert({
            where: {
              notificationId_viewerKey: {
                notificationId: n.id,
                viewerKey: ctx.viewerKey!,
              },
            },
            update: { isRead: true },
            create: {
              notificationId: n.id,
              viewerKey: ctx.viewerKey!,
              isRead: true,
              isDeleted: false,
            },
          })
        )
      );

      return NextResponse.json({ success: true, persisted: true });
    }

    if (id) {
      await db.notificationState.upsert({
        where: {
          notificationId_viewerKey: {
            notificationId: id,
            viewerKey: ctx.viewerKey,
          },
        },
        update: { isRead: true },
        create: {
          notificationId: id,
          viewerKey: ctx.viewerKey,
          isRead: true,
          isDeleted: false,
        },
      });
    }

    return NextResponse.json({ success: true, persisted: true });
  } catch (error: any) {
    console.error('Error updating notification state:', error);
    return NextResponse.json({ success: false, error: 'Failed to update notification' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const ctx = await resolveViewerContext(request);
    if (!ctx.viewerKey) {
      return NextResponse.json({ success: true, persisted: false });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const clearAll = searchParams.get('clearAll') === 'true';

    if (clearAll) {
      const visible = await db.notification.findMany({
        where: buildAudienceWhere(ctx),
        select: { id: true },
      });

      await db.$transaction(
        visible.map((n) =>
          db.notificationState.upsert({
            where: {
              notificationId_viewerKey: {
                notificationId: n.id,
                viewerKey: ctx.viewerKey!,
              },
            },
            update: { isDeleted: true, isRead: true },
            create: {
              notificationId: n.id,
              viewerKey: ctx.viewerKey!,
              isRead: true,
              isDeleted: true,
            },
          })
        )
      );

      return NextResponse.json({ success: true, persisted: true });
    }

    if (id) {
      await db.notificationState.upsert({
        where: {
          notificationId_viewerKey: {
            notificationId: id,
            viewerKey: ctx.viewerKey,
          },
        },
        update: { isDeleted: true, isRead: true },
        create: {
          notificationId: id,
          viewerKey: ctx.viewerKey,
          isRead: true,
          isDeleted: true,
        },
      });
    }

    return NextResponse.json({ success: true, persisted: true });
  } catch (error: any) {
    console.error('Error deleting notification for viewer:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete notification' }, { status: 500 });
  }
}
