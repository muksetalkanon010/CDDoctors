import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireHospitalAccess } from '@/lib/auth';
import { dashboardCache, invalidateDashboardCache } from '@/lib/hospitalDashboardCache';

export const dynamic = 'force-dynamic';

// In-Memory Fast Cache for Super-Fast Page Navigation
let cachedHospitalsList: { data: any[]; timestamp: number } | null = null;
const CACHE_TTL_MS = 25000; // 25s TTL
const HOSPITALS_TTL_MS = 60000; // 60s TTL

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hospitalIdParam = searchParams.get('hospitalId');
    const now = Date.now();

    let session: any;
    try {
      session = await requireHospitalAccess(
        hospitalIdParam || undefined,
        ['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_STAFF']
      );
    } catch (authErr: any) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: authErr?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    // Determine targeted hospital ID strictly from authorized session or admin param
    let targetHospitalId = hospitalIdParam || session.hospitalId || null;

    // Fast Path 1: Instant cache hit AFTER authorization check
    if (targetHospitalId && dashboardCache.has(targetHospitalId)) {
      const entry = dashboardCache.get(targetHospitalId)!;
      if (now - entry.timestamp < CACHE_TTL_MS) {
        return NextResponse.json(entry.data, {
          headers: { 'X-Cache': 'HIT', 'Cache-Control': 'private, no-store' },
        });
      }
    }

    // Fast Path 2: All hospitals list cached in memory
    let allHospitals: any[] = [];
    if (cachedHospitalsList && now - cachedHospitalsList.timestamp < HOSPITALS_TTL_MS) {
      allHospitals = cachedHospitalsList.data;
    } else {
      allHospitals = await db.hospital.findMany({
        where: { status: { in: ['ACTIVE', 'PENDING', 'APPROVED'] } },
        select: {
          id: true,
          name: true,
          slug: true,
          hospitalType: true,
          address: true,
          phone: true,
          emergencyPhone: true,
          email: true,
          logoUrl: true,
          coverUrl: true,
          licenseNumber: true,
          status: true,
        },
        orderBy: { name: 'asc' },
      });
      cachedHospitalsList = { data: allHospitals, timestamp: now };
    }

    if (allHospitals.length === 0) {
      return NextResponse.json({ success: false, error: 'কোনো হাসপাতাল ডাটাবেজে পাওয়া যায়নি।' }, { status: 404 });
    }

    if (!targetHospitalId && (session.role === 'SUPER_ADMIN' || session.role === 'OWNER_ADMIN')) {
      targetHospitalId = allHospitals[0].id;
    }

    if (!targetHospitalId) {
      return NextResponse.json({ success: false, error: 'হাসপাতাল আইডি পাওয়া যায়নি।' }, { status: 400 });
    }

    // Check cache for targetHospitalId
    if (dashboardCache.has(targetHospitalId)) {
      const entry = dashboardCache.get(targetHospitalId)!;
      if (now - entry.timestamp < CACHE_TTL_MS) {
        return NextResponse.json(entry.data, {
          headers: { 'X-Cache': 'HIT', 'Cache-Control': 'private, no-store' },
        });
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];

    // PARALLEL EXECUTION: Execute all independent queries concurrently
    const [
      hospitalRaw,
      allDiagnosticTests,
      pendingAffiliations,
      approvedSchedules,
      directDoctors,
      todayAppointmentsCount
    ] = await Promise.all([
      db.hospital.findUnique({
        where: { id: targetHospitalId },
        include: {
          facilities: true,
          departments: true,
          district: {
            include: { division: true },
          },
          testAvailabilities: {
            include: { test: true },
          },
        },
      }),
      db.diagnosticTest.findMany({
        where: { isActive: true },
        select: { id: true, name: true, slug: true, category: true },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      }),
      db.doctorSchedule.findMany({
        where: {
          hospitalId: targetHospitalId,
          approvalStatus: 'PENDING',
        },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              slug: true,
              bmdcNumber: true,
              degrees: true,
              specialization: true,
              photoUrl: true,
              phone: true,
              email: true,
              experienceYears: true,
              consultationFee: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      db.doctorSchedule.findMany({
        where: {
          hospitalId: targetHospitalId,
          approvalStatus: 'APPROVED',
        },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              slug: true,
              bmdcNumber: true,
              degrees: true,
              specialization: true,
              photoUrl: true,
              phone: true,
              consultationFee: true,
            },
          },
        },
        orderBy: [{ roomNumber: 'asc' }, { dayOfWeek: 'asc' }],
      }),
      db.doctor.findMany({
        where: {
          hospitalId: targetHospitalId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          slug: true,
          bmdcNumber: true,
          degrees: true,
          specialization: true,
          photoUrl: true,
          phone: true,
          chamberRoom: true,
          consultationFee: true,
        },
      }),
      db.appointment.count({
        where: {
          hospitalId: targetHospitalId,
          appointmentDate: todayStr,
        },
      }).catch(() => 0),
    ]);

    if (!hospitalRaw) {
      return NextResponse.json({ success: false, error: 'হাসপাতাল পাওয়া যায়নি।' }, { status: 404 });
    }
    const hospital: any = hospitalRaw;

    // Merge test availabilities cleanly
    let mergedTestAvailabilities = [...(hospital.testAvailabilities || [])];
    if (mergedTestAvailabilities.length === 0) {
      for (const dt of allDiagnosticTests) {
        mergedTestAvailabilities.push({
          id: `virtual-${dt.id}`,
          testId: dt.id,
          hospitalId: hospital.id,
          price: 500,
          availabilityStatus: 'AVAILABLE',
          lastVerifiedAt: null,
          test: dt,
        } as any);
      }
    }
    mergedTestAvailabilities.sort((a, b) => (a.test?.name || '').localeCompare(b.test?.name || ''));
    (hospital as any).testAvailabilities = mergedTestAvailabilities;

    // Group approved doctors uniquely
    const approvedDoctorsMap = new Map<string, any>();
    directDoctors.forEach((doc) => {
      approvedDoctorsMap.set(doc.id, {
        ...doc,
        source: 'DIRECT',
        schedules: [],
      });
    });

    approvedSchedules.forEach((sch) => {
      if (sch.doctor) {
        if (!approvedDoctorsMap.has(sch.doctor.id)) {
          approvedDoctorsMap.set(sch.doctor.id, {
            ...sch.doctor,
            chamberRoom: sch.roomNumber || 'চেম্বার রুম',
            source: 'AFFILIATED',
            schedules: [sch],
          });
        } else {
          const existing = approvedDoctorsMap.get(sch.doctor.id);
          existing.schedules.push(sch);
        }
      }
    });

    const approvedDoctors = Array.from(approvedDoctorsMap.values());

    const responsePayload = {
      success: true,
      hospital,
      hospitalsList: allHospitals,
      stats: {
        totalDoctors: approvedDoctors.length,
        pendingRequestsCount: pendingAffiliations.length,
        todayAppointmentsCount,
        facilitiesCount: hospital.facilities.length,
      },
      pendingAffiliations,
      approvedDoctors,
      approvedSchedules,
      allDiagnosticTests,
    };

    // Store in in-memory cache for instant subsequent calls
    dashboardCache.set(targetHospitalId, { data: responsePayload, timestamp: now });
    if (dashboardCache.size > 50) {
      const oldestKey = dashboardCache.keys().next().value;
      if (oldestKey) dashboardCache.delete(oldestKey);
    }

    return NextResponse.json(responsePayload, {
      headers: { 'X-Cache': 'MISS', 'Cache-Control': 'private, no-store' },
    });
  } catch (error: any) {
    console.error('Hospital dashboard API error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Server error' }, { status: 500 });
  }
}
