'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bell,
  ChevronLeft,
  CheckCheck,
  Trash2,
  ChevronRight,
  Stethoscope,
  ShieldCheck,
  Users,
  RefreshCw,
  Clock
} from 'lucide-react';

interface HospitalNotificationItem {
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

const TABS: { key: 'all' | 'requests' | 'notices'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'requests', label: 'Requests' },
  { key: 'notices', label: 'Official' },
];

function HospitalNotificationsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hospitalIdParam = searchParams.get('hospitalId') || '';

  const [hospitalId, setHospitalId] = useState(hospitalIdParam);
  const [hospital, setHospital] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'requests' | 'notices'>('all');
  const [notifications, setNotifications] = useState<HospitalNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const storageKey = `cd_hospital_notifs_${hospitalId || 'default'}`;
  const getHref = (path: string) => (hospitalId ? `${path}?hospitalId=${hospitalId}` : path);

  const buildNotifications = useCallback(
    (hosp: any, pendingCount: number, pendingReqs: any[]): HospitalNotificationItem[] => {
      const hId = hosp?.id || hospitalId;
      const makeHref = (p: string) => (hId ? `${p}?hospitalId=${hId}` : p);
      const list: HospitalNotificationItem[] = [];

      if (pendingCount > 0) {
        if (pendingReqs && pendingReqs.length > 0) {
          pendingReqs.forEach((req: any) => {
            list.push({
              id: `h-req-${req.id}`,
              title: 'New Chamber Request',
              message: `${req.doctor?.name || 'A doctor'} (${req.doctor?.specialization || 'Specialist'}) requested chamber approval at your hospital.`,
              type: 'request',
              time: 'Just now',
              link: makeHref('/hospital/dashboard/doctors'),
              linkText: 'Review Request',
              isRead: false,
              priority: true,
            });
          });
        } else {
          list.push({
            id: 'h-notif-chamber-pending',
            title: 'Pending Chamber Requests',
            message: `${pendingCount} doctor(s) requested chamber approval. Review and approve them from the Doctors page.`,
            type: 'request',
            time: 'Just now',
            link: makeHref('/hospital/dashboard/doctors'),
            linkText: 'Review Requests',
            isRead: false,
            priority: true,
          });
        }
      }

      list.push({
        id: 'h-notif-platform-verified',
        title: 'Hospital Profile Active',
        message: `${hosp?.name || 'Your hospital'} profile is verified and live in the public directory.`,
        type: 'notice',
        time: 'Today',
        link: makeHref('/hospital/dashboard/settings'),
        linkText: 'View Settings',
        isRead: false,
      });

      list.push({
        id: 'h-notif-opd-live',
        title: 'OPD Desk & TV Display Ready',
        message: 'Central OPD reception desk and waiting lounge TV queue display are active and synced.',
        type: 'staff',
        time: 'Today',
        link: makeHref('/hospital/reception'),
        linkText: 'Open OPD Desk',
        isRead: true,
      });

      list.push({
        id: 'h-notif-admin-guidelines',
        title: 'Official Guidelines',
        message: 'Keep doctor schedules, chamber fees, and lab test prices updated for accurate patient bookings.',
        type: 'notice',
        time: 'Yesterday',
        link: hosp?.slug ? `/hospitals/${hosp.slug}` : undefined,
        linkText: 'Public Profile',
        isRead: true,
      });

      return list;
    },
    [hospitalId]
  );

  const loadNotifications = useCallback(async () => {
    try {
      const targetId = hospitalIdParam || hospitalId;
      const url = targetId
        ? `/api/hospital/dashboard?hospitalId=${targetId}`
        : '/api/hospital/dashboard';
      const res = await fetch(url);
      const data = await res.json();

      if (data.success && data.hospital) {
        setHospital(data.hospital);
        if (!hospitalId && data.hospital.id) {
          setHospitalId(data.hospital.id);
        }

        const pendingReqs = data.pendingRequests || [];
        const pendingCount = pendingReqs.length;
        const freshList = buildNotifications(data.hospital, pendingCount, pendingReqs);

        const key = `cd_hospital_notifs_${data.hospital.id || 'default'}`;
        try {
          const savedRaw = localStorage.getItem(key);
          if (savedRaw) {
            const savedList: HospitalNotificationItem[] = JSON.parse(savedRaw);
            const savedMap = new Map(savedList.map((n) => [n.id, n]));
            const merged = freshList
              .filter((item) => {
                // Keep deleted items hidden unless they are active priority requests
                if (item.priority) return true;
                return savedMap.has(item.id) || !localStorage.getItem(`${key}_cleared`);
              })
              .map((item) => {
                const prev = savedMap.get(item.id);
                return prev ? { ...item, isRead: prev.isRead } : item;
              });
            setNotifications(merged);
            setLoading(false);
            return;
          }
        } catch {}

        setNotifications(freshList);
      }
    } catch (err) {
      console.error('Failed to load hospital notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [hospitalIdParam, hospitalId, buildNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    const minSpin = new Promise((r) => setTimeout(r, 450));
    await Promise.all([loadNotifications(), minSpin]);
    setRefreshing(false);
  };

  const persistList = (next: HospitalNotificationItem[]) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      persistList(next);
      return next;
    });
  };

  const markAllRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, isRead: true }));
      persistList(next);
      return next;
    });
  };

  const deleteItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      persistList(next);
      return next;
    });
  };

  const clearAll = () => {
    setNotifications([]);
    try {
      localStorage.setItem(storageKey, JSON.stringify([]));
      localStorage.setItem(`${storageKey}_cleared`, '1');
    } catch {}
  };

  const filtered = notifications.filter((n) => {
    if (activeTab === 'requests') return n.type === 'request';
    if (activeTab === 'notices') return n.type === 'notice' || n.type === 'staff';
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const activeTabIndex = TABS.findIndex((t) => t.key === activeTab);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 text-slate-800 font-sans">
      {/* Compact Blue Header Bar */}
      <div className="sticky top-0 z-50 select-none w-full bg-[#649DD3] rounded-b-[18px] sm:rounded-b-[20px] shadow-xs">
        <div className="max-w-3xl mx-auto pt-3 pb-3 px-4 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => router.push(getHref('/hospital/dashboard'))}
              className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0"
              aria-label="Back"
              title="Back to Dashboard"
            >
              <ChevronLeft className="w-4 h-4 text-white" />
            </button>

            <div className="text-center min-w-0 px-2 flex-1">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-wide truncate">
                Notifications
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-4 h-4 text-white" />
                </button>
              )}
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 text-white ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {/* Smooth Animated 3-Tab Segmented Switcher */}
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="relative grid grid-cols-3">
            {/* Sliding Active Pill */}
            <div
              className="absolute inset-y-0 left-0 w-1/3 bg-sky-600 rounded-xl shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ transform: `translateX(${activeTabIndex * 100}%)` }}
            />
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const count =
                tab.key === 'all'
                  ? notifications.length
                  : tab.key === 'requests'
                  ? notifications.filter((n) => n.type === 'request').length
                  : notifications.filter((n) => n.type === 'notice' || n.type === 'staff').length;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative z-10 py-2.5 text-xs font-bold rounded-xl transition-colors duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
                    isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold transition-colors ${
                        isActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Top Action Bar */}
        {notifications.length > 0 && (
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-slate-400">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </span>
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-semibold text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Notifications Feed */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white p-4 rounded-2xl border border-slate-200/80 animate-pulse space-y-2"
              >
                <div className="h-4 w-40 bg-slate-200 rounded" />
                <div className="h-3 w-full bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-2xs animate-in fade-in duration-200">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-3">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">No Notifications</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              You are all caught up. New requests and official updates will appear here.
            </p>
          </div>
        ) : (
          <div key={activeTab} className="space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-250">
            {filtered.map((notif) => {
              const Icon =
                notif.type === 'request'
                  ? Stethoscope
                  : notif.type === 'staff'
                  ? Users
                  : ShieldCheck;

              return (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`bg-white p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex items-start gap-3.5 group ${
                    !notif.isRead
                      ? 'border-sky-200 bg-sky-50/20 shadow-2xs'
                      : 'border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      notif.type === 'request'
                        ? 'bg-sky-50 text-sky-600'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {notif.title}
                        </h3>
                        {!notif.isRead && (
                          <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0" />
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[10.5px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {notif.time}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => deleteItem(notif.id, e)}
                          className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {notif.message}
                    </p>

                    {notif.link && (
                      <Link
                        href={notif.link}
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notif.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 mt-2.5 group/link"
                      >
                        <span>{notif.linkText || 'View Details'}</span>
                        <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default function HospitalNotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
          <div className="w-7 h-7 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <HospitalNotificationsContent />
    </Suspense>
  );
}
