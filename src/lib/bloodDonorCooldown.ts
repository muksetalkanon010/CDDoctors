import { db } from '@/lib/db';

export const DONOR_COOLDOWN_DAYS = 90;

export function getDonorCooldownInfo(
  lastDonationDate?: string | null,
  storedAvailability?: string | null
): {
  inCooldown: boolean;
  daysRemaining: number;
  effectiveAvailability: 'available' | 'unavailable';
} {
  if (lastDonationDate) {
    const parsed = new Date(`${lastDonationDate}T00:00:00`);
    if (!isNaN(parsed.getTime())) {
      const now = new Date();
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.floor(
        (todayMidnight.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diffDays >= 0 && diffDays < DONOR_COOLDOWN_DAYS) {
        return {
          inCooldown: true,
          daysRemaining: DONOR_COOLDOWN_DAYS - diffDays,
          effectiveAvailability: 'unavailable',
        };
      }

      if (diffDays >= DONOR_COOLDOWN_DAYS) {
        return {
          inCooldown: false,
          daysRemaining: 0,
          effectiveAvailability: 'available',
        };
      }
    }
  }

  return {
    inCooldown: false,
    daysRemaining: 0,
    effectiveAvailability: storedAvailability === 'unavailable' ? 'unavailable' : 'available',
  };
}

/**
 * Resolves the BloodDonor profile owned by the logged-in user.
 * Priority:
 * 1. Exact phone match with the user's verified login phone (auto-claims ownership from any previous creator).
 * 2. Donor profile created by this userId (e.g. registered with another number not yet claimed).
 */
export async function resolveDonorForUser(
  userId: string,
  userPhone?: string | null,
  _userName?: string | null
) {
  if (userPhone) {
    const phoneDonor = await db.bloodDonor.findFirst({
      where: { phone: userPhone },
    });
    if (phoneDonor) {
      if (phoneDonor.userId !== userId) {
        return await db.bloodDonor.update({
          where: { id: phoneDonor.id },
          data: { userId },
        });
      }
      return phoneDonor;
    }
  }

  return await db.bloodDonor.findFirst({
    where: { userId },
  });
}
