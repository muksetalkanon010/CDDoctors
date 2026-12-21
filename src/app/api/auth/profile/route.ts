import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function PUT(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized session' }, { status: 401 });
    }

    const { name, email, phone, district } = await request.json();

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Full name is required' }, { status: 400 });
    }

    const trimmedEmail = typeof email === 'string' ? email.trim() : '';
    const isSyntheticEmail = (val: string | null | undefined) =>
      typeof val === 'string' &&
      /^\+?\d+@(cddoctors\.com|siri-doctor\.com|healthbd\.local)$/i.test(val.trim());

    const updatedUser = await db.user.update({
      where: { id: session.userId },
      data: {
        name: name.trim(),
        email: trimmedEmail && !isSyntheticEmail(trimmedEmail) ? trimmedEmail : undefined,
        phone: phone ? phone.trim() : undefined,
        district: district ? district.trim() : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: isSyntheticEmail(updatedUser.email) ? null : updatedUser.email,
        phone: updatedUser.phone,
        district: updatedUser.district || 'চুয়াডাঙ্গা',
      },
    });
  } catch (error: any) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update profile' }, { status: 500 });
  }
}
