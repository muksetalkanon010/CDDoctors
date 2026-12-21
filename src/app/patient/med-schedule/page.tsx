'use client';

import React, { useState, useEffect } from 'react';
import { 
  Pill, 
  Clock, 
  CheckCircle2, 
  Plus, 
  Camera, 
  Sun, 
  Sunset, 
  Moon, 
  Check, 
  TrendingUp,
  X,
  Loader2,
  Calendar,
  Sparkles,
  UtensilsCrossed,
  Bell,
  BellRing,
  AlertCircle
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface MedicineScheduleItem {
  id: string;
  medicineName: string;
  genericName?: string;
  dosage: string;
  timing: string;
  scheduledTimes: string[];
  durationDays: number;
  startDate: string;
  instructions?: string;
  isActive: boolean;
  logs: {
    id: string;
    date: string;
    scheduledTime: string;
    status: string;
    takenAt: string;
  }[];
}

export default function SimpleMedicineSchedulePage() {
  const router = useRouter();
  const [schedules, setSchedules] = useState<MedicineScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isClosingAddModal, setIsClosingAddModal] = useState(false);

  const openAddModal = () => {
    setIsClosingAddModal(false);
    setIsAddModalOpen(true);
  };

  const closeAddModal = () => {
    setIsClosingAddModal(true);
    setTimeout(() => {
      setIsAddModalOpen(false);
      setIsClosingAddModal(false);
    }, 240);
  };

  // Quick Add Form State
  const [quickName, setQuickName] = useState('');
  const [quickSlotMorning, setQuickSlotMorning] = useState(true);
  const [quickSlotNoon, setQuickSlotNoon] = useState(false);
  const [quickSlotNight, setQuickSlotNight] = useState(true);
  const [quickTiming, setQuickTiming] = useState<'AFTER_MEAL' | 'BEFORE_MEAL'>('AFTER_MEAL');
  const [quickDurationDays, setQuickDurationDays] = useState<number>(7);
  const [savingQuickMed, setSavingQuickMed] = useState(false);

  // Reminder & Push Notification States
  const [notifPermission, setNotifPermission] = useState<string>('default');
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);
  const [reminderFeedback, setReminderFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [activeMissedReminders, setActiveMissedReminders] = useState<
    { scheduleId: string; medicineName: string; dosage: string; time: string; elapsed: number }[]
  >([]);

  // Bangladesh Standard Time (UTC+6) date string
  const todayStr = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().split('T')[0];

  // Bangla Formatted Today Date
  const banglaDays = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const banglaMonths = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const now = new Date();
  const todayFormattedBn = `${banglaDays[now.getDay()]}, ${now.getDate()} ${banglaMonths[now.getMonth()]}`;

  useEffect(() => {
    fetchSchedules();
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => reg.pushManager.getSubscription())
          .then((sub) => {
            if (sub) setPushSubscribed(true);
          })
          .catch(() => {});
      }
    }
  }, []);

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const handleEnableReminders = async () => {
    if (typeof window === 'undefined') return;
    setEnablingPush(true);
    setReminderFeedback(null);

    try {
      if (!('Notification' in window)) {
        try {
          localStorage.setItem('cd_in_app_reminders', '1');
        } catch {}
        playChimeSound();
        setReminderFeedback({
          type: 'info',
          text: 'এই ব্রাউজারে সরাসরি সিস্টেম নোটিফিকেশন সাপোর্ট নেই (HTTPS/Chrome বা হোম-স্ক্রিন PWA প্রয়োজন)। তবে অ্যাপ খোলা থাকলে সাউন্ড ও ইন-অ্যাপ রিমাইন্ডার চালু থাকবে।',
        });
        return;
      }

      if (Notification.permission === 'denied') {
        setNotifPermission('denied');
        setReminderFeedback({
          type: 'error',
          text: 'ব্রাউজারে নোটিফিকেশন ব্লক করা আছে। অনুগ্রহ করে ব্রাউজারের সাইট সেটিংস থেকে Notifications "Allow" করে আবার ক্লিক করুন।',
        });
        return;
      }

      const perm = await Notification.requestPermission();
      setNotifPermission(perm);

      if (perm === 'granted') {
        let subscribed = false;
        if ('serviceWorker' in navigator) {
          try {
            const reg = await navigator.serviceWorker.register('/sw.js');
            await navigator.serviceWorker.ready;

            const keyRes = await fetch('/api/patient/push-subscribe');
            const keyData = await keyRes.json();

            if (keyData.configured && keyData.publicKey) {
              const subscription = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
              });
              await fetch('/api/patient/push-subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subscription }),
              });
              subscribed = true;
              setPushSubscribed(true);
            }
          } catch (swErr) {
            console.warn('Service worker push registration skipped:', swErr);
          }
        }

        playChimeSound();
        try {
          new Notification('CD Doctors — মেডিসিন রিমাইন্ডার চালু হয়েছে', {
            body: 'ঔষধ সেবনের সময় হলে আপনি নিয়মিত রিমাইন্ডার নোটিফিকেশন পাবেন।',
            icon: '/logo.png',
          });
        } catch {}

        setReminderFeedback({
          type: 'success',
          text: subscribed
            ? 'ফোনে Web Push ও অটোমেটিক রিমাইন্ডার সফলভাবে চালু হয়েছে!'
            : 'নোটিফিকেশন রিমাইন্ডার সফলভাবে চালু হয়েছে!',
        });
      } else if (perm === 'denied') {
        setReminderFeedback({
          type: 'error',
          text: 'নোটিফিকেশন পারমিশন দেওয়া হয়নি। সাইট সেটিংস থেকে Notifications "Allow" করুন।',
        });
      } else {
        setReminderFeedback({
          type: 'info',
          text: 'রিমাইন্ডার চালু করতে ব্রাউজারের পপ-আপ থেকে "Allow" নির্বাচন করুন।',
        });
      }
    } catch (err) {
      console.error('Failed to enable phone reminders:', err);
      setReminderFeedback({
        type: 'error',
        text: 'রিমাইন্ডার চালু করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    } finally {
      setEnablingPush(false);
    }
  };

  // Real-time 15-minute repeat reminder engine while page is open
  useEffect(() => {
    if (schedules.length === 0) {
      setActiveMissedReminders([]);
      return;
    }

    const evaluateDueReminders = () => {
      const bdNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
      const nowMinutes = bdNow.getUTCHours() * 60 + bdNow.getUTCMinutes();
      const dueList: {
        scheduleId: string;
        medicineName: string;
        dosage: string;
        time: string;
        elapsed: number;
      }[] = [];

      for (const s of schedules) {
        if (!s.isActive) continue;
        for (const t of s.scheduledTimes) {
          const match = t.trim().match(/^(\d{1,2}):(\d{2})$/);
          if (!match) continue;
          const schedMin = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
          const elapsed = nowMinutes - schedMin;

          const alreadyHandled = s.logs.some(
            (l) => l.date === todayStr && l.scheduledTime === t && (l.status === 'TAKEN' || l.status === 'SKIPPED')
          );
          if (alreadyHandled) continue;

          if (elapsed >= 0 && elapsed <= 60) {
            dueList.push({
              scheduleId: s.id,
              medicineName: s.medicineName,
              dosage: s.dosage,
              time: t,
              elapsed,
            });

            const attempt = elapsed < 15 ? 1 : elapsed < 30 ? 2 : elapsed < 45 ? 3 : 4;
            const alertKey = `cd_med_alert_${s.id}_${todayStr}_${t}_${attempt}`;
            if (typeof window !== 'undefined' && !localStorage.getItem(alertKey)) {
              try {
                localStorage.setItem(alertKey, '1');
              } catch {}
              playChimeSound();

              if ('Notification' in window && Notification.permission === 'granted') {
                const title =
                  attempt > 1
                    ? `মিসড ডোজ রিমাইন্ডার: ${s.medicineName}`
                    : `ঔষধ সেবনের সময় হয়েছে: ${s.medicineName}`;
                const body =
                  attempt > 1
                    ? `আপনি কি ${t}-এর ${s.medicineName} (${s.dosage || 'নির্ধারিত ডোজ'}) খেয়েছেন?`
                    : `এখন ${t} — ${s.medicineName} (${s.dosage || 'নির্ধারিত ডোজ'}) সেবন করুন।`;
                try {
                  new Notification(title, { body, icon: '/logo.png', tag: alertKey });
                } catch {}
              }
            }
          }
        }
      }

      setActiveMissedReminders(dueList);
    };

    evaluateDueReminders();
    const timer = setInterval(evaluateDueReminders, 30000);
    return () => clearInterval(timer);
  }, [schedules, todayStr]);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/patient/schedules', { cache: 'no-store' });
      if (res.status === 401) {
        router.replace('/login?next=/patient/med-schedule');
        return;
      }
      const data = await res.json();
      if (data.success && data.schedules) {
        setSchedules(data.schedules);
      }
    } catch (err) {
      console.error('Failed to load schedules:', err);
    } finally {
      setLoading(false);
    }
  };

  // Play satisfying soft chime sound on check
  const playChimeSound = () => {
    if (typeof window === 'undefined') return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      // AudioContext ignored if blocked
    }
  };

  const handleToggleDose = async (scheduleId: string, scheduledTime: string, currentTaken: boolean) => {
    if (!currentTaken) {
      playChimeSound();
    }

    try {
      // Optimistic update
      setSchedules((prev) =>
        prev.map((s) => {
          if (s.id === scheduleId) {
            let updatedLogs = [...s.logs];
            if (currentTaken) {
              updatedLogs = updatedLogs.filter(
                (l) => !(l.date === todayStr && l.scheduledTime === scheduledTime)
              );
              updatedLogs.unshift({
                id: `log-skip-${Date.now()}`,
                date: todayStr,
                scheduledTime,
                status: 'SKIPPED',
                takenAt: new Date().toISOString(),
              });
            } else {
              updatedLogs.unshift({
                id: `log-${Date.now()}`,
                date: todayStr,
                scheduledTime,
                status: 'TAKEN',
                takenAt: new Date().toISOString(),
              });
            }
            return { ...s, logs: updatedLogs };
          }
          return s;
        })
      );

      await fetch('/api/patient/schedules/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scheduleId,
          scheduledTime,
          status: currentTaken ? 'SKIPPED' : 'TAKEN',
          date: todayStr,
        }),
      });
    } catch (err) {
      console.error('Failed to toggle dose:', err);
      fetchSchedules();
    }
  };

  const isDoseTaken = (schedule: MedicineScheduleItem, time: string) => {
    return schedule.logs.some(
      (l) => l.date === todayStr && l.scheduledTime === time && l.status === 'TAKEN'
    );
  };

  // Split into 3 simple time slots (deduplicated: at most 1 entry per medicine per slot)
  const getSlot = (time: string): 'MORNING' | 'AFTERNOON' | 'NIGHT' => {
    const hour = parseInt(time.split(':')[0], 10);
    if (hour >= 5 && hour < 12) return 'MORNING';
    if (hour >= 12 && hour < 18) return 'AFTERNOON';
    return 'NIGHT';
  };

  const buildSlotItems = (slot: 'MORNING' | 'AFTERNOON' | 'NIGHT') => {
    const seen = new Set<string>();
    const items: { schedule: MedicineScheduleItem; time: string }[] = [];
    for (const s of schedules) {
      if (!s.isActive) continue;
      const key = s.medicineName.trim().toLowerCase();
      if (seen.has(key)) continue;
      const matchedTime = s.scheduledTimes.find((t) => getSlot(t) === slot);
      if (matchedTime) {
        seen.add(key);
        items.push({ schedule: s, time: matchedTime });
      }
    }
    return items;
  };

  const morningItems = buildSlotItems('MORNING');
  const noonItems = buildSlotItems('AFTERNOON');
  const nightItems = buildSlotItems('NIGHT');

  // Metrics (based on deduplicated daily doses)
  const allTodayItems = [...morningItems, ...noonItems, ...nightItems];
  const totalDosesToday = allTodayItems.length;
  const completedDosesToday = allTodayItems.filter(({ schedule, time }) => isDoseTaken(schedule, time)).length;
  const progressPercent = totalDosesToday > 0 ? Math.round((completedDosesToday / totalDosesToday) * 100) : 0;

  // Quick Add Medicine Handler
  const handleQuickAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim()) return;

    const times: string[] = [];
    if (quickSlotMorning) times.push('08:30');
    if (quickSlotNoon) times.push('14:00');
    if (quickSlotNight) times.push('20:30');

    if (times.length === 0) {
      alert('কমপক্ষে একটি সময় (সকাল/দুপুর/রাত) সিলেক্ট করুন।');
      return;
    }

    try {
      setSavingQuickMed(true);
      const res = await fetch('/api/patient/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineName: quickName,
          dosage: `${quickSlotMorning ? '১' : '০'}+${quickSlotNoon ? '১' : '০'}+${quickSlotNight ? '১' : '০'}`,
          timing: quickTiming,
          scheduledTimes: times,
          durationDays: Math.max(1, quickDurationDays || 7),
          startDate: todayStr,
        }),
      });

      const data = await res.json();
      if (data.success) {
        closeAddModal();
        setQuickName('');
        setQuickDurationDays(7);
        fetchSchedules();
      }
    } catch (err) {
      console.error('Quick add failed:', err);
    } finally {
      setSavingQuickMed(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#F4F7FB] py-5 sm:py-8 px-4 sm:px-6 min-h-[70vh]">
        <div className="max-w-2xl mx-auto space-y-6 animate-pulse">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-3.5 w-28 bg-slate-200 rounded-full" />
                <div className="h-6 w-48 bg-slate-200 rounded-lg" />
              </div>
              <div className="h-8 w-28 bg-slate-100 rounded-full" />
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full" />
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="h-11 bg-slate-100 rounded-2xl" />
              <div className="h-11 bg-slate-200 rounded-2xl" />
            </div>
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-100" />
                <div className="h-5 w-36 bg-slate-200 rounded-lg" />
              </div>
              <div className="h-14 w-full bg-slate-100 rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F4F7FB] py-5 sm:py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        
        {/* ========================================================================= */}
        {/* 🌟 1. SUPER SIMPLE HERO HEADER */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
          
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold text-sky-600 tracking-wide">{todayFormattedBn}</p>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight pt-0.5">
                আজকের ঔষধের রুটিন
              </h1>
            </div>

            <span className="text-xs font-black px-3 py-1.5 rounded-full bg-sky-50 text-sky-700 border border-sky-100 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{completedDosesToday} / {totalDosesToday} টি সম্পন্ন</span>
            </span>
          </div>

          {/* Simple Clean Progress Bar */}
          <div className="space-y-1.5">
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
              <div 
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {progressPercent === 100 && totalDosesToday > 0 && (
              <p className="text-xs font-black text-emerald-700 text-center pt-1">
                🎉 দারুণ! আজকের সমস্ত ঔষধ সময়মতো খাওয়া হয়েছে।
              </p>
            )}
          </div>

          {/* Quick Action 2-Button Row */}
          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100">
            <button
              onClick={openAddModal}
              className="w-full bg-sky-50 hover:bg-sky-100/90 text-sky-900 font-black text-xs py-3.5 px-3 rounded-2xl flex items-center justify-center gap-2 border border-sky-200/80 transition-all duration-300 ease-out hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] cursor-pointer shadow-2xs group"
            >
              <Plus className="w-4 h-4 text-sky-600 transition-transform duration-300 group-hover:rotate-90" />
              <span>ঔষধ যোগ করুন</span>
            </button>

            <Link
              href="/patient/scanner"
              className="w-full bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-black text-xs py-3.5 px-3 rounded-2xl flex items-center justify-center gap-2 transition-all duration-300 ease-out hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] cursor-pointer shadow-xs group"
            >
              <Camera className="w-4 h-4 text-white transition-transform duration-300 group-hover:scale-110" />
              <span>প্রেসক্রিপশন স্ক্যান</span>
            </Link>
          </div>

        </div>

        {/* Missed / Due Dose Repeat Alert Banner (every 15 min until Taken or Skipped) */}
        {activeMissedReminders.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-amber-900">
              <BellRing className="w-5 h-5 text-amber-600 animate-pulse shrink-0" />
              <div>
                <h3 className="text-sm font-black">ঔষধ সেবনের রিমাইন্ডার ({activeMissedReminders.length}টি)</h3>
                <p className="text-[11px] text-amber-700 font-medium">
                  নির্ধারিত সময়ে না খেলে প্রতি ১৫ মিনিট পরপর রিমাইন্ডার আসবে যতক্ষণ না Taken বা Skip করছেন।
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {activeMissedReminders.map((rem) => (
                <div
                  key={`${rem.scheduleId}-${rem.time}`}
                  className="bg-white rounded-2xl p-3 border border-amber-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                      {rem.medicineName} <span className="text-slate-400 font-semibold">({rem.dosage})</span>
                    </p>
                    <p className="text-[11px] text-amber-700 font-bold">
                      নির্ধারিত সময়: {rem.time} {rem.elapsed >= 15 ? `• ${rem.elapsed} মিনিট পার হয়েছে` : '• এখনই সময়'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleDose(rem.scheduleId, rem.time, false)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      খেয়েছি
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleDose(rem.scheduleId, rem.time, true)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                    >
                      বাদ দিন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Phone Notification / Web Push Activation Card */}
        <div className="space-y-2">
          {notifPermission !== 'granted' ? (
            <div className="bg-sky-50/90 border border-sky-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">ফোনে অটোমেটিক রিমাইন্ডার চালু করুন</p>
                  <p className="text-[11px] text-slate-600">
                    ঔষধ খেতে ভুলে গেলে প্রতি ১৫ মিনিট পরপর আপনার ফোনে নোটিফিকেশন যাবে।
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleEnableReminders}
                disabled={enablingPush}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shrink-0 cursor-pointer active:scale-95 transition-all disabled:opacity-60"
              >
                {enablingPush ? 'চালু হচ্ছে...' : 'রিমাইন্ডার চালু করুন'}
              </button>
            </div>
          ) : (
            <div className="px-4 py-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-800 flex items-center gap-2">
                <BellRing className="w-4 h-4 text-emerald-600" />
                <span>
                  ফোনে অটো রিমাইন্ডার সক্রিয় আছে {pushSubscribed ? '(Web Push যুক্ত)' : '(প্রতি ১৫ মিনিট রিপিট)'}
                </span>
              </span>
            </div>
          )}

          {reminderFeedback && (
            <div
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold border ${
                reminderFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : reminderFeedback.type === 'error'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {reminderFeedback.text}
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* 🌟 2. THREE INTUITIVE TIME CARDS (সকাল | দুপুর | রাত) */}
        {/* ========================================================================= */}
        <div className="space-y-4">
          
          {/* 🌅 SECTION A: MORNING (সকাল) */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Sun className="w-4 h-4" />
                </div>
                <h2 className="text-base font-black text-slate-900">সকাল (Morning)</h2>
              </div>
              <span className="text-xs font-bold text-slate-400">নাস্তার পর / আগে</span>
            </div>

            {morningItems.length === 0 ? (
              <p className="text-xs text-slate-400 font-medium py-1">সকালে কোনো ঔষধ নেই।</p>
            ) : (
              <div className="space-y-2.5">
                {morningItems.map(({ schedule, time }, idx) => {
                  const taken = isDoseTaken(schedule, time);
                  return (
                    <div 
                      key={`m-${schedule.id}-${time}-${idx}`}
                      className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        taken 
                          ? 'bg-emerald-50/70 border-emerald-300' 
                          : 'bg-[#F8FAFD] border-slate-200/90'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${taken ? 'bg-emerald-500' : 'bg-sky-500'}`} />
                          <h3 className={`text-sm sm:text-base font-black truncate ${taken ? 'text-emerald-950 line-through opacity-80' : 'text-slate-900'}`}>
                            {schedule.medicineName}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 flex-wrap">
                          <span className="text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 text-[11px]">
                            ⏰ {time}
                          </span>
                          <span className="text-sky-700 font-extrabold text-[11px] flex items-center gap-1">
                            <UtensilsCrossed className="w-3 h-3" />
                            {schedule.timing === 'AFTER_MEAL' ? 'খাওয়ার পরে' : 'খাওয়ার আগে (খালি পেটে)'}
                          </span>
                        </div>
                      </div>

                      {/* 1-Tap Toggle Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleDose(schedule.id, time, taken)}
                        className={`text-xs font-black px-4 py-2.5 rounded-2xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-90 shrink-0 shadow-xs ${
                          taken 
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {taken ? (
                          <>
                            <Check className="w-4 h-4 text-white stroke-[3]" />
                            <span>খেয়েছি</span>
                          </>
                        ) : (
                          <>
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-400" />
                            <span>খাইনি</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ☀️ SECTION B: NOON (দুপুর) */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <Sunset className="w-4 h-4" />
                </div>
                <h2 className="text-base font-black text-slate-900">দুপুর (Noon)</h2>
              </div>
              <span className="text-xs font-bold text-slate-400">দুপুরের খাবারের পর / আগে</span>
            </div>

            {noonItems.length === 0 ? (
              <p className="text-xs text-slate-400 font-medium py-1">দুপুরে কোনো ঔষধ নেই।</p>
            ) : (
              <div className="space-y-2.5">
                {noonItems.map(({ schedule, time }, idx) => {
                  const taken = isDoseTaken(schedule, time);
                  return (
                    <div 
                      key={`n-${schedule.id}-${time}-${idx}`}
                      className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        taken 
                          ? 'bg-emerald-50/70 border-emerald-300' 
                          : 'bg-[#F8FAFD] border-slate-200/90'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${taken ? 'bg-emerald-500' : 'bg-sky-500'}`} />
                          <h3 className={`text-sm sm:text-base font-black truncate ${taken ? 'text-emerald-950 line-through opacity-80' : 'text-slate-900'}`}>
                            {schedule.medicineName}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 flex-wrap">
                          <span className="text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 text-[11px]">
                            ⏰ {time}
                          </span>
                          <span className="text-sky-700 font-extrabold text-[11px] flex items-center gap-1">
                            <UtensilsCrossed className="w-3 h-3" />
                            {schedule.timing === 'AFTER_MEAL' ? 'খাওয়ার পরে' : 'খাওয়ার আগে (খালি পেটে)'}
                          </span>
                        </div>
                      </div>

                      {/* 1-Tap Toggle Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleDose(schedule.id, time, taken)}
                        className={`text-xs font-black px-4 py-2.5 rounded-2xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-90 shrink-0 shadow-xs ${
                          taken 
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {taken ? (
                          <>
                            <Check className="w-4 h-4 text-white stroke-[3]" />
                            <span>খেয়েছি</span>
                          </>
                        ) : (
                          <>
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-400" />
                            <span>খাইনি</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 🌙 SECTION C: NIGHT (রাত) */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Moon className="w-4 h-4" />
                </div>
                <h2 className="text-base font-black text-slate-900">রাত (Night)</h2>
              </div>
              <span className="text-xs font-bold text-slate-400">রাতের খাবার / ঘুমানোর আগে</span>
            </div>

            {nightItems.length === 0 ? (
              <p className="text-xs text-slate-400 font-medium py-1">রাতে কোনো ঔষধ নেই।</p>
            ) : (
              <div className="space-y-2.5">
                {nightItems.map(({ schedule, time }, idx) => {
                  const taken = isDoseTaken(schedule, time);
                  return (
                    <div 
                      key={`nt-${schedule.id}-${time}-${idx}`}
                      className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        taken 
                          ? 'bg-emerald-50/70 border-emerald-300' 
                          : 'bg-[#F8FAFD] border-slate-200/90'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${taken ? 'bg-emerald-500' : 'bg-sky-500'}`} />
                          <h3 className={`text-sm sm:text-base font-black truncate ${taken ? 'text-emerald-950 line-through opacity-80' : 'text-slate-900'}`}>
                            {schedule.medicineName}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 flex-wrap">
                          <span className="text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 text-[11px]">
                            ⏰ {time}
                          </span>
                          <span className="text-sky-700 font-extrabold text-[11px] flex items-center gap-1">
                            <UtensilsCrossed className="w-3 h-3" />
                            {schedule.timing === 'AFTER_MEAL' ? 'খাওয়ার পরে' : 'খাওয়ার আগে (খালি পেটে)'}
                          </span>
                        </div>
                      </div>

                      {/* 1-Tap Toggle Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleDose(schedule.id, time, taken)}
                        className={`text-xs font-black px-4 py-2.5 rounded-2xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-90 shrink-0 shadow-xs ${
                          taken 
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                            : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {taken ? (
                          <>
                            <Check className="w-4 h-4 text-white stroke-[3]" />
                            <span>খেয়েছি</span>
                          </>
                        ) : (
                          <>
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-400" />
                            <span>খাইনি</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 🌟 QUICK ADD MEDICINE MODAL (ULTRA PROFESSIONAL & USER-FRIENDLY) */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div 
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 ${
            isClosingAddModal ? 'animate-modal-backdrop-exit' : 'animate-modal-backdrop'
          }`}
          onClick={closeAddModal}
        >
          <div 
            className={`relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col ${
              isClosingAddModal ? 'animate-modal-spring-exit' : 'animate-modal-spring'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 sm:p-6 bg-gradient-to-r from-sky-50/60 via-white to-sky-50/40 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                    নতুন ঔষধ যোগ করুন
                  </h3>
                  <p className="text-xs text-slate-400 font-medium pt-0.5">
                    রুটিন ও রিমাইন্ডার সেট করার জন্য
                  </p>
                </div>
              </div>

              <button 
                type="button"
                onClick={closeAddModal}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleQuickAddMedicine} className="p-5 sm:p-6 space-y-4">
              
              {/* Medicine Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 block">
                  ঔষধের নাম: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="যেমন: Napa 500mg, Seclo 20mg, Fexo"
                  className="w-full bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 focus:border-sky-500 focus:ring-3 focus:ring-sky-500/10 rounded-2xl px-4 py-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal transition-all"
                />
              </div>

              {/* Time Slots (Ultra-Simple 3 Pills) */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700 block">
                  কখন খাবেন?
                </label>
                
                <div className="grid grid-cols-3 gap-2">
                  {/* Morning */}
                  <button
                    type="button"
                    onClick={() => setQuickSlotMorning(!quickSlotMorning)}
                    className={`py-3 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer select-none active:scale-95 text-center ${
                      quickSlotMorning 
                        ? 'bg-sky-600 text-white shadow-xs' 
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    সকাল
                  </button>

                  {/* Noon */}
                  <button
                    type="button"
                    onClick={() => setQuickSlotNoon(!quickSlotNoon)}
                    className={`py-3 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer select-none active:scale-95 text-center ${
                      quickSlotNoon 
                        ? 'bg-sky-600 text-white shadow-xs' 
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    দুপুর
                  </button>

                  {/* Night */}
                  <button
                    type="button"
                    onClick={() => setQuickSlotNight(!quickSlotNight)}
                    className={`py-3 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer select-none active:scale-95 text-center ${
                      quickSlotNight 
                        ? 'bg-sky-600 text-white shadow-xs' 
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    রাত
                  </button>
                </div>
              </div>

              {/* Meal Timing (Ultra-Simple 2 Pills) */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700 block">
                  খাওয়ার নিয়ম:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickTiming('AFTER_MEAL')}
                    className={`py-3 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer select-none active:scale-95 text-center ${
                      quickTiming === 'AFTER_MEAL'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    খাবারের পর
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuickTiming('BEFORE_MEAL')}
                    className={`py-3 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer select-none active:scale-95 text-center ${
                      quickTiming === 'BEFORE_MEAL'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    খাবারের আগে
                  </button>
                </div>
              </div>

              {/* Duration Days (৭, ১০, ১৫, ৩০ দিন বা কাস্টম) */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700 block">
                  কত দিন খাবেন? (মেয়াদ শেষে অটো বন্ধ হবে)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: '৭ দিন', days: 7 },
                    { label: '১০ দিন', days: 10 },
                    { label: '১৫ দিন', days: 15 },
                    { label: '১ মাস', days: 30 },
                  ].map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setQuickDurationDays(opt.days)}
                      className={`py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer select-none active:scale-95 text-center ${
                        quickDurationDays === opt.days
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 shrink-0">অন্য কোনো দিন:</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={quickDurationDays}
                    onChange={(e) => setQuickDurationDays(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-20 bg-slate-50 border border-slate-200 focus:border-sky-500 rounded-xl px-2.5 py-1.5 text-xs font-black text-slate-900 text-center"
                  />
                  <span className="text-[11px] font-bold text-slate-500">দিন</span>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingQuickMed}
                  className="w-full bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-black text-sm py-3.5 rounded-2xl transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-95 disabled:opacity-75 flex items-center justify-center gap-2"
                >
                  {savingQuickMed ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>যুক্ত হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>রুটিনে যুক্ত করুন</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
