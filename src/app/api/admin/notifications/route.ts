import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { isWebPushConfigured, sendWebPushNotification } from '@/lib/webPush';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const [notifications, hospitals, doctors] = await Promise.all([
      db.notification.findMany({
        where: {
          targetAudience: { not: 'USER_PRIVATE' },
        },
        include: {
          _count: {
            select: { states: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      db.hospital.findMany({
        where: { status: { in: ['ACTIVE', 'APPROVED'] } },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      db.doctor.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return NextResponse.json({
      success: true,
      notifications,
      hospitals,
      doctors,
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error fetching admin notifications:', error);
    return NextResponse.json({ success: false, error: 'Failed to load notifications' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();

    const {
      title,
      summary,
      details,
      imageUrl,
      type = 'system',
      link,
      actionText,
      targetAudience = 'ALL',
      targetHospitalId,
      targetDoctorId,
      targetDistrict,
      expiresInDays,
    } = body;

    if (!title?.trim() || !summary?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Title and message summary are required.' },
        { status: 400 }
      );
    }

    const validAudiences = ['ALL', 'PATIENTS', 'DOCTORS', 'HOSPITALS'];
    const audience = validAudiences.includes(targetAudience) ? targetAudience : 'ALL';

    let detailsJson: string | null = null;
    if (Array.isArray(details)) {
      const cleaned = details.map((d) => String(d).trim()).filter(Boolean);
      if (cleaned.length > 0) detailsJson = JSON.stringify(cleaned);
    } else if (typeof details === 'string' && details.trim()) {
      const lines = details
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0) detailsJson = JSON.stringify(lines);
    }

    let expiresAt: Date | null = null;
    const daysNum = Number(expiresInDays);
    if (expiresInDays !== null && expiresInDays !== '' && !Number.isNaN(daysNum) && daysNum > 0) {
      expiresAt = new Date(Date.now() + daysNum * 24 * 60 * 60 * 1000);
    }

    const notification = await db.notification.create({
      data: {
        title: title.trim(),
        summary: summary.trim(),
        details: detailsJson,
        imageUrl: imageUrl?.trim() || null,
        type: String(type || 'system'),
        link: link?.trim() || null,
        actionText: actionText?.trim() || null,
        targetAudience: audience,
        targetHospitalId: targetHospitalId || null,
        targetDoctorId: targetDoctorId || null,
        targetDistrict: targetDistrict?.trim() || null,
        isActive: true,
        expiresAt,
        createdBy: session.userId,
      },
    });

    revalidatePath('/notifications');
    revalidatePath('/');

    if (isWebPushConfigured() && (audience === 'ALL' || audience === 'PATIENTS')) {
      const subs = await db.pushSubscription.findMany({ take: 500 }).catch(() => []);
      for (const sub of subs) {
        const pushRes = await sendWebPushNotification(
          { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
          {
            title: notification.title,
            body: notification.summary,
            url: notification.link || '/notifications',
            tag: `admin-notif-${notification.id}`,
          }
        );
        if (pushRes.expired) {
          await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
        }
      }
    }

    return NextResponse.json({
      success: true,
      notification,
      message: 'Notification published successfully.',
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error creating notification:', error);
    return NextResponse.json({ success: false, error: 'Failed to create notification' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();
    const { id, isActive } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Notification ID is required' }, { status: 400 });
    }

    const updated = await db.notification.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
    });

    revalidatePath('/notifications');
    return NextResponse.json({ success: true, notification: updated });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ success: false, error: 'Failed to update notification' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Notification ID is required' }, { status: 400 });
    }

    await db.notification.delete({
      where: { id },
    });

    revalidatePath('/notifications');
    return NextResponse.json({ success: true, message: 'Notification deleted globally.' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error deleting notification:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete notification' }, { status: 500 });
  }
}
