import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { invalidateDashboardCache } from '@/lib/hospitalDashboardCache';
import { requireHospitalAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// In-Memory cache for affiliations
const affCache = new Map<string, { data: any; timestamp: number }>();
const AFF_CACHE_TTL = 20000; // 20s TTL

// GET: List doctor affiliation requests for a hospital
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const hospitalId = searchParams.get('hospitalId');
    const status = searchParams.get('status') || 'PENDING';

    if (!hospitalId) {
      return NextResponse.json({ success: false, error: 'hospitalId is required' }, { status: 400 });
    }

    try {
      await requireHospitalAccess(hospitalId, ['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN']);
    } catch (err: any) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: err?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    const cacheKey = `${hospitalId}_${status}`;
    const now = Date.now();
    if (affCache.has(cacheKey)) {
      const entry = affCache.get(cacheKey)!;
      if (now - entry.timestamp < AFF_CACHE_TTL) {
        return NextResponse.json(entry.data, {
          headers: { 'X-Cache': 'HIT', 'Cache-Control': 'private, no-store' },
        });
      }
    }

    const whereClause: any = { hospitalId };
    if (status !== 'ALL') {
      whereClause.approvalStatus = status;
    }

    const affiliations = await db.doctorSchedule.findMany({
      where: whereClause,
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            slug: true,
            degrees: true,
            specialization: true,
            bmdcNumber: true,
            phone: true,
            photoUrl: true,
            experienceYears: true,
            consultationFee: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const payload = { success: true, affiliations };
    affCache.set(cacheKey, { data: payload, timestamp: now });

    return NextResponse.json(payload, {
      headers: { 'X-Cache': 'MISS', 'Cache-Control': 'private, no-store' },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH: Approve, Reject, or Revoke an Affiliation Request
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { scheduleId, scheduleIds, action, roomNumber, rejectionReason, consultationFee } = body;

    if ((!scheduleId && (!scheduleIds || scheduleIds.length === 0)) || !action) {
      return NextResponse.json({ success: false, error: 'scheduleId and action are required.' }, { status: 400 });
    }

    const targetIds = scheduleIds && scheduleIds.length > 0 ? scheduleIds : [scheduleId];

    const firstSchedule = await db.doctorSchedule.findUnique({
      where: { id: targetIds[0] },
      select: { hospitalId: true },
    });
    try {
      await requireHospitalAccess(firstSchedule?.hospitalId, ['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN']);
    } catch (err: any) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: err?.message === 'FORBIDDEN' ? 403 : 401 }
      );
    }

    if (action === 'APPROVE') {
      await db.doctorSchedule.updateMany({
        where: { id: { in: targetIds } },
        data: {
          approvalStatus: 'APPROVED',
          approvedAt: new Date(),
          ...(roomNumber ? { roomNumber } : {}),
          ...(consultationFee ? { consultationFee: parseInt(consultationFee.toString(), 10) } : {}),
          rejectionReason: null,
        },
      });

      affCache.clear();
      invalidateDashboardCache();
      revalidateTag('doctors');
      revalidateTag('hospitals');
      revalidateTag('home');

      return NextResponse.json({
        success: true,
        message: 'ডাক্তারের চেম্বার অ্যাফিলিয়েশন সফলভাবে অনুমোদিত হয়েছে। এখন এটি ডাক্তারের প্রোফাইলে ও বুকিং সিস্টেমে দৃশ্যমান হবে।',
      });
    } else if (action === 'REJECT' || action === 'REVOKE') {
      await db.doctorSchedule.updateMany({
        where: { id: { in: targetIds } },
        data: {
          approvalStatus: 'REJECTED',
          rejectionReason: rejectionReason || (action === 'REVOKE' ? 'হাসপাতাল কর্তৃপক্ষ কর্তৃক চেম্বার স্থগিত করা হয়েছে।' : 'হাসপাতাল কর্তৃপক্ষ কর্তৃক অনুরোধ বাতিল করা হয়েছে।'),
        },
      });

      affCache.clear();
      invalidateDashboardCache();
      revalidateTag('doctors');
      revalidateTag('hospitals');
      revalidateTag('home');

      return NextResponse.json({
        success: true,
        message: action === 'REVOKE' ? 'চেম্বার বাতিল করা হয়েছে।' : 'অনুরোধটি বাতিল করা হয়েছে।',
      });
    }

    return NextResponse.json({ success: false, error: 'অজ্ঞাত অ্যাকশন।' }, { status: 400 });
  } catch (error: any) {
    console.error('Affiliation PATCH error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Server error' }, { status: 500 });
  }
}

// POST: Hospital adds a doctor directly to their chamber roster
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { hospitalId, doctorId, dayOfWeek, startTime, endTime, roomNumber, consultationFee, requestNote, status } = body;

    if (!hospitalId || !doctorId) {
      return NextResponse.json({ success: false, error: 'hospitalId and doctorId are required' }, { status: 400 });
    }

    const hospital = await db.hospital.findUnique({
      where: { id: hospitalId },
      include: {
        district: {
          include: { division: true },
        },
      },
    });

    if (!hospital) {
      return NextResponse.json({ success: false, error: 'হাসপাতাল পাওয়া যায়নি।' }, { status: 404 });
    }

    const doctor = await db.doctor.findUnique({
      where: { id: doctorId },
    });

    if (!doctor) {
      return NextResponse.json({ success: false, error: 'ডাক্তার পাওয়া যায়নি।' }, { status: 404 });
    }

    const approvalStatus = status || 'PENDING';

    // Check if an affiliation schedule already exists
    const existingSchedule = await db.doctorSchedule.findFirst({
      where: {
        hospitalId,
        doctorId,
      },
    });

    if (existingSchedule) {
      if (existingSchedule.approvalStatus === 'APPROVED') {
        return NextResponse.json({
          success: true,
          message: 'এই ডাক্তার বর্তমানে আপনার হাসপাতালে কর্মরত আছেন।',
          schedule: existingSchedule,
        });
      }

      // Update existing pending or rejected schedule
      const updated = await db.doctorSchedule.update({
        where: { id: existingSchedule.id },
        data: {
          approvalStatus: 'PENDING',
          rejectionReason: null,
          roomNumber: roomNumber || existingSchedule.roomNumber,
          consultationFee: consultationFee ? parseInt(consultationFee.toString(), 10) : existingSchedule.consultationFee,
          requestNote: requestNote || existingSchedule.requestNote,
          chamberName: hospital.name,
          chamberAddress: hospital.address,
          district: hospital.district?.nameBn || existingSchedule.district || 'চুয়াডাঙ্গা',
          division: hospital.district?.division?.nameBn || existingSchedule.division || 'খুলনা',
          startTime: startTime || existingSchedule.startTime || '17:00',
          endTime: endTime || existingSchedule.endTime || '20:00',
        },
      });

      affCache.clear();
      invalidateDashboardCache();
      revalidateTag('doctors');
      revalidateTag('hospitals');
      revalidateTag('home');

      return NextResponse.json({
        success: true,
        message: 'ডাক্তারের কাছে চেম্বার রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে!',
        schedule: updated,
      });
    }

    const dist = hospital.district?.nameBn || 'চুয়াডাঙ্গা';
    const div = hospital.district?.division?.nameBn || 'খুলনা';

    const schedule = await db.doctorSchedule.create({
      data: {
        hospitalId,
        doctorId,
        chamberName: hospital.name,
        chamberAddress: hospital.address,
        roomNumber: roomNumber || 'রুম ২০৪',
        district: dist,
        division: div,
        dayOfWeek: typeof dayOfWeek === 'number' ? dayOfWeek : 6,
        startTime: startTime || '17:00',
        endTime: endTime || '20:00',
        consultationFee: consultationFee ? parseInt(consultationFee.toString(), 10) : 500,
        approvalStatus,
        approvedAt: approvalStatus === 'APPROVED' ? new Date() : null,
        requestNote: requestNote || 'হাসপাতাল কর্তৃপক্ষ কর্তৃক চেম্বার খোলার আমন্ত্রণ ও রিকোয়েস্ট',
      },
    });

    affCache.clear();
    invalidateDashboardCache();

    return NextResponse.json({
      success: true,
      message: approvalStatus === 'PENDING' 
        ? 'ডাক্তারের কাছে চেম্বার রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে!' 
        : 'ডাক্তার সফলভাবে হাসপাতালে যুক্ত হয়েছেন!',
      schedule,
    });
  } catch (error: any) {
    console.error('Affiliation POST error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Server error' }, { status: 500 });
  }
}
