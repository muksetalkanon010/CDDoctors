import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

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

export async function GET() {
  try {
    const rows = await db.ambulance.findMany({
      where: { isAvailable: true, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
    });

    const ambulances = rows.map((r) => {
      let facilities: string[] = [];
      try {
        const parsed = JSON.parse(r.facilities);
        if (Array.isArray(parsed)) facilities = parsed;
      } catch {}
      return { ...r, facilities };
    });

    return NextResponse.json({ success: true, ambulances });
  } catch (error) {
    console.error('Failed to fetch approved ambulances:', error);
    return NextResponse.json(
      { success: false, error: 'অ্যাম্বুলেন্স তালিকা লোড করতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { success: false, error: 'অনুগ্রহ করে সঠিক তথ্য প্রদান করুন।' },
        { status: 400 }
      );
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const driverPhone = typeof body.driverPhone === 'string' ? body.driverPhone.trim() : '';
    const driverName =
      typeof body.driverName === 'string' && body.driverName.trim()
        ? body.driverName.trim()
        : 'চালক';
    const type = ['ICU', 'AC', 'NON_AC', 'FREEZER'].includes(body.type) ? body.type : 'AC';
    const district =
      typeof body.district === 'string' && body.district.trim()
        ? body.district.trim()
        : 'চুয়াডাঙ্গা';
    const upazila =
      typeof body.upazila === 'string' && body.upazila.trim()
        ? body.upazila.trim()
        : 'চুয়াডাঙ্গা সদর';
    const locationDetails =
      typeof body.locationDetails === 'string' ? body.locationDetails.trim() : upazila;
    const vehicleModel =
      typeof body.vehicleModel === 'string' ? body.vehicleModel.trim() : 'Ambulance';
    const regNumber = typeof body.regNumber === 'string' ? body.regNumber.trim() : '';

    if (!name || !driverPhone) {
      return NextResponse.json(
        { success: false, error: 'অ্যাম্বুলেন্সের নাম ও মোবাইল নম্বর প্রদান করুন।' },
        { status: 400 }
      );
    }

    const created = await db.ambulance.create({
      data: {
        name,
        type,
        typeNameBn: getTypeNameBn(type),
        district,
        upazila,
        locationDetails: locationDetails || upazila,
        driverName,
        driverPhone,
        regNumber,
        vehicleModel: vehicleModel || 'Ambulance',
        isAvailable: true,
        status: 'PENDING',
        facilities: JSON.stringify(['অক্সিজেন', 'স্ট্রেচার']),
        approxFare: 'আলোচনা সাপেক্ষে',
      },
    });

    return NextResponse.json({
      success: true,
      ambulanceId: created.id,
      status: 'PENDING',
      message:
        'অ্যাম্বুলেন্স যুক্ত করার রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে! অ্যাডমিন অ্যাপ্রুভ করার পর এটি ওয়েবসাইটে প্রদর্শিত হবে।',
    });
  } catch (error) {
    console.error('Failed to submit ambulance request:', error);
    return NextResponse.json(
      { success: false, error: 'রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' },
      { status: 500 }
    );
  }
}
