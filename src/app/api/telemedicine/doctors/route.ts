import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.toLowerCase() || '';
    const specialty = searchParams.get('specialty') || 'All';
    const district = searchParams.get('district') || '';

    let doctors: any[] = [];
    let dbFailed = false;

    try {
      const dbDocs = await db.doctor.findMany({
        where: {
          status: 'ACTIVE',
          isTelemedicineAvailable: true,
          ...(specialty !== 'All' ? { specialization: { contains: specialty } } : {}),
        },
        select: {
          id: true,
          name: true,
          slug: true,
          degrees: true,
          specialization: true,
          bmdcNumber: true,
          experienceYears: true,
          consultationFee: true,
          telemedicineFee: true,
          isTelemedicineAvailable: true,
          chamberRoom: true,
          chamberAddress: true,
          phone: true,
          createdAt: true,
          hospitalId: true,
          departmentId: true,
          hospital: {
            select: {
              id: true,
              name: true,
              slug: true,
              address: true,
              phone: true,
              district: {
                select: {
                  id: true,
                  nameBn: true,
                  nameEn: true,
                  slug: true,
                  division: { select: { id: true, nameBn: true, nameEn: true } },
                },
              },
            },
          },
          department: { select: { id: true, nameBn: true, nameEn: true } },
          schedules: {
            where: { approvalStatus: 'APPROVED' },
            select: {
              id: true,
              dayOfWeek: true,
              startTime: true,
              endTime: true,
              chamberName: true,
              chamberAddress: true,
              roomNumber: true,
              district: true,
              consultationFee: true,
              isTelemedicine: true,
            },
          },
        },
        orderBy: { experienceYears: 'desc' },
      });

      if (dbDocs && dbDocs.length > 0) {
        doctors = dbDocs.map((doc: any) => {
          const v = doc.createdAt ? new Date(doc.createdAt).getTime() : 1;
          return {
            ...doc,
            photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(doc.id)}&v=${v}`,
            telemedicineFee: doc.telemedicineFee || 500,
            isTelemedicineAvailable: doc.isTelemedicineAvailable !== false,
          };
        });
      }
    } catch (dbErr) {
      dbFailed = true;
      console.warn('DB error fetching telemedicine doctors:', dbErr);
    }

    if (dbFailed) {
      doctors = [];
    }

    // Apply Client Search Filter
    if (query) {
      doctors = doctors.filter((doc) => {
        const nameMatch = doc.name.toLowerCase().includes(query);
        const specMatch = doc.specialization.toLowerCase().includes(query);
        const degMatch = doc.degrees.toLowerCase().includes(query);
        return nameMatch || specMatch || degMatch;
      });
    }

    if (specialty !== 'All') {
      doctors = doctors.filter((doc) => 
        doc.specialization.toLowerCase().includes(specialty.toLowerCase())
      );
    }

    return NextResponse.json(
      {
        success: true,
        count: doctors.length,
        doctors,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    console.error('Error fetching telemedicine doctors:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch doctors' }, { status: 500 });
  }
}
