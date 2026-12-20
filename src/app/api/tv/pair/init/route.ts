import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

function generateSixDigitCode(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export async function POST() {
  try {
    // Opportunistically clean up expired pending codes older than 24h
    await db.tvDisplayScreen
      .deleteMany({
        where: {
          status: 'PENDING',
          expiresAt: { lt: new Date() },
        },
      })
      .catch(() => {});

    let pairingCode = generateSixDigitCode();
    for (let i = 0; i < 6; i++) {
      const exists = await db.tvDisplayScreen.findUnique({
        where: { pairingCode },
        select: { id: true },
      });
      if (!exists) break;
      pairingCode = generateSixDigitCode();
    }

    const deviceToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const screen = await db.tvDisplayScreen.create({
      data: {
        pairingCode,
        deviceToken,
        status: 'PENDING',
        screenName: 'Lobby TV',
        expiresAt,
      },
      select: {
        id: true,
        pairingCode: true,
        deviceToken: true,
        status: true,
        expiresAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      screenId: screen.id,
      pairingCode: screen.pairingCode,
      deviceToken: screen.deviceToken,
      status: screen.status,
      expiresAt: screen.expiresAt,
    });
  } catch (error: any) {
    console.error('TV pair init error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to generate pairing code.' },
      { status: 500 }
    );
  }
}
