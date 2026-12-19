'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  CheckCheck, 
  Trash2, 
  ChevronRight, 
  ArrowLeft,
  X,
  Clock
} from 'lucide-react';

export interface AppNotification {
  id: string;
  title: string;
  summary: string;
  details?: string[];
  imageUrl?: string;
  type: 'health' | 'blood' | 'doctor' | 'hospital' | 'system';
  time: string;
  link?: string;
  actionText?: string;
  isRead: boolean;
}

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'ফ্রি ডায়াবেটিস ও ব্লাড প্রেসার স্ক্রিনিং ক্যাম্প',
    summary: 'চুয়াডাঙ্গা মেডিকেল সেন্টারে আগামী শুক্রবার দিনব্যাপী অভিজ্ঞ চিকিৎসকদের তত্ত্বাবধানে ফ্রি মেডিকেল ক্যাম্প অনুষ্ঠিত হবে।',
    imageUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80',
    details: [
      'তারিখ: আগামী শুক্রবার, সকাল ৯:০০ টা থেকে বিকাল ৫:০০ টা',
      'স্থান: চুয়াডাঙ্গা মেডিকেল সেন্টার, কোর্ট রোড',
      'সেবাসমূহ: ফ্রি ডায়াবেটিস (RBS) টেস্ট, ব্লাড প্রেসার ও হার্ট রেট নিরীক্ষণ এবং অভিজ্ঞ মেডিসিন কনসালট্যান্টের ফ্রি ব্যবস্থাপত্র',
      'আগে আসলে আগে পাবেন ভিত্তিতে প্রথম ১০০ জন রোগীকে ফ্রি সেবা প্রদান করা হবে।'
    ],
    actionText: 'হাসপাতালের তথ্য দেখুন',
    link: '/hospitals/chuadanga-medical-center',
    type: 'hospital',
    time: '04:46pm 19/10/2026',
    isRead: false,
  },
  {
    id: 'notif-2',
    title: 'লাইভ ওপিডি সিরিয়াল আপডেট',
    summary: 'ডা. মাহবুবুর রহমান চৌধুরীর চেম্বারে বর্তমানে ৮ নম্বর সিরিয়াল চলছে। আপনার সিরিয়াল নম্বর ১২।',
    details: [
      'চেম্বার: এভারকেয়ার হসপিটাল চুয়াডাঙ্গা, স্যুট ৪০২',
      'বর্তমান চলমান সিরিয়াল: ৮',
      'আপনার সিরিয়াল নম্বর: ১২',
      'আনুমানিক অবশিষ্ট সময়: প্রায় ১৫ থেকে ২০ মিনিট',
      'অনুগ্রহ করে নির্ধারিত সময়ের পূর্বে চেম্বার ওয়েটিং লাউঞ্জে উপস্থিত থাকুন।'
    ],
    actionText: 'লাইভ সিরিয়াল ট্র্যাকার দেখুন',
    link: '/serial-tracker',
    type: 'doctor',
    time: '03:20pm 19/10/2026',
    isRead: false,
  },
  {
    id: 'notif-3',
    title: 'দৈনিক মেডিসিন রিমাইন্ডার',
    summary: 'আপনার দুপুর ২:০০ টার নির্ধারিত প্রেসক্রিপশন মেডিসিন গ্রহণের সময় হয়েছে।',
    details: [
      'ঔষধের নাম: Tab. Omeprazole 20mg (খাবার ৩০ মিনিট আগে)',
      'ঔষধের নাম: Tab. Metformin 500mg (খাবার সাথে)',
      'পর্যাপ্ত পানি পান করুন এবং চিকিৎসকের পরামর্শ অনুযায়ী নিয়মিত নিয়ম মেনে চলুন।'
    ],
    actionText: 'মেডিসিন রুটিন দেখুন',
    link: '/patient/med-schedule',
    type: 'health',
    time: '01:45pm 19/10/2026',
    isRead: false,
  },
  {
    id: 'notif-4',
    title: 'জরুরি রক্তের আবেদন: O+ রক্তদাতা প্রয়োজন',
    summary: 'চুয়াডাঙ্গা সদর হাসপাতালে চিকিৎসাধীন একজন প্রসূতি মায়ের জন্য জরুরি ভিত্তিতে ২ ব্যাগ O+ রক্তের প্রয়োজন।',
    imageUrl: 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?w=800&auto=format&fit=crop&q=80',
    details: [
      'রক্তের গ্রুপ: O পজিটিভ (O+)',
      'রোগীর অবস্থান: চুয়াডাঙ্গা সদর হাসপাতাল, গাইনি বিভাগ',
      'প্রয়োজনের সময়: আজ সন্ধ্যা ৬:০০ টার মধ্যে',
      'যোগাযোগ: চুয়াডাঙ্গা রেড ক্রিসেন্ট হেল্পলাইন অথবা সরাসরি রক্তদাতা ডিরেক্টরি থেকে ডোনারদের কল দিন।'
    ],
    actionText: 'রক্তদাতাদের তালিকা দেখুন',
    link: '/blood',
    type: 'blood',
    time: '11:15am 19/10/2026',
    isRead: true,
  },
  {
    id: 'notif-5',
    title: 'নতুন বিশেষজ্ঞ ডাক্তার চেম্বার শিডিউল',
    summary: 'চুয়াডাঙ্গা স্পেশালাইজড হাসপাতালে বক্ষব্যাধি ও মেডিসিন বিশেষজ্ঞ ডা. তাহমিদ হাসানের নতুন ওপিডি শিডিউল আপডেট করা হয়েছে।',
    details: [
      'ডাক্তার: ডা. তাহমিদ হাসান (এমবিবিএস, এফসিপিএস)',
      'হাসপাতাল: চুয়াডাঙ্গা স্পেশালাইজড হাসপাতাল',
      'চেম্বার দিন: শনি, সোম ও বুধবার বিকাল ৫:০০ টা থেকে রাত ৯:০০ টা',
      'অনলাইন সিরিয়াল নেওয়ার সুবিধা চালু রয়েছে।'
    ],
    actionText: 'ডাক্তারের প্রোফাইল ও সিরিয়াল দেখুন',
    link: '/doctors',
    type: 'doctor',
    time: '10:00am 18/10/2026',
    isRead: true,
  },
];

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState<AppNotification | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [isClosingSheet, setIsClosingSheet] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/notifications?portal=patient', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.notifications)) {
        setIsAuthenticated(Boolean(data.authenticated));

        // If unauthenticated guest, apply localStorage read/deleted state
        if (!data.authenticated && typeof window !== 'undefined') {
          let readIds: string[] = [];
          let deletedIds: string[] = [];
          try {
            readIds = JSON.parse(localStorage.getItem('cd_guest_notif_read') || '[]');
            deletedIds = JSON.parse(localStorage.getItem('cd_guest_notif_deleted') || '[]');
          } catch {}
          const filtered = data.notifications
            .filter((n: AppNotification) => !deletedIds.includes(n.id))
            .map((n: AppNotification) => ({
              ...n,
              isRead: n.isRead || readIds.includes(n.id),
            }));
          setNotifications(filtered);
        } else {
          setNotifications(data.notifications);
        }
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    loadNotifications();
  }, []);

  const markAllAsRead = async () => {
    const updated = notifications.map((n) => ({ ...n, isRead: true }));
    setNotifications(updated);

    if (isAuthenticated) {
      fetch('/api/notifications?portal=patient', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'markAllRead' }),
      }).catch(() => {});
    } else if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('cd_guest_notif_read', JSON.stringify(updated.map((n) => n.id)));
      } catch {}
    }
  };

  const markSingleAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));

    if (isAuthenticated) {
      fetch('/api/notifications?portal=patient', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      }).catch(() => {});
    } else if (typeof window !== 'undefined') {
      try {
        const readIds: string[] = JSON.parse(localStorage.getItem('cd_guest_notif_read') || '[]');
        if (!readIds.includes(id)) {
          localStorage.setItem('cd_guest_notif_read', JSON.stringify([...readIds, id]));
        }
      } catch {}
    }
  };

  const deleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (selectedNotif?.id === id) {
      closeSheet();
    }

    if (isAuthenticated) {
      fetch(`/api/notifications?portal=patient&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => {});
    } else if (typeof window !== 'undefined') {
      try {
        const deletedIds: string[] = JSON.parse(localStorage.getItem('cd_guest_notif_deleted') || '[]');
        if (!deletedIds.includes(id)) {
          localStorage.setItem('cd_guest_notif_deleted', JSON.stringify([...deletedIds, id]));
        }
      } catch {}
    }
  };

  const clearAllNotifications = () => {
    const allIds = notifications.map((n) => n.id);
    setNotifications([]);
    closeSheet();

    if (isAuthenticated) {
      fetch('/api/notifications?portal=patient&clearAll=true', {
        method: 'DELETE',
      }).catch(() => {});
    } else if (typeof window !== 'undefined') {
      try {
        const deletedIds: string[] = JSON.parse(localStorage.getItem('cd_guest_notif_deleted') || '[]');
        localStorage.setItem(
          'cd_guest_notif_deleted',
          JSON.stringify(Array.from(new Set([...deletedIds, ...allIds])))
        );
      } catch {}
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('cd-hide-bottom-nav', { detail: false }));
      }
    };
  }, []);

  const openSheet = (notif: AppNotification) => {
    markSingleAsRead(notif.id);
    setSelectedNotif(notif);
    setIsClosingSheet(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cd-hide-bottom-nav', { detail: true }));
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSheetVisible(true);
      });
    });
  };

  const closeSheet = () => {
    if (isClosingSheet) return;
    setIsClosingSheet(true);
    setSheetVisible(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cd-hide-bottom-nav', { detail: false }));
    }
    setTimeout(() => {
      setSelectedNotif(null);
      setIsClosingSheet(false);
    }, 480);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (!isMounted) return null;

  return (
    <div className="bg-white font-bengali pb-6 select-none">

      {/* Main Container (Borderless, Seamless bKash Feed) */}
      <div className="max-w-2xl mx-auto px-4 sm:px-5 pt-2 space-y-4">
        {notifications.length === 0 ? (
          <div className="bg-white p-12 text-center flex flex-col items-center justify-center my-6">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              কোনো নোটিফিকেশন নেই
            </h3>
            <p className="text-xs text-slate-400 max-w-xs pt-1 leading-relaxed">
              নতুন কোনো আপডেট বা চেম্বারের নোটিশ আসলে এখানে দেখতে পাবেন।
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 transition-colors shadow-xs"
            >
              হোমপেজে ফিরে যান
            </Link>
          </div>
        ) : (
          notifications.map((notif) => (
            /* bKash Feed Item: Borderless, Shadowless, Fully Blended with White Background */
            <div
              key={notif.id}
              onClick={() => openSheet(notif)}
              className="group bg-white border-b border-slate-100 pb-4 pt-1 transition-colors cursor-pointer"
            >
              {/* Rounded Banner Image */}
              {notif.imageUrl && (
                <div className="w-full aspect-[2.3/1] sm:aspect-[2.6/1] rounded-xl overflow-hidden bg-slate-100 mb-2.5">
                  <img
                    src={notif.imageUrl}
                    alt={notif.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                    loading="lazy"
                  />
                </div>
              )}

              {/* Item Content */}
              <div>
                <h2
                  className={`text-[15px] sm:text-[16px] leading-snug line-clamp-2 ${
                    notif.isRead
                      ? 'text-slate-800 font-bold'
                      : 'text-slate-900 font-black'
                  }`}
                >
                  {notif.title}
                </h2>

                <p className="text-[12.5px] sm:text-[13px] text-slate-600 leading-relaxed pt-1 line-clamp-2">
                  {notif.summary}
                </p>

                {/* Bottom Row: Timestamp & Arrow Button */}
                <div className="flex items-center justify-between pt-2.5 mt-1">
                  <span className="text-[11.5px] text-slate-400 font-medium tracking-tight">
                    {notif.time}
                  </span>

                  {/* Circular Chevron Button (bKash Expand Indicator) */}
                  <div className="w-6 h-6 rounded-full bg-slate-100 group-hover:bg-slate-200 text-slate-500 group-hover:text-slate-700 flex items-center justify-center transition-colors shrink-0">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ========================================================================= */}
      {/* 📱 EXPANDABLE BOTTOM SHEET (Matching bKash Image 2 Architecture)           */}
      {/* ========================================================================= */}
      {selectedNotif && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-end justify-center font-bengali">
          {/* Backdrop Overlay with Blur */}
          <div
            className={`fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-[480ms] ease-out ${
              sheetVisible && !isClosingSheet
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none'
            }`}
            onClick={closeSheet}
          />

          {/* Bottom Sheet Modal Container */}
          <div
            className={`relative w-full max-w-lg bg-white rounded-t-2xl sm:rounded-t-3xl shadow-2xl z-10 overflow-hidden max-h-[88vh] flex flex-col transition-transform duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)] select-none will-change-transform ${
              sheetVisible && !isClosingSheet
                ? 'translate-y-0'
                : 'translate-y-full'
            }`}
          >
            {/* Optional Banner Image at Top of Bottom Sheet */}
            {selectedNotif.imageUrl ? (
              <div className="relative w-full aspect-[2.1/1] sm:aspect-[2.3/1] bg-slate-100 overflow-hidden shrink-0">
                <img
                  src={selectedNotif.imageUrl}
                  alt={selectedNotif.title}
                  className="w-full h-full object-cover"
                />
                {/* Grab Handle */}
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-10 h-1 bg-white/70 rounded-full shadow-xs" />
                {/* Close Button on Top Right (bKash Style Dark Glass) */}
                <button
                  type="button"
                  onClick={closeSheet}
                  className="w-7 h-7 rounded-full bg-slate-950/60 hover:bg-slate-950/80 text-white flex items-center justify-center backdrop-blur-md transition-all absolute top-3 right-3 cursor-pointer active:scale-95 shadow-sm"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* Header for Text-Only Notification (No Banner) */
              <div className="relative p-4 pb-2 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto absolute top-2.5 left-1/2 -translate-x-1/2" />
                <div className="pt-2 text-xs font-bold text-slate-500">
                  বিস্তারিত তথ্য
                </div>
                <button
                  type="button"
                  onClick={closeSheet}
                  className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  aria-label="Close"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Scrollable Detailed Content Area */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-3.5">
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                {selectedNotif.title}
              </h2>

              <p className="text-[13px] sm:text-[13.5px] text-slate-700 leading-relaxed font-medium">
                {selectedNotif.summary}
              </p>

              {/* Detailed Bullet Points / Instructions */}
              {selectedNotif.details && selectedNotif.details.length > 0 && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 mt-2">
                  {selectedNotif.details.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-[12.5px] text-slate-700 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0 mt-1.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Call to Action Button / Link */}
              {selectedNotif.link && (
                <div className="pt-2">
                  <Link
                    href={selectedNotif.link}
                    onClick={closeSheet}
                    className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-bold text-xs text-center flex items-center justify-center gap-1.5 transition-all shadow-md shadow-sky-600/20 active:scale-98"
                  >
                    <span>{selectedNotif.actionText || 'বিস্তারিত দেখুন'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {/* Timestamp at Bottom */}
              <div className="pt-1 text-[11.5px] text-slate-400 font-medium flex items-center justify-between border-t border-slate-100">
                <span>{selectedNotif.time}</span>
                <span className="text-slate-400">CD Doctors</span>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
