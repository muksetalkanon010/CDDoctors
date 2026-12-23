import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function getTypeNameBn(type: string): string {
  switch (type) {
    case 'ICU':
      return 'আইসিইউ লাইফ সাপোর্ট';
    case 'AC':
      return 'এসি অ্যাম্বুলেন্স';
    case 'FREEZER':
      return 'ফ্রিজার অ্যাম্বুলেন্স';
    case 'NON_AC':
      return 'নন-এসি অ্যাম্বুলেন্স';
    default:
      return 'অ্যাম্বুলেন্স সেবা';
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();

    const updateData: any = {};
    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.type !== undefined) {
      updateData.type = body.type;
      if (body.typeNameBn === undefined) {
        updateData.typeNameBn = getTypeNameBn(body.type);
      }
    }
    if (body.typeNameBn !== undefined) updateData.typeNameBn = String(body.typeNameBn).trim();
    if (body.district !== undefined) updateData.district = String(body.district).trim();
    if (body.upazila !== undefined) updateData.upazila = String(body.upazila).trim();
    if (body.locationDetails !== undefined) updateData.locationDetails = String(body.locationDetails).trim();
    if (body.driverName !== undefined) updateData.driverName = String(body.driverName).trim();
    if (body.driverPhone !== undefined) updateData.driverPhone = String(body.driverPhone).trim();
    if (body.regNumber !== undefined) updateData.regNumber = String(body.regNumber).trim();
    if (body.vehicleModel !== undefined) updateData.vehicleModel = String(body.vehicleModel).trim();
    if (body.isAvailable !== undefined) updateData.isAvailable = Boolean(body.isAvailable);
    if (body.status !== undefined && ['PENDING', 'APPROVED', 'REJECTED'].includes(body.status)) {
      updateData.status = body.status;
    }
    if (body.approxFare !== undefined) updateData.approxFare = String(body.approxFare).trim();
    if (body.facilities !== undefined) {
      const arr = Array.isArray(body.facilities)
        ? body.facilities.map((f: any) => String(f).trim()).filter(Boolean)
        : typeof body.facilities === 'string'
        ? body.facilities.split(',').map((s: string) => s.trim()).filter(Boolean)
        : [];
      updateData.facilities = JSON.stringify(arr);
    }

    const updated = await db.ambulance.update({
      where: { id: params.id },
      data: updateData,
    });

    revalidatePath('/ambulance');
    revalidatePath('/emergency');

    let parsedFacilities: string[] = [];
    try {
      parsedFacilities = JSON.parse(updated.facilities);
    } catch {}

    return NextResponse.json({
      success: true,
      ambulance: { ...updated, facilities: parsedFacilities },
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error updating ambulance:', error);
    return NextResponse.json({ success: false, error: 'Failed to update ambulance' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    await db.ambulance.delete({
      where: { id: params.id },
    });

    revalidatePath('/ambulance');
    revalidatePath('/emergency');

    return NextResponse.json({ success: true, message: 'Ambulance deleted successfully.' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error deleting ambulance:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete ambulance' }, { status: 500 });
  }
}
