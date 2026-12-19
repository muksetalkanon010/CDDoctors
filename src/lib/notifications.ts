import { db } from '@/lib/db';
import { normalizeBdPhoneNumber } from '@/lib/otpService';
import { isWebPushConfigured, sendWebPushNotification } from '@/lib/webPush';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(val: string | number): string {
  return String(val).replace(/[0-9]/g, (d) => BN_DIGITS[parseInt(d, 10)] ?? d);
}

export function toEnglishDigits(val: string): string {
  return val.replace(/[০-৯]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

export function normalizePhoneForNotification(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  const english = toEnglishDigits(String(rawPhone).trim());
  return normalizeBdPhoneNumber(english);
}

export interface CreateAppointmentNotificationParams {
  patientPhone?: string | null;
  patientName?: string | null;
  doctorName: string;
  hospitalName?: string | null;
  serialNumber: number;
  appointmentCode: string;
  appointmentDate?: Date | string | null;
  roomNumber?: string | null;
  isTelemedicine?: boolean;
}

/**
 * Automatically creates a private, phone-locked notification whenever an appointment
 * is booked by the patient, hospital OPD desk, doctor assistant, or telemedicine.
 */
export async function createAppointmentNotification(params: CreateAppointmentNotificationParams) {
  try {
    const normalizedPhone = normalizePhoneForNotification(params.patientPhone);
    if (!normalizedPhone) return null;

    // Look up registered user account by normalized phone (if any)
    const matchedUser = await db.user
      .findFirst({
        where: {
          OR: [
            { phone: normalizedPhone },
            { email: `${normalizedPhone}@cddoctors.com` },
          ],
        },
        select: { id: true },
      })
      .catch(() => null);

    const serialStr = toBanglaDigits(String(params.serialNumber).padStart(2, '0'));
    const dateLabel = params.appointmentDate
      ? new Date(params.appointmentDate).toLocaleDateString('bn-BD', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : 'নির্ধারিত তারিখ';

    const title = params.isTelemedicine
      ? `টেলিমেডিসিন সিরিয়াল নিশ্চিত হয়েছে (#${serialStr})`
      : `নতুন চেম্বার সিরিয়াল নিশ্চিত হয়েছে (#${serialStr})`;

    const placeLabel = params.isTelemedicine
      ? 'অনলাইন ভিডিও কনসালটেশন'
      : params.hospitalName || 'নির্ধারিত হাসপাতাল';

    const summary = `${params.doctorName}-এর সাথে আপনার সিরিয়াল নম্বর ${serialStr} (${placeLabel})। কোড: ${params.appointmentCode}`;

    const details: string[] = [
      `রোগীর নাম: ${params.patientName || 'সম্মানিত রোগী'}`,
      `ডাক্তার: ${params.doctorName}`,
      `স্থান: ${placeLabel}`,
      `সিরিয়াল নম্বর: ${serialStr}`,
      `তারিখ: ${dateLabel}`,
      `অ্যাপয়েন্টমেন্ট কোড: ${params.appointmentCode}`,
    ];

    if (params.roomNumber && !params.isTelemedicine) {
      details.push(`চেম্বার / রুম: ${params.roomNumber}`);
    }

    // Auto-expire appointment notifications after 14 days
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const notification = await db.notification.create({
      data: {
        title,
        summary,
        details: JSON.stringify(details),
        type: 'appointment',
        link: `/serial-tracker?code=${encodeURIComponent(params.appointmentCode)}`,
        actionText: 'লাইভ সিরিয়াল দেখুন',
        targetAudience: 'USER_PRIVATE',
        targetUserId: matchedUser?.id || null,
        targetPhone: normalizedPhone,
        isActive: true,
        expiresAt,
        createdBy: 'SYSTEM_APPOINTMENT',
      },
    });

    if (isWebPushConfigured()) {
      const subFilters: any[] = [{ userPhone: normalizedPhone }];
      if (matchedUser?.id) subFilters.push({ userId: matchedUser.id });

      const subs = await db.pushSubscription
        .findMany({ where: { OR: subFilters } })
        .catch(() => []);

      for (const sub of subs) {
        const pushRes = await sendWebPushNotification(
          { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
          {
            title,
            body: summary,
            url: `/serial-tracker?code=${encodeURIComponent(params.appointmentCode)}`,
            tag: `serial-${params.appointmentCode}`,
          }
        );
        if (pushRes.expired) {
          await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
        }
      }
    }

    return notification;
  } catch (err) {
    console.error('Failed to create appointment notification:', err);
    return null;
  }
}
