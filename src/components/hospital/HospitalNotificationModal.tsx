'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { 
  Bell, 
  X, 
  CheckCheck, 
  Trash2, 
  Clock, 
  ChevronRight,
  Stethoscope,
  Users,
  ShieldCheck,
  Building2,
  ExternalLink,
  Sparkles
} from 'lucide-react';

export interface HospitalNotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'request' | 'staff' | 'notice';
  time: string;
  link?: string;
  linkText?: string;
  isRead: boolean;
  priority?: boolean;
}

interface HospitalNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  hospital: any;
  pendingRequestsCount?: number;
}

export default function HospitalNotificationModal({
  isOpen,
  onClose,
  hospital,
  pendingRequestsCount = 0,
}: HospitalNotificationModalProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'requests' | 'notices'>('all');
  const [notifications, setNotifications] = useState<HospitalNotificationItem[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [mounted, setMounted] = useState(false);

  const hospitalId = hospital?.id || '';
  const storageKey = `cd_hospital_notifs_${hospitalId || 'default'}`;

  const getHref = (path: string) => {
    return hospitalId ? `${path}?hospitalId=${hospitalId}` : path;
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  // Build notifications list incorporating real-time pending chamber requests
  const generateInitialNotifications = (): HospitalNotificationItem[] => {
    const list: HospitalNotificationItem[] = [];

    // 1. Doctor Chamber Affiliation Requests (Live)
    if (pendingRequestsCount > 0) {
      list.push({
        id: 'h-notif-chamber-pending',
        title: 'চেম্বারের নতুন আবেদন',
        message: `${pendingRequestsCount} জন ডাক্তার আপনার হাসপাতালে চেম্বার অনুমোদনের আবেদন করেছেন। অনুগ্রহ করে ডাক্তার রোস্টার পর্যালোচনা করে অনুমোদন দিন।`,
        type: 'request',
        time: 'এখনই',
        link: getHref('/hospital/dashboard/doctors'),
        linkText: 'আবেদন অনুমোদন করুন →',
        isRead: false,
        priority: true,
      });
    }

    // 2. CD Doctors Platform Admin Official Notice
    list.push({
      id: 'h-notif-platform-verified',
      title: 'CD Doctors প্ল্যাটফর্ম নোটিশ',
      message: `${hospital?.name || 'আপনার হাসপাতাল'} প্রোফাইল সফলভাবে ভেরিফাইড রয়েছে এবং রোগী ডিরেক্টরিতে লাইভ প্রদর্শিত হচ্ছে।`,
      type: 'notice',
      time: 'আজ',
      link: getHref('/hospital/dashboard/settings'),
      linkText: 'প্রোফাইল সেটিংস দেখুন →',
      isRead: false,
    });

    // 3. OPD & Staff Service Status
    list.push({
      id: 'h-notif-opd-live',
      title: 'ওপিডি সেন্ট্রাল রিসেপশন ও টিভি ডিসপ্লে',
      message: 'হাসপাতাল কাউন্টার রিসেপশন ডেস্ক ও লাউঞ্জ ডিজিটাল টিভি কিউ সার্ভিস সম্পূর্ণ প্রস্তুত ও সক্রিয় রয়েছে।',
      type: 'staff',
      time: 'আজ',
      link: getHref('/hospital/reception'),
      linkText: 'ওপিডি সেন্ট্রাল কাউন্টারে যান →',
      isRead: true,
    });

    // 4. Official Notice from Admin Panel
    list.push({
      id: 'h-notif-admin-guidelines',
      title: 'অফিশিয়াল গাইডলাইন ও নিরাপত্তা',
      message: 'হাসপাতালের ডাক্তার শিডিউল ও প্যাথলজি টেস্টের নিয়মিত সঠিক তথ্য হালনাগাদ রাখুন। জরুরি প্রয়োজনে ২৪/৭ সাপোর্ট সেন্টারে যোগাযোগ করুন।',
      type: 'notice',
      time: 'গতকাল',
      link: hospital?.slug ? `/hospitals/${hospital.slug}` : undefined,
      linkText: 'পাবলিক প্রোফাইল ভিউ →',
      isRead: true,
    });

    return list;
  };

  // Load live notifications from DB + pending chamber requests
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    let active = true;

    const loadHospitalNotifications = async () => {
      const baseList: HospitalNotificationItem[] = [];
      if (pendingRequestsCount > 0) {
        baseList.push({
          id: 'h-notif-chamber-pending',
          title: 'চেম্বারের নতুন আবেদন',
          message: `${pendingRequestsCount} জন ডাক্তার আপনার হাসপাতালে চেম্বার অনুমোদনের আবেদন করেছেন। অনুগ্রহ করে ডাক্তার রোস্টার পর্যালোচনা করে অনুমোদন দিন।`,
          type: 'request',
          time: 'এখনই',
          link: getHref('/hospital/dashboard/doctors'),
          linkText: 'আবেদন অনুমোদন করুন →',
          isRead: false,
          priority: true,
        });
      }

      try {
        const res = await fetch(
          `/api/notifications?portal=hospital${hospitalId ? `&hospitalId=${encodeURIComponent(hospitalId)}` : ''}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (active && data.success && Array.isArray(data.notifications)) {
          const remoteItems: HospitalNotificationItem[] = data.notifications.map((n: any) => ({
            id: n.id,
            title: n.title,
            message: n.summary || n.message,
            type: n.type === 'doctor' ? 'request' : n.type === 'hospital' ? 'staff' : 'notice',
            time: n.time,
            link: n.link,
            linkText: n.actionText || 'বিস্তারিত দেখুন →',
            isRead: Boolean(n.isRead),
          }));
          setNotifications([...baseList, ...remoteItems]);
          return;
        }
      } catch {}

      if (active) {
        setNotifications([...baseList, ...generateInitialNotifications().filter((i) => i.id !== 'h-notif-chamber-pending')]);
      }
    };

    loadHospitalNotifications();
    return () => {
      active = false;
    };
  }, [isOpen, pendingRequestsCount, hospitalId]);

  // Handle open / close animations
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

  const saveNotifications = (updated: HospitalNotificationItem[]) => {
    setNotifications(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch (e) {
        // ignore
      }
    }
  };

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setModalVisible(false);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 280);
  };

  const portalQuery = `portal=hospital${hospitalId ? `&hospitalId=${encodeURIComponent(hospitalId)}` : ''}`;

  const markAllAsRead = () => {
    const updated = notifications.map((n) => ({ ...n, isRead: true }));
    saveNotifications(updated);
    fetch(`/api/notifications?${portalQuery}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'markAllRead' }),
    }).catch(() => {});
  };

  const markSingleAsRead = (id: string) => {
    const updated = notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    );
    saveNotifications(updated);
    if (id !== 'h-notif-chamber-pending') {
      fetch(`/api/notifications?${portalQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      }).catch(() => {});
    }
  };

  const deleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = notifications.filter((n) => n.id !== id);
    saveNotifications(updated);
    if (id !== 'h-notif-chamber-pending') {
      fetch(`/api/notifications?${portalQuery}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  };

  const clearAllNotifications = () => {
    saveNotifications([]);
    fetch(`/api/notifications?${portalQuery}&clearAll=true`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const requestsCount = notifications.filter(
    (n) => (n.type === 'request' || n.type === 'staff') && !n.isRead
  ).length;

  const noticesCount = notifications.filter(
    (n) => n.type === 'notice' && !n.isRead
  ).length;

  // Filter based on active tab
  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'requests') return n.type === 'request' || n.type === 'staff';
    if (activeTab === 'notices') return n.type === 'notice';
    return true;
  });

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-start justify-center pt-12 sm:pt-16 px-3 sm:px-4 font-bengali pointer-events-none">
      {/* Dark Subtle Backdrop Blur */}
      <div
        className={`fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity duration-280 ease-out pointer-events-auto ${
          modalVisible && !isClosing ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={handleClose}
      />

      {/* Drop-down Hospital Notification Panel */}
      <div
        className={`relative w-full max-w-[430px] bg-white rounded-3xl shadow-2xl z-10 flex flex-col max-h-[82vh] overflow-hidden border border-slate-200/90 transition-all duration-280 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-auto select-none ${
          modalVisible && !isClosing
            ? 'translate-y-0 opacity-100 scale-100'
            : '-translate-y-6 opacity-0 scale-98'
        }`}
      >
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-sky-50/70 via-white to-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-600 to-sky-700 text-white flex items-center justify-center shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 leading-none">
                  হাসপাতাল নোটিফিকেশন
                </h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-rose-500 text-white animate-pulse">
                    {unreadCount} নতুন
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-medium pt-1">
                চেম্বার রিকোয়েস্ট ও প্ল্যাটফর্ম অফিশিয়াল বার্তা
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Tabs (All / Requests / Official Notices) */}
        <div className="px-3 pt-2.5 pb-2 bg-white border-b border-slate-100 flex items-center gap-1.5 shrink-0 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`flex-1 py-1.5 px-2 rounded-xl font-bold transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'all'
                ? 'bg-sky-600 text-white shadow-xs font-black'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>সকল</span>
            {unreadCount > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'all' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700 font-black'
              }`}>
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`flex-1 py-1.5 px-2 rounded-xl font-bold transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-sky-600 text-white shadow-xs font-black'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>আবেদন</span>
            {requestsCount > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'requests' ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800 font-black'
              }`}>
                {requestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notices')}
            className={`flex-1 py-1.5 px-2 rounded-xl font-bold transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'notices'
                ? 'bg-sky-600 text-white shadow-xs font-black'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>অফিশিয়াল</span>
            {noticesCount > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'notices' ? 'bg-white/25 text-white' : 'bg-sky-100 text-sky-800 font-black'
              }`}>
                {noticesCount}
              </span>
            )}
          </button>
        </div>

        {/* Action Bar (Mark all read / Clear) */}
        {notifications.length > 0 && (
          <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-xs font-bold shrink-0">
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="flex items-center gap-1 text-sky-600 hover:text-sky-700 transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>সবগুলো পড়া হয়েছে</span>
              </button>
            ) : (
              <span className="text-emerald-600 flex items-center gap-1 text-[11.5px] font-bold">
                <CheckCheck className="w-3.5 h-3.5" />
                <span>সব নোটিফিকেশন পড়া হয়েছে</span>
              </span>
            )}

            <button
              type="button"
              onClick={clearAllNotifications}
              className="text-slate-400 hover:text-rose-600 flex items-center gap-1 transition-colors cursor-pointer text-[11.5px]"
            >
              <Trash2 className="w-3 h-3" />
              <span>মুছে ফেলুন</span>
            </button>
          </div>
        )}

        {/* Notification Cards List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 divide-y divide-slate-100/60 divide-y-reverse scrollbar-none">
          {filteredNotifications.length === 0 ? (
            <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mb-3">
                <Bell className="w-6 h-6 text-sky-400" />
              </div>
              <h4 className="text-sm font-black text-slate-800">
                কোনো নোটিফিকেশন নেই
              </h4>
              <p className="text-xs text-slate-400 max-w-[240px] pt-1 leading-relaxed">
                {activeTab === 'requests'
                  ? 'বর্তমানে কোনো ডাক্তার বা স্টাফের অপেক্ষমাণ আবেদন নেই।'
                  : activeTab === 'notices'
                  ? 'বর্তমানে কোনো নতুন প্ল্যাটফর্ম অফিশিয়াল নোটিশ নেই।'
                  : 'হাসপাতালের সব আবেদন ও নোটিশ সম্পূর্ণ ক্লিয়ার রয়েছে।'}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const isRequest = notif.type === 'request';
              const isStaff = notif.type === 'staff';
              const isNotice = notif.type === 'notice';

              return (
                <div
                  key={notif.id}
                  onClick={() => markSingleAsRead(notif.id)}
                  className={`relative group p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    notif.priority
                      ? 'bg-amber-50/60 border-amber-200/90 shadow-2xs hover:bg-amber-50/90'
                      : notif.isRead
                      ? 'bg-white border-slate-100 hover:bg-slate-50/70'
                      : 'bg-sky-50/40 border-sky-100/80 shadow-2xs hover:bg-sky-50/70'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Category Icon */}
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        isRequest
                          ? 'bg-amber-100/80 text-amber-800 border-amber-200'
                          : isStaff
                          ? 'bg-indigo-100/80 text-indigo-800 border-indigo-200'
                          : 'bg-sky-100/80 text-sky-800 border-sky-200'
                      }`}
                    >
                      {isRequest && <Stethoscope className="w-4 h-4" />}
                      {isStaff && <Users className="w-4 h-4" />}
                      {isNotice && <Building2 className="w-4 h-4" />}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-1.5">
                        <h4
                          className={`text-xs sm:text-[13px] leading-snug truncate ${
                            notif.isRead ? 'text-slate-800 font-bold' : 'text-slate-900 font-black'
                          }`}
                        >
                          {notif.title}
                        </h4>
                        {!notif.isRead && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                        )}
                        {notif.priority && (
                          <span className="text-[9.5px] px-1.5 py-0.2 rounded-md bg-amber-200 text-amber-900 font-black shrink-0">
                            পেন্ডিং
                          </span>
                        )}
                      </div>

                      <p className="text-[11.5px] text-slate-600 pt-1 leading-relaxed">
                        {notif.message}
                      </p>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-1 text-[10.5px] text-slate-400 font-medium">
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
                            className={`inline-flex items-center gap-0.5 text-[11px] font-black hover:underline ${
                              isRequest ? 'text-amber-800' : 'text-sky-700'
                            }`}
                          >
                            <span>{notif.linkText || 'বিস্তারিত দেখুন'}</span>
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Delete button on hover */}
                    <button
                      type="button"
                      onClick={(e) => deleteNotification(notif.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-rose-500 transition-all cursor-pointer absolute top-2.5 right-2.5"
                      title="মুছুন"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="w-full py-2.5 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-all cursor-pointer active:scale-98"
          >
            ঠিক আছে
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
