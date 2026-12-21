import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { resolveDonorForUser } from '@/lib/bloodDonorCooldown';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: { phone: true, name: true },
    });

    const donor = await resolveDonorForUser(session.userId, user?.phone, user?.name);
    if (!donor) {
      return NextResponse.json({ error: 'Donor profile not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, donor });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: { phone: true, name: true },
    });

    const donor = await resolveDonorForUser(session.userId, user?.phone, user?.name);
    if (!donor) {
      return NextResponse.json({ error: 'Donor profile not found.' }, { status: 404 });
    }

    const body = await request.json();
    const { fullName, phone, bloodGroup, age, gender, district, area } = body;

    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      return NextResponse.json({ error: 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' }, { status: 400 });
    }

    const cleanedPhone = String(phone || '').trim().replace(/\D/g, '');
    if (!/^01\d{9}$/.test(cleanedPhone)) {
      return NextResponse.json(
        { error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যা 01 দিয়ে শুরু হবে)।' },
        { status: 400 }
      );
    }

    if (cleanedPhone !== donor.phone) {
      const conflict = await db.bloodDonor.findUnique({ where: { phone: cleanedPhone } });
      if (conflict && conflict.id !== donor.id) {
        return NextResponse.json(
          { error: 'এই মোবাইল নম্বরটি ইতোমধ্যে অন্য একটি ডোনার প্রোফাইলে ব্যবহৃত হয়েছে।' },
          { status: 400 }
        );
      }
    }

    const validBloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    if (!bloodGroup || !validBloodGroups.includes(bloodGroup)) {
      return NextResponse.json({ error: 'সঠিক রক্তের গ্রুপ নির্বাচন করুন।' }, { status: 400 });
    }

    const numAge = Number(age);
    if (isNaN(numAge) || numAge < 18 || numAge > 65) {
      return NextResponse.json(
        {
          error:
            numAge > 65
              ? 'রক্তদাতার বয়স সর্বোচ্চ ৬৫ বছরের মধ্যে হতে হবে।'
              : 'রক্তদাতার বয়স অবশ্যই ১৮ বছর বা তার বেশি হতে হবে।',
        },
        { status: 400 }
      );
    }

    const cleanArea = String(area || '').trim() || donor.area;
    const cleanDistrict = String(district || '').trim();
    const finalAddress = cleanDistrict ? `${cleanArea}, ${cleanDistrict}` : cleanArea;

    const updated = await db.bloodDonor.update({
      where: { id: donor.id },
      data: {
        userId: session.userId,
        fullName: fullName.trim(),
        phone: cleanedPhone,
        bloodGroup,
        age: numAge,
        gender: gender || donor.gender,
        area: cleanArea,
        address: finalAddress,
      },
    });

    return NextResponse.json({ success: true, donor: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: { phone: true, name: true },
    });

    const donor = await resolveDonorForUser(session.userId, user?.phone, user?.name);
    if (!donor) {
      return NextResponse.json({ error: 'Donor profile not found.' }, { status: 404 });
    }

    await db.bloodDonor.delete({
      where: { id: donor.id },
    });

    return NextResponse.json({ success: true, message: 'Donor profile deleted.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
