'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Bell, X } from 'lucide-react';

const DISMISS_STORAGE_KEY = 'cddoctors_push_prompt_dismissed_at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PushNotificationPrompt() {
  const pathname = usePathname();
  const isTvRoute = pathname === '/tv' || pathname.startsWith('/tv/') || pathname.includes('/tv-display');
  const [visible, setVisible] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [enabling, setEnabling] = useState(false);

  useEffect(() => {
    if (isTvRoute) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const checkEligibility = async () => {
      if (
        typeof window === 'undefined' ||
        !('Notification' in window) ||
        !('serviceWorker' in navigator) ||
        !('PushManager' in window)
      ) {
        return;
      }

      if (Notification.permission !== 'default') {
        return;
      }

      try {
        const dismissedAt = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || 0);
        if (dismissedAt && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) {
          return;
        }
      } catch {
        // Ignore storage access errors
      }

      try {
        // Only show automatically to logged-in users
        const authRes = await fetch('/api/auth/me', { cache: 'no-store' });
        const authData = await authRes.json().catch(() => null);
        if (!authData?.authenticated || cancelled) return;

        const pushRes = await fetch('/api/patient/push-subscribe', { cache: 'no-store' });
        const pushData = await pushRes.json().catch(() => null);
        if (!pushData?.configured || !pushData?.publicKey || cancelled) return;

        setPublicKey(pushData.publicKey);
        timer = setTimeout(() => {
          if (!cancelled) setVisible(true);
        }, 1800);
      } catch {
        // Silently ignore if network unavailable
      }
    };

    checkEligibility();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  };

  const handleEnable = async () => {
    if (!publicKey || enabling) return;
    setEnabling(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        handleDismiss();
        return;
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
        });
      }

      await fetch('/api/patient/push-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription }),
      });

      setVisible(false);
    } catch (err) {
      console.error('Push notification enable failed:', err);
      setVisible(false);
    } finally {
      setEnabling(false);
    }
  };

  if (!visible || pathname?.startsWith('/admin')) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-[900] animate-modal-spring">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-900">Enable Notifications</h3>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Close"
                className="w-6 h-6 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed pt-1">
              Turn on notifications to get serial updates, doctor health tips, and medicine reminders on your phone.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleEnable}
            disabled={enabling}
            className="flex-1 bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white text-xs font-black py-2.5 px-4 rounded-2xl shadow-sm cursor-pointer disabled:opacity-70"
          >
            {enabling ? 'Enabling...' : 'Enable Notifications'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            disabled={enabling}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Not Now
          </button>
        </div>
      </div>
    </div>
  );
}
