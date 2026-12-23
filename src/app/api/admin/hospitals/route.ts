import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_STAFF']);
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';

    const hospitals = await db.hospital.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query } },
              { address: { contains: query } },
              { licenseNumber: { contains: query } },
            ],
          }
        : undefined,
      include: {
        district: true,
        facilities: true,
        _count: { select: { doctors: true, departments: true, reviews: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ hospitals });
  } catch (error: any) {
    console.error('Error fetching admin hospitals:', error);
    return NextResponse.json({ error: error.message || 'Unauthorized or Failed to fetch hospital records' }, { status: error.status || 401 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const body = await request.json();
    const {
      name,
      hospitalType,
      districtId,
      districtName,
      address,
      phone,
      emergencyPhone,
      email,
      website,
      googleMapUrl,
      establishedYear,
      description,
      licenseNumber,
      status,
      isFeatured,
      facilities,
      logoUrl,
      coverUrl,
    } = body;

    if (!name || !address || !phone) {
      return NextResponse.json({ error: 'Hospital Name, Address, and Contact Phone are required.' }, { status: 400 });
    }

    // Resolve District dynamically (supports all 64 districts of Bangladesh)
    let dist: any = null;
    if (districtId) {
      dist = await db.district.findUnique({ where: { id: districtId } });
    }
    if (!dist && districtName && typeof districtName === 'string') {
      const cleanName = districtName.trim();
      const slugCandidate = cleanName.toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-');
      dist = await db.district.findFirst({
        where: {
          OR: [
            { nameBn: cleanName },
            { nameEn: { equals: cleanName, mode: 'insensitive' } },
            ...(slugCandidate ? [{ slug: slugCandidate }] : []),
          ],
        },
      });
      if (!dist) {
        let fallbackDiv = await db.division.findFirst();
        if (!fallbackDiv) {
          fallbackDiv = await db.division.create({
            data: { nameEn: 'Bangladesh', nameBn: 'বাংলাদেশ', slug: 'bangladesh' },
          });
        }
        const newSlug = slugCandidate || `district-${Date.now()}`;
        dist = await db.district.create({
          data: {
            divisionId: fallbackDiv.id,
            nameEn: cleanName,
            nameBn: cleanName,
            slug: newSlug,
          },
        });
      }
    }
    if (!dist) {
      dist = await db.district.findUnique({ where: { slug: 'chuadanga' } });
    }
    if (!dist) {
      dist = await db.district.findFirst();
    }

    if (!dist) {
      return NextResponse.json({ error: 'District location record not found.' }, { status: 500 });
    }

    // Auto-generate unique slug
    let baseSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!baseSlug) baseSlug = 'chuadanga-hospital';

    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await db.hospital.findUnique({ where: { slug: uniqueSlug } })) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }

    const newHospital = await db.hospital.create({
      data: {
        name,
        slug: uniqueSlug,
        districtId: dist.id,
        hospitalType: hospitalType || 'Private Hospital',
        address,
        phone,
        emergencyPhone,
        email,
        website,
        googleMapUrl: googleMapUrl || undefined,
        establishedYear: establishedYear ? parseInt(establishedYear.toString()) : undefined,
        description,
        licenseNumber,
        status: status || 'ACTIVE',
        isFeatured: isFeatured ?? false,
        logoUrl: logoUrl || undefined,
        coverUrl: coverUrl || undefined,
        facilities: facilities && Array.isArray(facilities) && facilities.length > 0
          ? {
              create: facilities.map((f: string) => ({ facilityName: f })),
            }
          : undefined,
      },
      include: { facilities: true, district: true },
    });

    // Create Audit Log
    try {
      await db.auditLog.create({
        data: {
          action: 'CREATE_HOSPITAL',
          hospitalId: newHospital.id,
          details: `Created hospital ${name} in ${dist.nameBn || dist.nameEn}.`,
        },
      });
    } catch (e) {
      console.log('Audit log skipped');
    }

    revalidateTag('home');
    revalidateTag('hospitals');
    revalidateTag('doctors');
    revalidatePath('/');
    revalidatePath('/hospitals');
    revalidatePath('/districts');

    return NextResponse.json({ hospital: newHospital });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: 'Please log in as Super Admin or Owner Admin at /admin/login to create a hospital.' },
        { status: 401 }
      );
    }
    if (error?.message === 'FORBIDDEN') {
      return NextResponse.json(
        { error: 'Only Super Admin / Owner Admin can create new hospitals. Please log in at /admin/login.' },
        { status: 403 }
      );
    }
    console.error('Error creating hospital:', error);
    return NextResponse.json({ error: error.message || 'Failed to create hospital record' }, { status: 500 });
  }
}
