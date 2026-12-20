import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

function generateSixDigitCode(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const deviceToken = String(body?.deviceToken || '').trim();

    if (!deviceToken) {
      return NextResponse.json(
        { success: false, error: 'Device token is required.' },
        { status: 400 }
      );
    }

    const screen = await db.tvDisplayScreen.findUnique({
      where: { deviceToken },
      select: { id: true, status: true, pairingCode: true },
    });

    if (!screen || screen.status === 'REVOKED') {
      return NextResponse.json({ success: true, status: 'REVOKED' });
    }

    // Never rotate a screen that has already been paired
    if (screen.status === 'PAIRED') {
      return NextResponse.json({ success: true, status: 'PAIRED' });
    }

    // Generate a strictly unique 6-digit code different from the current one
    let newCode = generateSixDigitCode();
    for (let i = 0; i < 20; i++) {
      if (newCode === screen.pairingCode) {
        newCode = generateSixDigitCode();
        continue;
      }
      const existing = await db.tvDisplayScreen.findUnique({
        where: { pairingCode: newCode },
        select: { id: true },
      });
      if (!existing) break;
      newCode = generateSixDigitCode();
    }

    const updated = await db.tvDisplayScreen.update({
      where: { id: screen.id },
      data: {
        pairingCode: newCode,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        lastSeenAt: new Date(),
      },
      select: {
        pairingCode: true,
        status: true,
      },
    });

    return NextResponse.json({
      success: true,
      status: updated.status,
      pairingCode: updated.pairingCode,
      expiresIn: 30,
    });
  } catch (error: any) {
    console.error('TV pair refresh error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to refresh pairing code.' },
      { status: 500 }
    );
  }
}
