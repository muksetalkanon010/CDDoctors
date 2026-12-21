import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { resolveDonorForUser, getDonorCooldownInfo } from '@/lib/bloodDonorCooldown';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    let userRecord: any = null;
    try {
      userRecord = await db.user.findUnique({
        where: { id: session.userId },
        select: { phone: true, name: true, email: true, district: true },
      }).catch(() => null);
    } catch (e) {
      // Ignore
    }

    let isDonor = false;
    let donorStatus: string | null = null;
    let donorName: string | null = null;
    let donorBloodGroup: string | null = null;
    let donorAvailability: string | null = null;
    let donorLastDonationDate: string | null = null;
    let donorCooldownDaysRemaining = 0;

    try {
      const linkedDonor = await resolveDonorForUser(
        session.userId,
        userRecord?.phone,
        userRecord?.name
      );
      if (linkedDonor) {
        const cooldown = getDonorCooldownInfo(
          linkedDonor.lastDonationDate,
          linkedDonor.availability
        );
        isDonor = true;
        donorStatus = linkedDonor.status;
        donorName = linkedDonor.fullName;
        donorBloodGroup = linkedDonor.bloodGroup;
        donorAvailability = cooldown.effectiveAvailability;
        donorLastDonationDate = linkedDonor.lastDonationDate || null;
        donorCooldownDaysRemaining = cooldown.daysRemaining;
      }
    } catch (e) {
      // Ignore
    }

    let hospital = null;
    if (session.hospitalId) {
      try {
        hospital = await db.hospital.findUnique({
          where: { id: session.hospitalId },
          select: { id: true, name: true, slug: true, status: true, logoUrl: true },
        }).catch(() => null);
      } catch (e) {
        // Ignore
      }
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        ...session,
        phone: userRecord?.phone || null,
        district: userRecord?.district || session.district || 'চুয়াডাঙ্গা',
        isDonor,
        donorStatus,
        donorName,
        donorBloodGroup,
        donorAvailability,
        donorLastDonationDate,
        donorCooldownDaysRemaining,
      },
      hospital,
    });
  } catch (error) {
    return NextResponse.json({ authenticated: false, user: null });
  }
}
