'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Bell, 
  X, 
  CheckCheck, 
  Trash2, 
  Clock, 
  ChevronRight
} from 'lucide-react';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'health' | 'blood' | 'doctor' | 'hospital' | 'system';
  time: string;
  link?: string;
  isRead: boolean;
}

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'জরুরি রক্তের আবেদন',
    message: 'চুয়াডাঙ্গা সদর হাসপাতালে রোগীর জন্য জরুরি ভিত্তিতে O+ গ্রুপের রক্তের প্রয়োজন।',
    type: 'blood',
    time: '১০ মিনিট আগে',
    link: '/blood',
    isRead: false,
  },
  {
    id: 'notif-2',
    title: 'দৈনিক স্বাস্থ্য রিমাইন্ডার',
    message: 'প্রতিদিন পর্যাপ্ত পানি পান করুন এবং আপনার নির্ধারিত মেডিসিন রুটিন মেনে চলুন।',
    type: 'health',
    time: '১ ঘণ্টা আগে',
    link: '/patient/med-schedule',
    isRead: false,
  },
  {
    id: 'notif-3',
    title: 'নতুন বিশেষজ্ঞ ডাক্তার শিডিউল',
    message: 'আপনার জেলায় হৃদরোগ ও মেডিসিন বিশেষজ্ঞ ডাক্তারের নতুন চেম্বার শিডিউল আপডেট করা হয়েছে।',
    type: 'doctor',
    time: '৩ ঘণ্টা আগে',
    link: '/doctors',
    isRead: true,
  },
  {
    id: 'notif-4',
    title: 'হাসপাতাল ও ডায়াগনস্টিক সেবা',
    message: '২৪ ঘণ্টা জরুরি সেবা ও আইসিইউ সুবিধাযুক্ত হাসপাতাল তালিকা সরাসরি দেখুন।',
    type: 'hospital',
    time: '১ দিন আগে',
    link: '/hospitals',
    isRead: true,
  },
];

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  userDistrict?: string | null;
}

export default function NotificationModal({
  isOpen,
  onClose,
  userDistrict,
}: NotificationModalProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetch('/api/notifications?portal=patient', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data.success || !Array.isArray(data.notifications)) return;
        setIsAuthenticated(Boolean(data.authenticated));
        if (!data.authenticated && typeof window !== 'undefined') {
          let readIds: string[] = [];
          let deletedIds: string[] = [];
          try {
            readIds = JSON.parse(localStorage.getItem('cd_guest_notif_read') || '[]');
            deletedIds = JSON.parse(localStorage.getItem('cd_guest_notif_deleted') || '[]');
          } catch {}
          setNotifications(
            data.notifications
              .filter((n: AppNotification) => !deletedIds.includes(n.id))
              .map((n: AppNotification) => ({
                ...n,
                isRead: n.isRead || readIds.includes(n.id),
              }))
          );
        } else {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setIsClosing(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setModalVisible(true);
        });
      });
    } else {
      setModalVisible(false);
    }
  }, [isOpen]);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setModalVisible(false);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 280);
  };

  const markAllAsRead = () => {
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

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-start justify-center pt-14 sm:pt-20 px-3.5 sm:px-4 font-bengali pointer-events-none">
      {/* Dark Subtle Backdrop */}
      <div
        className={`fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity duration-280 ease-out pointer-events-auto ${
          modalVisible && !isClosing ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={handleClose}
      />

      {/* Drop-down Modal from Top (Clean, Minimal, Professional) */}
      <div
        className={`relative w-full max-w-[420px] bg-white rounded-2xl sm:rounded-3xl shadow-xl z-10 flex flex-col max-h-[75vh] overflow-hidden border border-slate-200/80 transition-all duration-280 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto select-none ${
          modalVisible && !isClosing
            ? 'translate-y-0 opacity-100 scale-100'
            : '-translate-y-6 opacity-0 scale-98'
        }`}
      >
        {/* Minimal Clean Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-slate-700" />
            <h3 className="text-[15px] font-black text-slate-900 leading-none">
              নোটিফিকেশন
            </h3>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-100">
                {unreadCount} নতুন
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer active:scale-95"
            aria-label="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Action Bar (Minimal Text Buttons) */}
        {notifications.length > 0 && (
          <div className="px-4 py-2 bg-slate-50/60 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold shrink-0">
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="flex items-center gap-1 text-slate-500 hover:text-sky-700 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-sky-600" />
                <span>সব পড়া হয়েছে</span>
              </button>
            ) : (
              <span className="text-slate-400 flex items-center gap-1">
                <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>সব পড়া হয়েছে</span>
              </span>
            )}

            <button
              type="button"
              onClick={clearAllNotifications}
              className="text-slate-400 hover:text-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>মুছে ফেলুন</span>
            </button>
          </div>
        )}

        {/* Clean Notifications List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 divide-y-0">
          {notifications.length === 0 ? (
            <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-2">
                <Bell className="w-5 h-5 text-slate-400" />
              </div>
              <h4 className="text-xs font-bold text-slate-700">
                কোনো নতুন নোটিফিকেশন নেই
              </h4>
              <p className="text-[11px] text-slate-400 max-w-[200px] pt-0.5">
                জরুরি স্বাস্থ্য বা প্রয়োজনীয় আপডেট আসলে এখানে দেখতে পাবেন।
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => {
                  markSingleAsRead(notif.id);
                  if (notif.link) {
                    handleClose();
                  }
                }}
                className={`group relative p-3 rounded-xl border transition-all cursor-pointer ${
                  notif.isRead
                    ? 'bg-white border-slate-100 hover:bg-slate-50/70'
                    : 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {/* Subtle Unread Dot */}
                  <div className="pt-1 shrink-0">
                    <span
                      className={`block w-1.5 h-1.5 rounded-full ${
                        notif.isRead ? 'bg-transparent' : 'bg-sky-600'
                      }`}
                    />
                  </div>

                  {/* Body Content */}
                  <div className="flex-1 min-w-0 pr-4">
                    <h4
                      className={`text-[13px] leading-snug truncate ${
                        notif.isRead ? 'text-slate-800 font-semibold' : 'text-slate-900 font-bold'
                      }`}
                    >
                      {notif.title}
                    </h4>

                    <p className="text-[11.5px] text-slate-600 pt-0.5 leading-relaxed line-clamp-2">
                      {notif.message}
                    </p>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-1 text-[10.5px] text-slate-400">
                        <Clock className="w-3 h-3" />
                        <span>{notif.time}</span>
                      </div>

                      {notif.link && (
                        <Link
                          href={notif.link}
                          onClick={(e) => {
                            e.stopPropagation();
                            markSingleAsRead(notif.id);
                            handleClose();
                          }}
                          className="inline-flex items-center gap-0.5 text-[11px] font-bold text-sky-600 hover:text-sky-700"
                        >
                          <span>দেখুন</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Delete Button on Hover */}
                  <button
                    type="button"
                    onClick={(e) => deleteNotification(notif.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-slate-600 transition-opacity cursor-pointer absolute top-2 right-2"
                    title="মুছুন"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
