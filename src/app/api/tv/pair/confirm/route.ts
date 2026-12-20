import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireHospitalAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawCode = String(body?.pairingCode || '');
    const pairingCode = rawCode.replace(/[^0-9]/g, '');
    const hospitalId = String(body?.hospitalId || '').trim();
    const doctorId = body?.doctorId ? String(body.doctorId).trim() : null;
    const screenName = String(body?.screenName || '').trim() || (doctorId ? 'Chamber TV' : 'Lobby TV');

    if (pairingCode.length !== 6) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 6-digit TV code.' },
        { status: 400 }
      );
    }

    if (!hospitalId) {
      return NextResponse.json(
        { success: false, error: 'Hospital ID is required.' },
        { status: 400 }
      );
    }

    try {
      await requireHospitalAccess(hospitalId);
    } catch (err: any) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized hospital access.' },
        { status: err?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    const [hospital, screen] = await Promise.all([
      db.hospital.findUnique({
        where: { id: hospitalId },
        select: { id: true, name: true },
      }),
      db.tvDisplayScreen.findUnique({
        where: { pairingCode },
      }),
    ]);

    if (!hospital) {
      return NextResponse.json(
        { success: false, error: 'Hospital not found.' },
        { status: 404 }
      );
    }

    if (!screen || screen.status !== 'PENDING') {
      return NextResponse.json(
        { success: false, error: 'Invalid or already used pairing code.' },
        { status: 404 }
      );
    }

    if (screen.expiresAt && screen.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { success: false, error: 'This pairing code has expired. Refresh the TV screen for a new code.' },
        { status: 410 }
      );
    }

    const updated = await db.tvDisplayScreen.update({
      where: { id: screen.id },
      data: {
        status: 'PAIRED',
        hospitalId: hospital.id,
        doctorId: doctorId || null,
        screenName,
        pairedAt: new Date(),
        lastSeenAt: new Date(),
        expiresAt: null,
      },
      select: {
        id: true,
        pairingCode: true,
        status: true,
        hospitalId: true,
        doctorId: true,
        screenName: true,
        pairedAt: true,
        lastSeenAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: `${screenName} connected to ${hospital.name}.`,
      screen: updated,
    });
  } catch (error: any) {
    console.error('TV pair confirm error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to connect TV screen.' },
      { status: 500 }
    );
  }
}
