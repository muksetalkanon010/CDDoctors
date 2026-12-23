import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { getDoctorSessionId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  try {
    const doctorId = getDoctorSessionId();

    if (!doctorId) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      name,
      nameEn,
      phone,
      degrees,
      degreesBn,
      specialization,
      specializationEn,
      designationBn,
      designationEn,
      bmdcNumber,
      experienceYears,
      consultationFee,
      chamberRoom,
      chamberAddress,
      photoUrl,
      bio,
      treatedDiseases,
      schedules, // array of dayOfWeek integers [0, 1, 2, ...]
      visitingHours,
      startTime,
      endTime,
      isTelemedicineAvailable,
      telemedicineFee,
    } = body;

    // Update Doctor Profile Details
    const parsedConsultationFee: number | null | undefined =
      consultationFee === '' || consultationFee === null
        ? null
        : consultationFee !== undefined
        ? Number.isFinite(parseInt(String(consultationFee), 10))
          ? Math.max(0, parseInt(String(consultationFee), 10))
          : null
        : undefined;

    await db.doctor.update({
      where: { id: doctorId },
      data: {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(nameEn !== undefined && { nameEn: String(nameEn).trim() || null }),
        ...(phone !== undefined && { phone: String(phone).trim() }),
        ...(degrees !== undefined && { degrees: String(degrees).trim() }),
        ...(degreesBn !== undefined && { degreesBn: String(degreesBn).trim() || null }),
        ...(specialization !== undefined && { specialization: String(specialization).trim() }),
        ...(specializationEn !== undefined && { specializationEn: String(specializationEn).trim() || null }),
        ...(designationBn !== undefined && { designationBn: String(designationBn).trim() || null }),
        ...(designationEn !== undefined && { designationEn: String(designationEn).trim() || null }),
        ...(bmdcNumber !== undefined && { bmdcNumber: String(bmdcNumber).trim() }),
        ...(experienceYears !== undefined && { experienceYears: Math.max(0, parseInt(String(experienceYears), 10) || 0) }),
        ...(parsedConsultationFee !== undefined && { consultationFee: parsedConsultationFee }),
        ...(chamberRoom !== undefined && { chamberRoom: String(chamberRoom).trim() }),
        ...(chamberAddress !== undefined && { chamberAddress: String(chamberAddress).trim() }),
        ...(photoUrl !== undefined && { photoUrl: String(photoUrl).trim() }),
        ...(bio !== undefined && { bio: String(bio).trim() }),
        ...(treatedDiseases !== undefined && { treatedDiseases: String(treatedDiseases).trim() }),
        ...(isTelemedicineAvailable !== undefined && { isTelemedicineAvailable: Boolean(isTelemedicineAvailable) }),
        ...(telemedicineFee !== undefined && { telemedicineFee: Math.max(0, parseInt(String(telemedicineFee), 10) || 0) }),
      },
      select: { id: true },
    });

    // If schedules array provided, synchronize doctor schedules
    if (Array.isArray(schedules)) {
      await db.doctorSchedule.deleteMany({
        where: { doctorId },
      });

      if (schedules.length > 0) {
        const timeText = visitingHours ? String(visitingHours).trim() : (startTime ? String(startTime).trim() : 'প্রতিদিন বিকাল ৫:০০ টা - রাত ৯:০০ টা');
        await db.doctorSchedule.createMany({
          data: schedules.map((dayNum: number) => ({
            doctorId,
            dayOfWeek: dayNum,
            startTime: timeText,
            endTime: endTime ? String(endTime).trim() : '',
            slotDurationMinutes: 20,
            maxPatients: 10,
          })),
        });
      }
    }

    // Refetch updated doctor with fresh schedules (never expose passwordHash)
    const rawFinalDoctor = await db.doctor.findUnique({
      where: { id: doctorId },
      include: {
        hospital: { select: { id: true, name: true, address: true, phone: true } },
        department: { select: { id: true, nameBn: true, nameEn: true } },
        schedules: {
          include: {
            hospital: { select: { id: true, name: true, address: true, phone: true } },
          },
        },
        walletTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        campaigns: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    const finalDoctor = rawFinalDoctor
      ? (({ passwordHash: _omit, ...safe }) => safe)(rawFinalDoctor as any)
      : null;

    revalidateTag('doctors');
    revalidateTag('home');
    revalidateTag('hospitals');
    revalidatePath('/');
    revalidatePath('/doctors');
    revalidatePath(`/doctors/${doctorId}`);
    if (finalDoctor?.slug) {
      revalidatePath(`/doctors/${finalDoctor.slug}`);
    }
    revalidatePath('/telemedicine');

    return NextResponse.json(
      {
        success: true,
        message: 'Profile updated successfully!',
        doctor: finalDoctor,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: any) {
    console.error('Update doctor profile error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update profile' },
      { status: 500 }
    );
  }
}
