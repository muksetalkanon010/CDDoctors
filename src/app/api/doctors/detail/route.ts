import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    const doctor = await db.doctor.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: {
        id: true,
        name: true,
        nameEn: true,
        slug: true,
        degrees: true,
        degreesBn: true,
        specialization: true,
        specializationEn: true,
        designationBn: true,
        designationEn: true,
        bmdcNumber: true,
        experienceYears: true,
        bio: true,
        treatedDiseases: true,
        languages: true,
        consultationFee: true,
        chamberRoom: true,
        chamberAddress: true,
        phone: true,
        createdAt: true,
        status: true,
        isTelemedicineAvailable: true,
        telemedicineFee: true,
        hospitalId: true,
        departmentId: true,
        hospital: {
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            phone: true,
            emergencyPhone: true,
            district: { select: { id: true, nameBn: true, nameEn: true, slug: true } },
          },
        },
        department: {
          select: { id: true, nameBn: true, nameEn: true },
        },
        schedules: {
          where: { approvalStatus: 'APPROVED' },
          orderBy: { dayOfWeek: 'asc' },
          select: {
            id: true,
            doctorId: true,
            hospitalId: true,
            chamberName: true,
            chamberAddress: true,
            roomNumber: true,
            division: true,
            district: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            consultationFee: true,
            slotDurationMinutes: true,
            maxPatients: true,
            isTelemedicine: true,
            approvalStatus: true,
          },
        },
      },
    });

    if (!doctor) return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });

    const v = doctor.createdAt ? new Date(doctor.createdAt).getTime() : 1;
    return NextResponse.json({
      doctor: {
        ...doctor,
        photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(doctor.id)}&v=${v}`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
