import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDoctorSessionId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const doctorId = getDoctorSessionId();

    if (!doctorId) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    if (process.env.NODE_ENV !== 'production' && doctorId === 'dev-demo-doctor-hasan') {
      return NextResponse.json({
        success: true,
        doctor: {
          id: 'dev-demo-doctor-hasan',
          name: 'ডা. মাহমুদুল হাসান (Demo)',
          slug: 'dr-mahmudul-hasan-demo',
          email: 'dr.hasan@cddoctors.com',
          phone: '01711000001',
          status: 'ACTIVE',
          nameEn: 'Dr. Mahmudul Hasan (Demo)',
          degrees: 'MBBS, FCPS (Medicine)',
          degreesBn: 'এমবিবিএস, এফসিপিএস (মেডিসিন)',
          specialization: 'মেডিসিন বিশেষজ্ঞ',
          specializationEn: 'Medicine Specialist',
          designationBn: 'কনসালট্যান্ট',
          designationEn: 'Consultant',
          bmdcNumber: 'A-12345',
          experienceYears: 8,
          consultationFee: 700,
          chamberRoom: 'Room 101',
          chamberAddress: 'চুয়াডাঙ্গা',
          treatedDiseases: '',
          photoUrl: '/images/doctor-placeholder.png',
          posterUrl: null,
          walletBalance: 0,
          activePackageName: 'FREE',
          remainingPosts: 5,
          remainingBoostDays: 0,
          hospital: null,
          department: null,
          schedules: [],
          walletTransactions: [],
          campaigns: [],
          withdrawalRequests: [],
          appointments: [],
        },
      });
    }

    const doctor = await db.doctor.findUnique({
      where: { id: doctorId },
      include: {
        hospital: { select: { id: true, name: true, address: true, phone: true } },
        department: { select: { id: true, nameBn: true, nameEn: true } },
        schedules: {
          include: {
            hospital: { select: { id: true, name: true, address: true, phone: true } },
          },
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        },
        walletTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 15,
        },
        campaigns: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        withdrawalRequests: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        appointments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: 'Doctor not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      doctor: {
        id: doctor.id,
        name: doctor.name,
        slug: doctor.slug,
        email: doctor.email,
        phone: doctor.phone,
        status: doctor.status,
        nameEn: doctor.nameEn,
        degrees: doctor.degrees,
        degreesBn: doctor.degreesBn,
        specialization: doctor.specialization,
        specializationEn: doctor.specializationEn,
        designationBn: doctor.designationBn,
        designationEn: doctor.designationEn,
        bmdcNumber: doctor.bmdcNumber,
        experienceYears: doctor.experienceYears,
        consultationFee: doctor.consultationFee,
        chamberRoom: doctor.chamberRoom,
        chamberAddress: doctor.chamberAddress || doctor.hospital?.address || 'চুয়াডাঙ্গা',
        treatedDiseases: doctor.treatedDiseases,
        photoUrl: doctor.photoUrl,
        posterUrl: doctor.posterUrl,
        walletBalance: doctor.walletBalance,
        activePackageName: doctor.activePackageName,
        packageExpiresAt: doctor.packageExpiresAt,
        subscriptionTier: doctor.subscriptionTier,
        subscriptionExpiresAt: doctor.subscriptionExpiresAt,
        remainingPosts: doctor.remainingPosts,
        remainingBoostDays: doctor.remainingBoostDays,
        isTelemedicineAvailable: doctor.isTelemedicineAvailable,
        telemedicineFee: doctor.telemedicineFee || 500,
        hospital: doctor.hospital,
        department: doctor.department,
        schedules: doctor.schedules,
        walletTransactions: doctor.walletTransactions,
        campaigns: doctor.campaigns,
        withdrawalRequests: doctor.withdrawalRequests,
        appointments: doctor.appointments,
      },
    });
  } catch (error: any) {
    console.error('Fetch me error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
  response.cookies.delete('cddoctor_session');
  return response;
}
