import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { isWebPushConfigured } from '@/lib/webPush';
import { normalizePhoneForNotification } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    configured: isWebPushConfigured(),
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null,
  });
}

export async function POST(request: Request) {
  try {
    const session = await getSession().catch(() => null);
    const body = await request.json();
    const { subscription } = body;

    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return NextResponse.json(
        { success: false, error: 'Invalid push subscription payload.' },
        { status: 400 }
      );
    }

    let userPhone: string | null = null;
    if (session?.userId && session.userId !== 'super-admin-root' && session.userId !== 'demo-patient-user-01') {
      const dbUser = await db.user
        .findUnique({ where: { id: session.userId }, select: { phone: true } })
        .catch(() => null);
      userPhone = normalizePhoneForNotification(dbUser?.phone);
    }

    await db.pushSubscription.upsert({
      where: { endpoint: subscription.endpoint },
      update: {
        userId: session?.userId || null,
        userPhone,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        userAgent: request.headers.get('user-agent') || null,
      },
      create: {
        userId: session?.userId || null,
        userPhone,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        userAgent: request.headers.get('user-agent') || null,
      },
    });

    return NextResponse.json({ success: true, message: 'Push notifications enabled.' });
  } catch (error: any) {
    console.error('Push subscribe error:', error);
    return NextResponse.json({ success: false, error: 'Failed to save subscription.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body?.endpoint) {
      await db.pushSubscription.deleteMany({ where: { endpoint: body.endpoint } });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
