import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || '').trim();
    const specialty = (searchParams.get('specialty') || '').trim();
    const district = (searchParams.get('district') || '').trim();

    const hospitalWhere: any = {
      status: { in: ['ACTIVE', 'APPROVED'] },
    };

    if (district) {
      hospitalWhere.district = {
        OR: [
          { slug: district },
          { nameEn: { contains: district, mode: 'insensitive' } },
          { nameBn: { contains: district } },
        ],
      };
    }

    if (query) {
      hospitalWhere.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { address: { contains: query, mode: 'insensitive' } },
      ];
    }

    const hospitals = await db.hospital.findMany({
      where: hospitalWhere,
      select: {
        id: true,
        name: true,
        slug: true,
        hospitalType: true,
        address: true,
        phone: true,
        emergencyPhone: true,
        isFeatured: true,
        updatedAt: true,
        district: {
          select: {
            id: true,
            nameBn: true,
            nameEn: true,
            slug: true,
            division: {
              select: { id: true, nameBn: true, nameEn: true },
            },
          },
        },
        _count: { select: { doctors: true, departments: true } },
      },
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
      take: 30,
    });

    const doctorWhere: any = {
      status: 'ACTIVE',
    };
    const doctorAnd: any[] = [];

    if (district) {
      doctorAnd.push({
        hospital: {
          status: { in: ['ACTIVE', 'APPROVED'] },
          district: {
            OR: [
              { slug: district },
              { nameEn: { contains: district, mode: 'insensitive' } },
              { nameBn: { contains: district } },
            ],
          },
        },
      });
    }

    if (query) {
      doctorAnd.push({
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { specialization: { contains: query, mode: 'insensitive' } },
          { degrees: { contains: query, mode: 'insensitive' } },
          { department: { nameEn: { contains: query, mode: 'insensitive' } } },
          { department: { nameBn: { contains: query } } },
        ],
      });
    }

    if (specialty) {
      doctorAnd.push({
        OR: [
          { specialization: { contains: specialty, mode: 'insensitive' } },
          { department: { nameEn: { contains: specialty, mode: 'insensitive' } } },
          { department: { nameBn: { contains: specialty } } },
        ],
      });
    }

    if (doctorAnd.length > 0) {
      doctorWhere.AND = doctorAnd;
    }

    const doctors = await db.doctor.findMany({
      where: doctorWhere,
      select: {
        id: true,
        name: true,
        slug: true,
        degrees: true,
        specialization: true,
        bmdcNumber: true,
        experienceYears: true,
        consultationFee: true,
        chamberRoom: true,
        phone: true,
        createdAt: true,
        isTelemedicineAvailable: true,
        telemedicineFee: true,
        hospital: {
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            phone: true,
            district: {
              select: { id: true, nameBn: true, nameEn: true, slug: true },
            },
          },
        },
        department: {
          select: { id: true, nameBn: true, nameEn: true },
        },
      },
      orderBy: { experienceYears: 'desc' },
      take: 40,
    });

    return NextResponse.json({
      hospitals: hospitals.map((h) => ({
        ...h,
        logoUrl: `/api/media/image?type=hospital-logo&id=${encodeURIComponent(h.id)}&v=${h.updatedAt ? new Date(h.updatedAt).getTime() : 1}`,
        coverUrl: `/api/media/image?type=hospital-cover&id=${encodeURIComponent(h.id)}&v=${h.updatedAt ? new Date(h.updatedAt).getTime() : 1}`,
      })),
      doctors: doctors.map((d) => ({
        ...d,
        photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(d.id)}&v=${d.createdAt ? new Date(d.createdAt).getTime() : 1}`,
      })),
    });
  } catch (error: any) {
    console.error('Search API error:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
