import { NextResponse } from 'next/server';
import { getSession, AUTH_COOKIE_NAME } from '@/lib/auth';
import { db } from '@/lib/db';
import { resolveDonorForUser, getDonorCooldownInfo } from '@/lib/bloodDonorCooldown';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    let userRecord: any = null;
    let dbChecked = false;
    try {
      userRecord = await db.user.findUnique({
        where: { id: session.userId },
        select: { phone: true, name: true, email: true, district: true, isBlocked: true },
      });
      dbChecked = true;
    } catch (e) {
      // Transient DB error: do not falsely invalidate a valid JWT session
    }

    const isDevFallbackUser =
      process.env.NODE_ENV !== 'production' &&
      (session.userId === 'super-admin-root' || session.userId === 'demo-patient-user-01');

    if (dbChecked && (userRecord?.isBlocked || (!userRecord && !isDevFallbackUser))) {
      const res = NextResponse.json({
        authenticated: false,
        user: null,
        blocked: Boolean(userRecord?.isBlocked),
      });
      res.cookies.delete(AUTH_COOKIE_NAME);
      return res;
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

    const rawEmail = userRecord?.email ?? session.email ?? null;
    const isSyntheticEmail =
      typeof rawEmail === 'string' &&
      /^\+?\d+@(cddoctors\.com|siri-doctor\.com|healthbd\.local)$/i.test(rawEmail.trim());
    const publicEmail = isSyntheticEmail ? null : rawEmail;

    return NextResponse.json({
      authenticated: true,
      user: {
        ...session,
        name: userRecord?.name || session.name,
        email: publicEmail,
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
