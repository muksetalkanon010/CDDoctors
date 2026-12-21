import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { resolveDonorForUser, getDonorCooldownInfo } from '@/lib/bloodDonorCooldown';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'You must log in to update donor availability.' }, { status: 401 });
    }

    const body = await req.json();
    const { availability, lastDonationDate } = body;

    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: { phone: true, name: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
    }

    const donor = await resolveDonorForUser(session.userId, user.phone, user.name);
    if (!donor) {
      return NextResponse.json({ error: 'No registered blood donor profile found for your account.' }, { status: 404 });
    }

    let nextAvailability = donor.availability;
    let nextLastDonationDate = donor.lastDonationDate;

    if (lastDonationDate !== undefined) {
      nextLastDonationDate = lastDonationDate ? String(lastDonationDate).trim() : null;
      const cooldown = getDonorCooldownInfo(nextLastDonationDate, 'available');
      nextAvailability = cooldown.effectiveAvailability;
    } else if (availability && ['available', 'unavailable'].includes(availability)) {
      nextAvailability = availability;
      // If donor manually overrides to available/unavailable, clear old cooldown date
      if (nextLastDonationDate) {
        const currentCooldown = getDonorCooldownInfo(nextLastDonationDate, donor.availability);
        if (
          (availability === 'available' && currentCooldown.inCooldown) ||
          (availability === 'unavailable' && !currentCooldown.inCooldown)
        ) {
          nextLastDonationDate = null;
        }
      }
    } else {
      return NextResponse.json({ error: 'Invalid availability status.' }, { status: 400 });
    }

    const updatedDonor = await db.bloodDonor.update({
      where: { id: donor.id },
      data: {
        availability: nextAvailability,
        lastDonationDate: nextLastDonationDate,
      },
    });

    const cooldown = getDonorCooldownInfo(
      updatedDonor.lastDonationDate,
      updatedDonor.availability
    );

    return NextResponse.json({
      success: true,
      availability: cooldown.effectiveAvailability,
      lastDonationDate: updatedDonor.lastDonationDate,
      cooldownDaysRemaining: cooldown.daysRemaining,
      donor: updatedDonor,
    });
  } catch (error: any) {
    console.error('Failed to update donor availability:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
