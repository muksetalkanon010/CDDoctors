'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, X, ExternalLink } from 'lucide-react';

interface DoctorNotifItem {
  id: string;
  title: string;
  summary: string;
  link?: string;
  actionText?: string;
  isRead: boolean;
  time: string;
}

export default function DoctorAdminNotifications({ doctorId }: { doctorId?: string }) {
  const [items, setItems] = useState<DoctorNotifItem[]>([]);

  useEffect(() => {
    if (!doctorId) return;
    let active = true;
    fetch(`/api/notifications?portal=doctor&doctorId=${encodeURIComponent(doctorId)}`, {
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.success && Array.isArray(data.notifications)) {
          setItems(data.notifications);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [doctorId]);

  const dismissItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (doctorId) {
      fetch(
        `/api/notifications?portal=doctor&doctorId=${encodeURIComponent(doctorId)}&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      ).catch(() => {});
    }
  };

  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      {items.slice(0, 3).map((item) => (
        <div
          key={item.id}
          className="p-3.5 sm:p-4 rounded-2xl bg-sky-50/90 border border-sky-200/80 text-sky-950 flex items-start justify-between gap-3 shadow-2xs"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">{item.title}</p>
              <p className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">{item.summary}</p>
              {item.link && (
                <Link
                  href={item.link}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline mt-1.5"
                >
                  <span>{item.actionText || 'বিস্তারিত দেখুন'}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => dismissItem(item.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 transition cursor-pointer shrink-0"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
