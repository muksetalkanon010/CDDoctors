import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const doctor = await db.doctor.findUnique({
      where: { id: params.id },
      include: {
        hospital: { select: { id: true, name: true, phone: true } },
        department: true,
        schedules: true,
      },
    });

    if (!doctor) {
      return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, doctor });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();
    const {
      name,
      photoUrl,
      posterUrl,
      degrees,
      specialization,
      bmdcNumber,
      experienceYears,
      bio,
      treatedDiseases,
      consultationFee,
      chamberRoom,
      phone,
      hospitalId,
      departmentId,
      status,
      availableDays, // Array of numbers e.g. [6, 0, 1, 2, 3, 4]
      scheduleSlots, // Array of { days: number[], startTime: string, endTime: string }
      isTelemedicineAvailable,
      telemedicineFee,
    } = body;

    // Verify doctor exists before updating
    const existingDoctor = await db.doctor.findUnique({
      where: { id: params.id },
    });

    if (!existingDoctor) {
      return NextResponse.json({ 
        error: 'Doctor record not found in database. Please refresh the page to reload active doctor profiles.' 
      }, { status: 404 });
    }

    // Auto-generate slug if missing or changed
    let doctorSlug = existingDoctor.slug;
    if (name && name !== existingDoctor.name) {
      let baseSlug = name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      if (!baseSlug) baseSlug = 'doctor';
      doctorSlug = baseSlug;
      let counter = 1;
      while (await db.doctor.findFirst({ where: { slug: doctorSlug, NOT: { id: params.id } } })) {
        doctorSlug = `${baseSlug}-${counter}`;
        counter++;
      }
    }

    const parsedFee: number | null | undefined =
      consultationFee === '' || consultationFee === null
        ? null
        : consultationFee !== undefined
        ? Number.isFinite(Number(consultationFee))
          ? Number(consultationFee)
          : null
        : existingDoctor.consultationFee;

    const updateData: any = {
      name: name || existingDoctor.name,
      slug: doctorSlug,
      degrees: degrees || existingDoctor.degrees,
      specialization: specialization || existingDoctor.specialization,
      bmdcNumber: bmdcNumber || existingDoctor.bmdcNumber,
      experienceYears: experienceYears !== undefined ? Number(experienceYears) : existingDoctor.experienceYears,
      bio: bio !== undefined ? bio : existingDoctor.bio,
      treatedDiseases: treatedDiseases !== undefined ? treatedDiseases : (existingDoctor as any).treatedDiseases || null,
      consultationFee: parsedFee,
      chamberRoom: chamberRoom || existingDoctor.chamberRoom,
      phone: phone || existingDoctor.phone,
      photoUrl: photoUrl || existingDoctor.photoUrl,
      posterUrl: posterUrl !== undefined ? (posterUrl || null) : (existingDoctor as any).posterUrl,
      status: status || existingDoctor.status,
      isTelemedicineAvailable:
        isTelemedicineAvailable !== undefined
          ? Boolean(isTelemedicineAvailable)
          : existingDoctor.isTelemedicineAvailable,
      telemedicineFee:
        telemedicineFee !== undefined
          ? Number(telemedicineFee) || 500
          : existingDoctor.telemedicineFee,
    };

    if (hospitalId && hospitalId !== existingDoctor.hospitalId) {
      updateData.hospital = { connect: { id: hospitalId } };
    }

    if (departmentId && departmentId !== existingDoctor.departmentId) {
      updateData.department = { connect: { id: departmentId } };
    }

    const doctor = await db.doctor.update({
      where: { id: params.id },
      data: updateData,
    });

    // Update schedules if scheduleSlots or availableDays is provided
    if (Array.isArray(scheduleSlots) && scheduleSlots.length > 0) {
      const scheduleRows: {
        doctorId: string;
        hospitalId?: string;
        roomNumber: string;
        consultationFee: number | null;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        slotDurationMinutes: number;
        maxPatients: number;
      }[] = [];

      for (const slot of scheduleSlots) {
        const slotDays = Array.isArray(slot?.days) ? slot.days : [];
        const start = typeof slot?.startTime === 'string' && slot.startTime ? slot.startTime : '17:00';
        const end = typeof slot?.endTime === 'string' && slot.endTime ? slot.endTime : '20:00';
        for (const d of slotDays) {
          scheduleRows.push({
            doctorId: params.id,
            hospitalId: doctor.hospitalId || existingDoctor.hospitalId || undefined,
            roomNumber: chamberRoom || existingDoctor.chamberRoom || 'Room 101',
            consultationFee: parsedFee ?? null,
            dayOfWeek: Number(d),
            startTime: start,
            endTime: end,
            slotDurationMinutes: 20,
            maxPatients: 15,
          });
        }
      }

      if (scheduleRows.length > 0) {
        await db.doctorSchedule.deleteMany({ where: { doctorId: params.id } });
        await db.doctorSchedule.createMany({ data: scheduleRows });
      }
    } else if (Array.isArray(availableDays) && availableDays.length > 0) {
      await db.doctorSchedule.deleteMany({ where: { doctorId: params.id } });
      await db.doctorSchedule.createMany({
        data: availableDays.map((day: number) => ({
          doctorId: params.id,
          hospitalId: doctor.hospitalId || existingDoctor.hospitalId || undefined,
          roomNumber: chamberRoom || existingDoctor.chamberRoom || 'Room 101',
          consultationFee: parsedFee ?? null,
          dayOfWeek: Number(day),
          startTime: '17:00',
          endTime: '20:00',
          slotDurationMinutes: 20,
          maxPatients: 15,
        })),
      });
    }

    try {
      await db.auditLog.create({
        data: {
          userId: user.userId,
          hospitalId: doctor.hospitalId,
          action: 'DOCTOR_UPDATED_BY_ADMIN',
          details: `Updated doctor ${name} details and schedules.`,
        },
      });
    } catch (e) {
      console.log('Audit log skipped');
    }

    revalidatePath('/');
    revalidatePath('/doctors');
    revalidatePath('/telemedicine');
    revalidatePath('/hospitals');
    revalidatePath('/districts');

    return NextResponse.json({ success: true, doctor });
  } catch (error: any) {
    console.error('Error updating doctor:', error);
    return NextResponse.json({ error: error.message || 'Server error while updating doctor.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    // Single batch transaction = 1 DB round-trip
    await db.$transaction([
      db.doctorSchedule.deleteMany({ where: { doctorId: params.id } }),
      db.appointment.deleteMany({ where: { doctorId: params.id } }),
      db.review.deleteMany({ where: { doctorId: params.id } }),
      db.doctor.delete({ where: { id: params.id } }),
    ]);

    db.auditLog
      .create({
        data: {
          userId: user.userId,
          action: 'DOCTOR_DELETED_BY_ADMIN',
          details: `Deleted doctor ID ${params.id}`,
        },
      })
      .catch(() => {});

    revalidatePath('/');
    revalidatePath('/doctors');
    revalidatePath('/telemedicine');
    revalidatePath('/hospitals');
    revalidatePath('/districts');

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Doctor record not found or already deleted.' }, { status: 404 });
    }
    console.error('Error deleting doctor:', error);
    return NextResponse.json({ error: error.message || 'Server error while deleting doctor.' }, { status: 500 });
  }
}
