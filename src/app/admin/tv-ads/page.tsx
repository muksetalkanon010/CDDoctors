'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Tv,
  Plus,
  Trash2,
  Globe,
  MapPin,
  Building2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Map
} from 'lucide-react';
import AdminDropdown from '@/components/admin/AdminDropdown';
import { ALL_BD_DISTRICTS, BD_DIVISIONS_MAP } from '@/components/CustomLocationSelector';

interface TvAdTicker {
  id: string;
  text: string;
  scope: 'GLOBAL' | 'DIVISION' | 'DISTRICT' | 'HOSPITAL';
  targetDivision: string | null;
  targetDistrict: string | null;
  targetHospitalId: string | null;
  isActive: boolean;
  createdAt: string;
}

const DIVISIONS = Object.keys(BD_DIVISIONS_MAP).filter(
  (d) => !d.includes('সকল') && !d.includes('সব ')
);

const DISTRICTS = ALL_BD_DISTRICTS.filter(
  (d) => !d.includes('সকল') && !d.includes('সব ')
);

const SCOPE_OPTIONS: { key: TvAdTicker['scope']; label: string; icon: any }[] = [
  { key: 'GLOBAL', label: 'Global', icon: Globe },
  { key: 'DIVISION', label: 'Division', icon: Map },
  { key: 'DISTRICT', label: 'District', icon: MapPin },
  { key: 'HOSPITAL', label: 'Hospital', icon: Building2 },
];

export default function AdminTvAdsPage() {
  const [ads, setAds] = useState<TvAdTicker[]>([]);
  const [hospitals, setHospitals] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Create form
  const [text, setText] = useState('');
  const [scope, setScope] = useState<TvAdTicker['scope']>('GLOBAL');
  const [targetDivision, setTargetDivision] = useState(DIVISIONS[0] || 'খুলনা');
  const [targetDistrict, setTargetDistrict] = useState(DISTRICTS[0] || 'চুয়াডাঙ্গা');
  const [targetHospitalId, setTargetHospitalId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const initialHospitalSetRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-grow Ticker Text textarea smoothly as text wraps
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(88, el.scrollHeight)}px`;
  }, [text]);

  // Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/tv-ads', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setAds(data.ads || []);
        setHospitals(data.hospitals || []);
        if (!initialHospitalSetRef.current && data.hospitals?.length > 0) {
          initialHospitalSetRef.current = true;
          setTargetHospitalId(data.hospitals[0].id);
        }
      }
    } catch {
      setToast({ type: 'error', text: 'Failed to load TV ads.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    await Promise.all([loadData(), new Promise((r) => setTimeout(r, 400))]);
    setRefreshing(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setToast({ type: 'error', text: 'Please enter ticker text.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/tv-ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          scope,
          targetDivision: scope === 'DIVISION' ? targetDivision : null,
          targetDistrict: scope === 'DISTRICT' ? targetDistrict : null,
          targetHospitalId: scope === 'HOSPITAL' ? targetHospitalId : null,
        }),
      });
      const data = await res.json();
      if (data.success && data.ad) {
        setAds((prev) => [data.ad, ...prev]);
        setText('');
        setToast({ type: 'success', text: 'TV Display Ad added.' });
      } else {
        setToast({ type: 'error', text: data.error || 'Failed to add ad.' });
      }
    } catch {
      setToast({ type: 'error', text: 'Network error.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (ad: TvAdTicker) => {
    const nextState = !ad.isActive;
    setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, isActive: nextState } : a)));
    try {
      const res = await fetch('/api/admin/tv-ads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: ad.id, isActive: nextState }),
      });
      const data = await res.json();
      if (data.success) {
        setToast({ type: 'success', text: nextState ? 'Ad activated.' : 'Ad paused.' });
      } else {
        setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, isActive: !nextState } : a)));
      }
    } catch {
      setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, isActive: !nextState } : a)));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this TV Display Ad?')) return;
    setRemovingId(id);
    try {
      const res = await fetch(`/api/admin/tv-ads?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setTimeout(() => {
          setAds((prev) => prev.filter((a) => a.id !== id));
          setRemovingId(null);
        }, 280);
        setToast({ type: 'success', text: 'Ad deleted.' });
      } else {
        setRemovingId(null);
      }
    } catch {
      setRemovingId(null);
      setToast({ type: 'error', text: 'Failed to delete ad.' });
    }
  };

  const getScopeLabel = (ad: TvAdTicker) => {
    if (ad.scope === 'GLOBAL') return 'Global (All Hospitals)';
    if (ad.scope === 'DIVISION') return `Division: ${ad.targetDivision || '-'}`;
    if (ad.scope === 'DISTRICT') return `District: ${ad.targetDistrict || '-'}`;
    const hName = hospitals.find((h) => h.id === ad.targetHospitalId)?.name;
    return `Hospital: ${hName || ad.targetHospitalId || '-'}`;
  };

  const getScopeIcon = (scopeType: TvAdTicker['scope']) => {
    if (scopeType === 'GLOBAL') return Globe;
    if (scopeType === 'DIVISION') return Map;
    if (scopeType === 'DISTRICT') return MapPin;
    return Building2;
  };

  const scopeIndex = SCOPE_OPTIONS.findIndex((s) => s.key === scope);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
      <style jsx global>{`
        @keyframes tvScopeFade {
          0% {
            opacity: 0;
            transform: translateY(8px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes tvAdEnter {
          0% {
            opacity: 0;
            transform: translateY(12px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .tv-scope-fade {
          animation: tvScopeFade 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .tv-ad-enter {
          animation: tvAdEnter 420ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <Tv className="w-6 h-6 text-sky-600" />
            <span>TV Display Ads</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Add CD Doctors branding or targeted tickers that scroll after each hospital&apos;s ticker.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:scale-90 text-slate-600 transition-all cursor-pointer"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-sky-600' : ''}`} />
        </button>
      </div>

      {/* Create New Ticker Card */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-3xl border border-slate-200/80 p-5 space-y-4 shadow-2xs"
      >
        <h2 className="text-sm font-bold text-slate-900">New Ticker Ad</h2>

        {/* Smooth Sliding 4-Option Scope Switcher */}
        <div className="relative grid grid-cols-4 p-1 bg-slate-100 rounded-2xl">
          <div
            className="absolute inset-y-1 left-1 w-[calc(25%-2px)] bg-sky-600 rounded-xl shadow-xs transition-transform duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
            style={{ transform: `translateX(${scopeIndex * 100}%)` }}
          />
          {SCOPE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = scope === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setScope(opt.key)}
                className={`relative z-10 py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors duration-[260ms] cursor-pointer active:scale-[0.97] ${
                  active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Smooth Animated Target Dropdown Area */}
        <div
          className={`grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            scope !== 'GLOBAL'
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0 pointer-events-none !mt-0'
          }`}
        >
          <div className={scope !== 'GLOBAL' ? 'overflow-visible' : 'overflow-hidden'}>
            <div key={scope} className="tv-scope-fade pt-0.5">
              {scope === 'DIVISION' && (
                <AdminDropdown
                  label="Select Division"
                  value={targetDivision}
                  options={DIVISIONS.map((d) => ({ value: d, label: d }))}
                  onChange={setTargetDivision}
                  placeholder="Choose division..."
                />
              )}
              {scope === 'DISTRICT' && (
                <AdminDropdown
                  label="Select District"
                  value={targetDistrict}
                  options={DISTRICTS.map((d) => ({ value: d, label: d }))}
                  onChange={setTargetDistrict}
                  placeholder="Choose district..."
                  searchable
                />
              )}
              {scope === 'HOSPITAL' && (
                <AdminDropdown
                  label="Select Hospital"
                  value={targetHospitalId}
                  options={hospitals.map((h) => ({ value: h.id, label: h.name }))}
                  onChange={setTargetHospitalId}
                  placeholder="Choose hospital..."
                  searchable
                />
              )}
            </div>
          </div>
        </div>

        {/* Ticker Text (Auto-Growing) */}
        <div>
          <label className="text-xs font-semibold text-slate-600 block mb-1.5">
            Ticker Text
          </label>
          <textarea
            ref={textareaRef}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. ঘরে বসেই বিশেষজ্ঞ ডাক্তারের সিরিয়াল বুক করুন — www.cddoctors.online"
            style={{ minHeight: '88px' }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 leading-relaxed overflow-hidden resize-none transition-[border-color,box-shadow] duration-200"
            required
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.96] text-white text-xs font-bold flex items-center gap-1.5 transition-all duration-200 cursor-pointer disabled:opacity-60 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Adding...' : 'Add Ticker Ad'}</span>
          </button>
        </div>
      </form>

      {/* Active & Paused Ads List (Clean, Single-Level Card) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">All TV Tickers</h2>
          <span className="text-xs font-semibold text-slate-400">{ads.length}</span>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2].map((i) => (
              <div key={i} className="px-5 py-4 space-y-2.5 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-36 rounded bg-slate-100" />
                  <div className="h-5 w-9 rounded-full bg-slate-100" />
                </div>
                <div className="h-3.5 w-full rounded bg-slate-100" />
                <div className="h-3.5 w-2/3 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : ads.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-medium">
            No TV tickers created yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ads.map((ad, idx) => {
              const Icon = getScopeIcon(ad.scope);
              const isRemoving = removingId === ad.id;
              return (
                <div
                  key={ad.id}
                  style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
                  className={`tv-ad-enter px-5 py-4 space-y-2.5 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-slate-50/50 ${
                    isRemoving ? 'opacity-0 scale-[0.98] -translate-y-1 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  {/* Top Meta & Controls Row */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 truncate">
                        <Icon className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span className="truncate">{getScopeLabel(ad)}</span>
                      </span>
                      <span className="text-slate-200">•</span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors ${
                          ad.isActive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            ad.isActive ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                        {ad.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(ad)}
                        title={ad.isActive ? 'Pause ticker' : 'Activate ticker'}
                        aria-label={ad.isActive ? 'Pause ticker' : 'Activate ticker'}
                        className={`relative w-9 h-5 rounded-full transition-colors duration-300 cursor-pointer ${
                          ad.isActive ? 'bg-sky-600' : 'bg-slate-200'
                        }`}
                      >
                        <span
                          className={`block w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            ad.isActive ? 'translate-x-[18px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(ad.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 transition-all cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Full-Width Readable Ticker Text */}
                  <p
                    className={`text-xs sm:text-sm leading-relaxed transition-colors duration-200 ${
                      ad.isActive ? 'text-slate-700 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {ad.text}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Auto-Dismissing Toast Popup */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          toast
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
        }`}
      >
        {toast && (
          <div
            className={`px-4 py-2.5 rounded-2xl shadow-lg border flex items-center gap-2 text-xs font-semibold whitespace-nowrap ${
              toast.type === 'success'
                ? 'bg-slate-900 text-white border-slate-700'
                : 'bg-rose-600 text-white border-rose-500'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-white shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}
