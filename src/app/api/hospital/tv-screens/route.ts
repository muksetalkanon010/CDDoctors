import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireHospitalAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function parseDoctorIds(raw: string | null | undefined): string[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id) => typeof id === 'string' && id.trim().length > 0).slice(0, 6);
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hospitalId = searchParams.get('hospitalId')?.trim() || '';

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
        { success: false, error: 'Unauthorized' },
        { status: err?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    const [screens, hospital] = await Promise.all([
      db.tvDisplayScreen.findMany({
        where: {
          hospitalId,
          status: 'PAIRED',
        },
        select: {
          id: true,
          pairingCode: true,
          screenName: true,
          doctorId: true,
          visibleDoctorIds: true,
          tickerText: true,
          pairedAt: true,
          lastSeenAt: true,
        },
        orderBy: { pairedAt: 'desc' },
      }),
      db.hospital.findUnique({
        where: { id: hospitalId },
        select: { id: true, name: true, noticeText: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      globalTicker: hospital?.noticeText || '',
      screens: screens.map((s) => ({
        ...s,
        visibleDoctorIds: parseDoctorIds(s.visibleDoctorIds),
        tickerText: s.tickerText || '',
      })),
    });
  } catch (error: any) {
    console.error('Get TV screens error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load TV screens.' },
      { status: 500 }
    );
  }
}

// PUT: Update Global Ticker for ALL connected TVs of a hospital
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const hospitalId = String(body?.hospitalId || '').trim();
    const globalTicker = typeof body?.globalTicker === 'string' ? body.globalTicker.trim() : '';
    const overrideCustomTickers = Boolean(body?.overrideCustomTickers);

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
        { success: false, error: 'Unauthorized' },
        { status: err?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    await db.hospital.update({
      where: { id: hospitalId },
      data: { noticeText: globalTicker || null },
    });

    if (overrideCustomTickers) {
      await db.tvDisplayScreen.updateMany({
        where: { hospitalId, status: 'PAIRED' },
        data: { tickerText: null },
      });
    }

    return NextResponse.json({
      success: true,
      globalTicker,
      message: overrideCustomTickers
        ? 'Global ticker applied to all TVs.'
        : 'Global ticker saved for TVs using default ticker.',
    });
  } catch (error: any) {
    console.error('Update global TV ticker error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update global ticker.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    const hospitalId = String(body?.hospitalId || '').trim();

    if (!id || !hospitalId) {
      return NextResponse.json(
        { success: false, error: 'Screen ID and Hospital ID are required.' },
        { status: 400 }
      );
    }

    try {
      await requireHospitalAccess(hospitalId);
    } catch (err: any) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: err?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    const existing = await db.tvDisplayScreen.findFirst({
      where: { id, hospitalId, status: 'PAIRED' },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'TV screen not found for this hospital.' },
        { status: 404 }
      );
    }

    const data: any = {};
    if (typeof body.screenName === 'string' && body.screenName.trim()) {
      data.screenName = body.screenName.trim();
    }
    if ('doctorId' in body) {
      data.doctorId = body.doctorId ? String(body.doctorId).trim() : null;
    }
    if ('visibleDoctorIds' in body) {
      if (Array.isArray(body.visibleDoctorIds) && body.visibleDoctorIds.length > 0) {
        const cleaned = body.visibleDoctorIds
          .filter((d: any) => typeof d === 'string' && d.trim().length > 0)
          .slice(0, 6);
        data.visibleDoctorIds = cleaned.length > 0 ? JSON.stringify(cleaned) : null;
      } else {
        data.visibleDoctorIds = null;
      }
    }
    if ('tickerText' in body) {
      const t = typeof body.tickerText === 'string' ? body.tickerText.trim() : '';
      data.tickerText = t || null;
    }

    const updated = await db.tvDisplayScreen.update({
      where: { id },
      data,
      select: {
        id: true,
        pairingCode: true,
        screenName: true,
        doctorId: true,
        visibleDoctorIds: true,
        tickerText: true,
        pairedAt: true,
        lastSeenAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      screen: {
        ...updated,
        visibleDoctorIds: parseDoctorIds(updated.visibleDoctorIds),
        tickerText: updated.tickerText || '',
      },
    });
  } catch (error: any) {
    console.error('Update TV screen error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update TV screen.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id')?.trim() || '';
    const hospitalId = searchParams.get('hospitalId')?.trim() || '';

    if (!id || !hospitalId) {
      return NextResponse.json(
        { success: false, error: 'Screen ID and Hospital ID are required.' },
        { status: 400 }
      );
    }

    try {
      await requireHospitalAccess(hospitalId);
    } catch (err: any) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: err?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    const existing = await db.tvDisplayScreen.findFirst({
      where: { id, hospitalId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'TV screen not found for this hospital.' },
        { status: 404 }
      );
    }

    await db.tvDisplayScreen.update({
      where: { id },
      data: {
        status: 'REVOKED',
        hospitalId: null,
        doctorId: null,
        visibleDoctorIds: null,
        tickerText: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'TV screen disconnected.',
    });
  } catch (error: any) {
    console.error('Delete TV screen error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to disconnect TV screen.' },
      { status: 500 }
    );
  }
}
