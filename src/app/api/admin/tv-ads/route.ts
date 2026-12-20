import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const [ads, hospitals] = await Promise.all([
      db.tvAdTicker.findMany({
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
      }),
      db.hospital.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return NextResponse.json({
      success: true,
      ads,
      hospitals,
    });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED' || error?.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('GET /api/admin/tv-ads error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load TV ads.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const body = await request.json();
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const scope = ['GLOBAL', 'DIVISION', 'DISTRICT', 'HOSPITAL'].includes(body?.scope)
      ? body.scope
      : 'GLOBAL';

    if (!text) {
      return NextResponse.json({ success: false, error: 'Ticker text is required.' }, { status: 400 });
    }

    const targetDivision = scope === 'DIVISION' ? (body?.targetDivision?.trim() || null) : null;
    const targetDistrict = scope === 'DISTRICT' ? (body?.targetDistrict?.trim() || null) : null;
    const targetHospitalId = scope === 'HOSPITAL' ? (body?.targetHospitalId?.trim() || null) : null;

    if (scope === 'DIVISION' && !targetDivision) {
      return NextResponse.json({ success: false, error: 'Please select a division.' }, { status: 400 });
    }
    if (scope === 'DISTRICT' && !targetDistrict) {
      return NextResponse.json({ success: false, error: 'Please select a district.' }, { status: 400 });
    }
    if (scope === 'HOSPITAL' && !targetHospitalId) {
      return NextResponse.json({ success: false, error: 'Please select a hospital.' }, { status: 400 });
    }

    const ad = await db.tvAdTicker.create({
      data: {
        text,
        scope,
        targetDivision,
        targetDistrict,
        targetHospitalId,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, ad });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED' || error?.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('POST /api/admin/tv-ads error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create TV ad.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const body = await request.json();
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Ad ID is required.' }, { status: 400 });
    }

    const data: any = {};
    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
    if (typeof body.text === 'string' && body.text.trim()) data.text = body.text.trim();
    if (['GLOBAL', 'DIVISION', 'DISTRICT', 'HOSPITAL'].includes(body.scope)) {
      data.scope = body.scope;
      data.targetDivision = body.scope === 'DIVISION' ? (body.targetDivision?.trim() || null) : null;
      data.targetDistrict = body.scope === 'DISTRICT' ? (body.targetDistrict?.trim() || null) : null;
      data.targetHospitalId = body.scope === 'HOSPITAL' ? (body.targetHospitalId?.trim() || null) : null;
    }

    const ad = await db.tvAdTicker.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, ad });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED' || error?.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('PATCH /api/admin/tv-ads error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update TV ad.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id')?.trim() || '';
    if (!id) {
      return NextResponse.json({ success: false, error: 'Ad ID is required.' }, { status: 400 });
    }

    await db.tvAdTicker.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED' || error?.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('DELETE /api/admin/tv-ads error:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete TV ad.' }, { status: 500 });
  }
}
