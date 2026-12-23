import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const rawDoctor = await db.doctor.findUnique({
      where: { id: params.id },
      include: {
        hospital: { select: { id: true, name: true, phone: true } },
        department: true,
        schedules: true,
      },
    });

    if (!rawDoctor) {
      return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });
    }

    const { passwordHash: _omit, ...safeDoctor } = rawDoctor;
    return NextResponse.json({ success: true, doctor: safeDoctor }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: any) {
    const status = error?.message === 'UNAUTHORIZED' ? 401 : error?.message === 'FORBIDDEN' ? 403 : 500;
    return NextResponse.json({ error: error.message || 'Server error' }, { status });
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

    // Preserve primary chamber metadata (name, address, serialPhone, location) when updating schedules
    const existingSchedules = await db.doctorSchedule
      .findMany({ where: { doctorId: params.id } })
      .catch(() => []);
    const primaryExisting =
      existingSchedules.find((s) => s.approvalStatus === 'APPROVED' && s.chamberName) ||
      existingSchedules[0] ||
      null;

    // Update schedules if scheduleSlots or availableDays is provided
    if (Array.isArray(scheduleSlots) && scheduleSlots.length > 0) {
      const scheduleRows: {
        doctorId: string;
        hospitalId?: string;
        chamberName?: string | null;
        chamberAddress?: string | null;
        division?: string | null;
        district?: string | null;
        roomNumber: string;
        consultationFee: number | null;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        slotDurationMinutes: number;
        maxPatients: number;
        approvalStatus: string;
      }[] = [];

      for (const slot of scheduleSlots) {
        const slotDays = Array.isArray(slot?.days) ? slot.days : [];
        const start = typeof slot?.startTime === 'string' && slot.startTime ? slot.startTime : '17:00';
        const end = typeof slot?.endTime === 'string' && slot.endTime ? slot.endTime : '20:00';
        for (const d of slotDays) {
          const prevMatch = existingSchedules.find(
            (s) => s.dayOfWeek === Number(d) && s.startTime === start && s.endTime === end
          );
          const meta = prevMatch || primaryExisting;
          scheduleRows.push({
            doctorId: params.id,
            hospitalId: meta?.hospitalId || doctor.hospitalId || existingDoctor.hospitalId || undefined,
            chamberName: meta?.chamberName || null,
            chamberAddress: meta?.chamberAddress || null,
            division: meta?.division || null,
            district: meta?.district || null,
            roomNumber: chamberRoom || meta?.roomNumber || existingDoctor.chamberRoom || 'Room 101',
            consultationFee: parsedFee ?? null,
            dayOfWeek: Number(d),
            startTime: start,
            endTime: end,
            slotDurationMinutes: meta?.slotDurationMinutes || 20,
            maxPatients: meta?.maxPatients || 15,
            approvalStatus: meta?.approvalStatus || 'APPROVED',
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
          hospitalId: primaryExisting?.hospitalId || doctor.hospitalId || existingDoctor.hospitalId || undefined,
          chamberName: primaryExisting?.chamberName || null,
          chamberAddress: primaryExisting?.chamberAddress || null,
          division: primaryExisting?.division || null,
          district: primaryExisting?.district || null,
          roomNumber: chamberRoom || existingDoctor.chamberRoom || 'Room 101',
          consultationFee: parsedFee ?? null,
          dayOfWeek: Number(day),
          startTime: '17:00',
          endTime: '20:00',
          slotDurationMinutes: 20,
          maxPatients: 15,
          approvalStatus: 'APPROVED',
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

    revalidateTag('home');
    revalidateTag('doctors');
    revalidateTag('hospitals');
    revalidatePath('/');
    revalidatePath('/doctors');
    revalidatePath(`/doctors/${params.id}`);
    revalidatePath('/telemedicine');
    revalidatePath('/hospitals');
    revalidatePath('/districts');

    const { passwordHash: _omit, ...safeUpdatedDoctor } = doctor;
    return NextResponse.json({ success: true, doctor: safeUpdatedDoctor }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: any) {
    const status = error?.message === 'UNAUTHORIZED' ? 401 : error?.message === 'FORBIDDEN' ? 403 : 500;
    console.error('Error updating doctor:', error);
    return NextResponse.json({ error: error.message || 'Server error while updating doctor.' }, { status });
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

    revalidateTag('home');
    revalidateTag('doctors');
    revalidateTag('hospitals');
    revalidatePath('/');
    revalidatePath('/doctors');
    revalidatePath(`/doctors/${params.id}`);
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
