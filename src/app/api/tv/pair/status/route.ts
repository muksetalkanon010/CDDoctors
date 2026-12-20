import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const deviceToken = searchParams.get('deviceToken')?.trim() || '';

    if (!deviceToken) {
      return NextResponse.json(
        { success: false, status: 'REVOKED', error: 'Missing device token.' },
        { status: 400 }
      );
    }

    const screen = await db.tvDisplayScreen.findUnique({
      where: { deviceToken },
      select: {
        id: true,
        pairingCode: true,
        status: true,
        hospitalId: true,
        doctorId: true,
        screenName: true,
        expiresAt: true,
      },
    });

    if (!screen || screen.status === 'REVOKED') {
      return NextResponse.json({
        success: true,
        status: 'REVOKED',
      });
    }

    if (
      screen.status === 'PENDING' &&
      screen.expiresAt &&
      screen.expiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json({
        success: true,
        status: 'REVOKED',
      });
    }

    // Touch lastSeenAt asynchronously
    db.tvDisplayScreen
      .update({
        where: { id: screen.id },
        data: { lastSeenAt: new Date() },
      })
      .catch(() => {});

    return NextResponse.json({
      success: true,
      status: screen.status,
      screenId: screen.id,
      pairingCode: screen.pairingCode,
      hospitalId: screen.hospitalId,
      doctorId: screen.doctorId,
      screenName: screen.screenName,
    });
  } catch (error: any) {
    console.error('TV pair status error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to check pairing status.' },
      { status: 500 }
    );
  }
}
