import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { STATIC_AMBULANCES } from '@/lib/staticAmbulanceData';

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

function parseFacilities(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);

    const rows = await db.ambulance.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const ambulances = rows.map((a) => ({
      ...a,
      facilities: parseFacilities(a.facilities),
    }));

    return NextResponse.json({ success: true, ambulances });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error loading admin ambulances:', error);
    return NextResponse.json({ success: false, error: 'Failed to load ambulances' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();

    if (body.action === 'SEED_DEFAULTS') {
      const existingCount = await db.ambulance.count();
      if (existingCount > 0) {
        return NextResponse.json(
          { success: false, error: 'Ambulances already exist in database.' },
          { status: 400 }
        );
      }

      await db.ambulance.createMany({
        data: STATIC_AMBULANCES.map((item) => ({
          name: item.name,
          type: item.type,
          typeNameBn: item.typeNameBn,
          district: item.district,
          upazila: item.upazila,
          locationDetails: item.locationDetails,
          driverName: item.driverName,
          driverPhone: item.driverPhone,
          regNumber: item.regNumber,
          vehicleModel: item.vehicleModel,
          isAvailable: item.isAvailable,
          facilities: JSON.stringify(item.facilities || []),
          approxFare: item.approxFare,
        })),
      });

      revalidatePath('/ambulance');
      revalidatePath('/emergency');
      const rows = await db.ambulance.findMany({ orderBy: { createdAt: 'desc' } });
      return NextResponse.json({
        success: true,
        ambulances: rows.map((a) => ({ ...a, facilities: parseFacilities(a.facilities) })),
        message: 'Default ambulances imported successfully.',
      });
    }

    const {
      name,
      type = 'AC',
      typeNameBn,
      district = 'চুয়াডাঙ্গা',
      upazila = 'চুয়াডাঙ্গা সদর',
      locationDetails = '',
      driverName,
      driverPhone,
      regNumber = '',
      vehicleModel = '',
      isAvailable = true,
      facilities = [],
      approxFare = 'আলোচনা সাপেক্ষে',
    } = body;

    if (!name?.trim() || !driverName?.trim() || !driverPhone?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Ambulance name, driver name, and phone number are required.' },
        { status: 400 }
      );
    }

    const facilitiesArr = Array.isArray(facilities)
      ? facilities.map((f: any) => String(f).trim()).filter(Boolean)
      : typeof facilities === 'string'
      ? facilities.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const created = await db.ambulance.create({
      data: {
        name: name.trim(),
        type,
        typeNameBn: typeNameBn?.trim() || getTypeNameBn(type),
        district: district.trim(),
        upazila: upazila.trim(),
        locationDetails: locationDetails.trim(),
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        regNumber: regNumber.trim(),
        vehicleModel: vehicleModel.trim(),
        isAvailable: Boolean(isAvailable),
        facilities: JSON.stringify(facilitiesArr),
        approxFare: approxFare.trim() || 'আলোচনা সাপেক্ষে',
      },
    });

    revalidatePath('/ambulance');
    revalidatePath('/emergency');

    return NextResponse.json({
      success: true,
      ambulance: { ...created, facilities: parseFacilities(created.facilities) },
      message: 'Ambulance added successfully.',
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Error creating ambulance:', error);
    return NextResponse.json({ success: false, error: 'Failed to create ambulance' }, { status: 500 });
  }
}
