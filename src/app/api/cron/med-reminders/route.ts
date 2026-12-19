import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sendWebPushNotification } from '@/lib/webPush';
import { normalizePhoneForNotification, toBanglaDigits } from '@/lib/notifications';
import { getScheduleDayProgress } from '@/lib/medScheduleUtils';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function getBdNowParts() {
  const bdNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
  const dateStr = bdNow.toISOString().split('T')[0];
  const hours = bdNow.getUTCHours();
  const minutes = bdNow.getUTCMinutes();
  return {
    dateStr,
    totalMinutes: hours * 60 + minutes,
  };
}

function parseTimeToMinutes(hhmm: string): number | null {
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export async function GET(request: Request) {
  try {
    // Optional CRON_SECRET verification when configured
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = request.headers.get('authorization');
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
    }

    const { dateStr, totalMinutes } = getBdNowParts();

    const activeSchedules = await db.medicineReminderSchedule.findMany({
      where: { isActive: true },
      include: {
        logs: {
          where: { date: dateStr },
          select: { scheduledTime: true, status: true },
        },
      },
    });

    let dispatchedCount = 0;
    let pushSentCount = 0;
    const expiredIds: string[] = [];

    for (const schedule of activeSchedules) {
      const progress = getScheduleDayProgress(schedule.startDate, schedule.durationDays, dateStr);
      if (progress.isExpired) {
        expiredIds.push(schedule.id);
        continue;
      }

      let times: string[] = [];
      try {
        const parsed = JSON.parse(schedule.scheduledTimesJson);
        if (Array.isArray(parsed)) times = parsed;
      } catch {
        continue;
      }

      for (const scheduledTime of times) {
        const schedMinutes = parseTimeToMinutes(scheduledTime);
        if (schedMinutes === null) continue;

        const elapsed = totalMinutes - schedMinutes;
        // Trigger within [0..60] minutes of scheduled time:
        // Attempt 1: 0..14 min (initial), Attempt 2: 15..29 min (+15m), Attempt 3: 30..44 min (+30m), Attempt 4: 45..60 min (+45m)
        if (elapsed < 0 || elapsed > 60) continue;

        const attempt = elapsed < 15 ? 1 : elapsed < 30 ? 2 : elapsed < 45 ? 3 : 4;

        // Skip if user already marked TAKEN or SKIPPED
        const alreadyHandled = schedule.logs.some(
          (l) =>
            l.scheduledTime === scheduledTime &&
            (l.status === 'TAKEN' || l.status === 'SKIPPED')
        );
        if (alreadyHandled) continue;

        // Deduplicate per (scheduleId, date, scheduledTime, attempt)
        const existingDispatch = await db.medReminderDispatch.findUnique({
          where: {
            scheduleId_date_scheduledTime_attempt: {
              scheduleId: schedule.id,
              date: dateStr,
              scheduledTime,
              attempt,
            },
          },
        });
        if (existingDispatch) continue;

        await db.medReminderDispatch.create({
          data: {
            scheduleId: schedule.id,
            date: dateStr,
            scheduledTime,
            attempt,
          },
        });

        dispatchedCount++;

        let normalizedPhone: string | null = null;
        if (schedule.userId) {
          const owner = await db.user
            .findUnique({ where: { id: schedule.userId }, select: { phone: true } })
            .catch(() => null);
          normalizedPhone = normalizePhoneForNotification(owner?.phone);
        }
        const timeBn = toBanglaDigits(scheduledTime);
        const isFollowUp = attempt > 1;
        const title = isFollowUp
          ? `মিসড ডোজ রিমাইন্ডার: ${schedule.medicineName}`
          : `ঔষধ সেবনের সময় হয়েছে: ${schedule.medicineName}`;

        const body = isFollowUp
          ? `আপনি কি ${timeBn}-এর ${schedule.medicineName} (${schedule.dosage || 'নির্ধারিত ডোজ'}) খেয়েছেন? না খেয়ে থাকলে এখনই সেবন করুন।`
          : `এখন ${timeBn} — ${schedule.medicineName} (${schedule.dosage || 'নির্ধারিত ডোজ'}) সেবনের সময় হয়েছে।`;

        // 1. Create in-app private notification (auto-expires in 24h)
        if (schedule.userId || normalizedPhone) {
          await db.notification
            .create({
              data: {
                title,
                summary: body,
                type: 'health',
                link: '/patient/med-schedule',
                actionText: 'মেডিসিন রুটিন দেখুন',
                targetAudience: 'USER_PRIVATE',
                targetUserId: schedule.userId || null,
                targetPhone: normalizedPhone,
                isActive: true,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                createdBy: 'SYSTEM_MED_REMINDER',
              },
            })
            .catch(() => {});
        }

        // 2. Send Web Push to all subscribed devices for this user/phone
        const subFilters: any[] = [];
        if (schedule.userId) subFilters.push({ userId: schedule.userId });
        if (normalizedPhone) subFilters.push({ userPhone: normalizedPhone });

        if (subFilters.length > 0) {
          const subscriptions = await db.pushSubscription.findMany({
            where: { OR: subFilters },
          });

          for (const sub of subscriptions) {
            const res = await sendWebPushNotification(
              { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
              {
                title,
                body,
                url: '/patient/med-schedule',
                tag: `med-${schedule.id}-${dateStr}-${scheduledTime}`,
              }
            );
            if (res.ok) {
              pushSentCount++;
            } else if (res.expired) {
              await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
            }
          }
        }
      }
    }

    if (expiredIds.length > 0) {
      await db.medicineReminderSchedule
        .updateMany({
          where: { id: { in: expiredIds } },
          data: { isActive: false },
        })
        .catch(() => null);
    }

    return NextResponse.json({
      success: true,
      date: dateStr,
      dispatchedCount,
      pushSentCount,
    });
  } catch (error: any) {
    console.error('Med reminder cron error:', error);
    return NextResponse.json({ success: false, error: 'Failed to process reminders' }, { status: 500 });
  }
}
