import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { invalidateDashboardCache } from '@/lib/hospitalDashboardCache';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const hospital = await db.hospital.findUnique({
      where: { id: params.id },
      include: {
        facilities: true,
        district: true,
        doctors: {
          include: {
            department: true,
            schedules: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { doctors: true, departments: true } },
      },
    });

    if (!hospital) {
      return NextResponse.json({ error: 'Hospital not found' }, { status: 404 });
    }

    return NextResponse.json({ hospital });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();
    const {
      name,
      hospitalType,
      address,
      phone,
      emergencyPhone,
      email,
      website,
      googleMapUrl,
      licenseNumber,
      description,
      status,
      isFeatured,
      facilitiesText,
      logoUrl,
      coverUrl,
    } = body;

    const hospital = await db.hospital.update({
      where: { id: params.id },
      data: {
        name,
        hospitalType,
        address,
        phone,
        emergencyPhone,
        email,
        website,
        googleMapUrl: googleMapUrl !== undefined ? googleMapUrl : undefined,
        licenseNumber,
        description,
        logoUrl: logoUrl !== undefined ? logoUrl : undefined,
        coverUrl: coverUrl !== undefined ? coverUrl : undefined,
        status,
        isFeatured: Boolean(isFeatured),
      },
    });

    if (facilitiesText !== undefined) {
      await db.hospitalFacility.deleteMany({ where: { hospitalId: params.id } });
      const facs = String(facilitiesText)
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean);
      if (facs.length > 0) {
        await db.hospitalFacility.createMany({
          data: facs.map((f: string) => ({
            hospitalId: params.id,
            facilityName: f,
            isAvailable: true,
          })),
        });
      }
    }

    db.auditLog
      .create({
        data: {
          userId: user.userId,
          hospitalId: params.id,
          action: 'HOSPITAL_UPDATED_BY_ADMIN',
          details: `Updated hospital profile/cover photos and details for ${name}.`,
        },
      })
      .catch(() => {});

    invalidateDashboardCache(params.id);
    revalidateTag('home');
    revalidateTag('hospitals');
    revalidateTag('doctors');
    revalidatePath('/');
    revalidatePath('/hospitals');
    revalidatePath('/doctors');
    revalidatePath('/districts');

    return NextResponse.json({ hospital });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized. Please log in at /admin/login.' }, { status: 401 });
    }
    if (error?.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden. Admin access required.' }, { status: 403 });
    }
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();

    const updateData: any = {};
    if (body.status === 'ACTIVE' || body.status === 'INACTIVE' || body.status === 'ARCHIVED') {
      updateData.status = body.status;
    }
    if (typeof body.isFeatured === 'boolean') {
      updateData.isFeatured = body.isFeatured;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No valid fields provided' }, { status: 400 });
    }

    const hospital = await db.hospital.update({
      where: { id: params.id },
      data: updateData,
      select: { id: true, name: true, status: true, isFeatured: true },
    });

    db.auditLog
      .create({
        data: {
          userId: user.userId,
          action: 'UPDATE_HOSPITAL_STATUS',
          details: `Updated status to ${hospital.status} for: ${hospital.name}`,
        },
      })
      .catch(() => null);

    revalidateTag('home');
    revalidateTag('hospitals');
    revalidateTag('doctors');
    revalidatePath('/hospitals');
    revalidatePath('/');
    invalidateDashboardCache(hospital.id);

    return NextResponse.json({ success: true, hospital });
  } catch (error: any) {
    const status = error?.message === 'UNAUTHORIZED' ? 401 : error?.message === 'FORBIDDEN' ? 403 : 500;
    return NextResponse.json({ error: error.message || 'Failed to update hospital status' }, { status });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    // Single batch transaction = 1 DB round-trip instead of 8 sequential round-trips
    await db.$transaction([
      db.hospitalFacility.deleteMany({ where: { hospitalId: params.id } }),
      db.doctorSchedule.deleteMany({ where: { OR: [{ hospitalId: params.id }, { doctor: { hospitalId: params.id } }] } }),
      db.doctor.deleteMany({ where: { hospitalId: params.id } }),
      db.department.deleteMany({ where: { hospitalId: params.id } }),
      db.appointment.deleteMany({ where: { hospitalId: params.id } }),
      db.review.deleteMany({ where: { hospitalId: params.id } }),
      db.hospital.delete({ where: { id: params.id } }),
    ]);

    // Best-effort non-blocking audit log
    db.auditLog
      .create({
        data: {
          userId: user.userId,
          action: 'HOSPITAL_DELETED_BY_ADMIN',
          details: `Deleted hospital ID ${params.id}`,
        },
      })
      .catch(() => {});

    invalidateDashboardCache(params.id);
    revalidateTag('home');
    revalidateTag('hospitals');
    revalidateTag('doctors');
    revalidatePath('/');
    revalidatePath('/hospitals');
    revalidatePath('/doctors');
    revalidatePath('/districts');

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}
