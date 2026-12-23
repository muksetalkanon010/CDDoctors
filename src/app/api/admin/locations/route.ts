import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const [divisions, hospitals] = await Promise.all([
      db.division.findMany({
        include: {
          districts: {
            include: {
              _count: { select: { hospitals: true } },
            },
          },
        },
        orderBy: { nameEn: 'asc' },
      }),
      db.hospital.findMany({
        select: {
          id: true,
          name: true,
          hospitalType: true,
          status: true,
          address: true,
          district: {
            select: {
              id: true,
              nameBn: true,
              nameEn: true,
              division: {
                select: {
                  nameBn: true,
                  nameEn: true,
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    return NextResponse.json({ divisions, hospitals });
  } catch (error: any) {
    const status = error?.message === 'UNAUTHORIZED' ? 401 : error?.message === 'FORBIDDEN' ? 403 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN']);
    const body = await request.json();
    const { type, divisionId, nameEn, nameBn } = body;

    if (!nameEn || !nameBn) {
      return NextResponse.json({ error: 'Name in English and Bangla required' }, { status: 400 });
    }

    const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    if (type === 'DIVISION') {
      const division = await db.division.create({
        data: { nameEn, nameBn, slug },
      });
      revalidateTag('districts');
      revalidateTag('hospitals');
      revalidatePath('/districts');
      return NextResponse.json({ success: true, division });
    } else if (type === 'DISTRICT') {
      if (!divisionId) return NextResponse.json({ error: 'Division ID required for District' }, { status: 400 });
      const district = await db.district.create({
        data: { divisionId, nameEn, nameBn, slug },
      });
      revalidateTag('districts');
      revalidateTag('hospitals');
      revalidatePath('/districts');
      return NextResponse.json({ success: true, district });
    }

    return NextResponse.json({ error: 'Invalid location type' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
