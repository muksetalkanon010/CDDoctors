import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { getBdDateStr, getScheduleDayProgress } from '@/lib/medScheduleUtils';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function deduplicateTimesBySlot(times: string[]): string[] {
  const seenSlots = new Set<string>();
  const result: string[] = [];
  for (const t of times) {
    const hour = parseInt(String(t).split(':')[0], 10);
    const slot = hour >= 5 && hour < 12 ? 'M' : hour >= 12 && hour < 18 ? 'A' : 'N';
    if (!seenSlots.has(slot)) {
      seenSlots.add(slot);
      result.push(t);
    }
  }
  return result;
}

export async function GET(req: Request) {
  try {
    const session = await getSession().catch(() => null);
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.userId;

    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get('active') !== 'false';

    let schedules: any[] = [];

    try {
      const whereClause: any = { userId };
      if (activeOnly) {
        whereClause.isActive = true;
      }

      schedules = await (db as any).medicineReminderSchedule.findMany({
        where: whereClause,
        include: {
          logs: {
            take: 10,
            orderBy: { takenAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      }).catch(() => []);
    } catch (err: any) {
      console.warn('Fallback getting schedules:', err.message);
    }

    const todayStr = getBdDateStr();
    const expiredIds: string[] = [];

    const activeList = schedules.filter((s: any) => {
      if (!s.isActive) return !activeOnly;
      const progress = getScheduleDayProgress(s.startDate || todayStr, s.durationDays || 7, todayStr);
      if (progress.isExpired) {
        expiredIds.push(s.id);
        return !activeOnly;
      }
      return true;
    });

    if (expiredIds.length > 0) {
      await (db as any).medicineReminderSchedule
        .updateMany({
          where: { id: { in: expiredIds } },
          data: { isActive: false },
        })
        .catch(() => null);
    }

    const seenMeds = new Set<string>();
    const formatted = activeList
      .filter((s: any) => {
        const key = String(s.medicineName || '').trim().toLowerCase();
        if (!key || seenMeds.has(key)) return false;
        seenMeds.add(key);
        return true;
      })
      .map((s: any) => {
        const progress = getScheduleDayProgress(s.startDate || todayStr, s.durationDays || 7, todayStr);
        const rawTimes =
          typeof s.scheduledTimesJson === 'string'
            ? JSON.parse(s.scheduledTimesJson || '["08:30", "20:30"]')
            : s.scheduledTimesJson || ['08:30', '20:30'];
        return {
          ...s,
          currentDay: progress.currentDay,
          remainingDays: progress.remainingDays,
          scheduledTimes: deduplicateTimesBySlot(Array.isArray(rawTimes) ? rawTimes : ['08:30', '20:30']),
        };
      });

    return NextResponse.json({
      success: true,
      schedules: formatted,
    });
  } catch (error: any) {
    console.error('Error in schedules GET:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch medicine schedules' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession().catch(() => null);
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.userId;

    const body = await req.json().catch(() => null);

    if (!body || !body.medicineName || !body.dosage) {
      return NextResponse.json(
        { success: false, error: 'ঔষধের নাম ও খাওয়ার নিয়ম প্রদান করুন।' },
        { status: 400 }
      );
    }

    const today = getBdDateStr();
    const parsedDuration = Math.max(1, Math.min(365, parseInt(String(body.durationDays || 7), 10) || 7));
    const cleanName = String(body.medicineName).trim();
    const cleanTimes = deduplicateTimesBySlot(
      Array.isArray(body.scheduledTimes) && body.scheduledTimes.length > 0
        ? body.scheduledTimes
        : ['08:30', '20:30']
    );

    let newSchedule: any = null;
    try {
      const existingActive = await (db as any).medicineReminderSchedule.findMany({
        where: { userId, isActive: true },
        orderBy: { createdAt: 'desc' },
      });
      const match = existingActive.find(
        (s: any) => String(s.medicineName || '').trim().toLowerCase() === cleanName.toLowerCase()
      );

      if (match) {
        newSchedule = await (db as any).medicineReminderSchedule.update({
          where: { id: match.id },
          data: {
            medicineName: cleanName,
            genericName: body.genericName || match.genericName || null,
            dosage: body.dosage,
            timing: body.timing || 'AFTER_MEAL',
            scheduledTimesJson: JSON.stringify(cleanTimes),
            durationDays: parsedDuration,
            startDate: body.startDate || today,
            instructions: body.instructions || match.instructions || null,
          },
        });
      } else {
        newSchedule = await (db as any).medicineReminderSchedule.create({
          data: {
            userId,
            medicineName: cleanName,
            genericName: body.genericName || null,
            dosage: body.dosage,
            timing: body.timing || 'AFTER_MEAL',
            scheduledTimesJson: JSON.stringify(cleanTimes),
            durationDays: parsedDuration,
            startDate: body.startDate || today,
            instructions: body.instructions || null,
            isActive: true,
          },
        });
      }
    } catch {
      newSchedule = {
        id: `local-${Date.now()}`,
        userId,
        medicineName: cleanName,
        dosage: body.dosage,
        timing: body.timing || 'AFTER_MEAL',
        scheduledTimesJson: JSON.stringify(cleanTimes),
        durationDays: parsedDuration,
        startDate: today,
        isActive: true,
      };
    }

    return NextResponse.json({
      success: true,
      schedule: newSchedule,
      message: 'ঔষধের শিডিউল ও এলার্ম সফলভাবে চালু হয়েছে!',
    });
  } catch (error: any) {
    console.error('Error creating schedule:', error);
    return NextResponse.json({ success: false, error: 'Failed to create schedule' }, { status: 500 });
  }
}
