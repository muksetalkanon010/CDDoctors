'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronDown,
  Tv,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Check,
  Monitor,
  Save,
  Maximize2,
  LayoutGrid
} from 'lucide-react';

interface TvScreenItem {
  id: string;
  pairingCode: string;
  screenName: string;
  doctorId: string | null;
  visibleDoctorIds: string[] | null;
  tickerText: string;
  pairedAt: string;
  lastSeenAt: string;
}

function isOnline(lastSeenAt: string): boolean {
  if (!lastSeenAt) return false;
  return Date.now() - new Date(lastSeenAt).getTime() < 2 * 60 * 1000;
}

function AutoGrowTextarea({
  value,
  onChange,
  placeholder,
  className = '',
  minHeight = 84,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
  }, [value, minHeight]);

  return (
    <textarea
      ref={ref}
      rows={3}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ minHeight: `${minHeight}px` }}
      className={`overflow-hidden resize-none transition-[border-color,box-shadow] duration-200 ${className}`}
    />
  );
}

interface TvScreenCardProps {
  screen: TvScreenItem;
  doctors: any[];
  globalTicker: string;
  hospitalId: string;
  defaultExpanded?: boolean;
  isRemoving?: boolean;
  onUpdated: (updated: TvScreenItem) => void;
  onDisconnect: (screenId: string, name: string) => void;
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

function TvScreenControlCard({
  screen,
  doctors,
  globalTicker,
  hospitalId,
  defaultExpanded = false,
  isRemoving = false,
  onUpdated,
  onDisconnect,
  onFeedback,
}: TvScreenCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [screenName, setScreenName] = useState(screen.screenName);
  const [mode, setMode] = useState<'grid' | 'single'>(screen.doctorId ? 'single' : 'grid');
  const [singleDoctorId, setSingleDoctorId] = useState<string>(screen.doctorId || doctors[0]?.id || '');
  const [selectedDoctorIds, setSelectedDoctorIds] = useState<string[]>(screen.visibleDoctorIds || []);
  const [tickerText, setTickerText] = useState<string>(screen.tickerText || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setScreenName(screen.screenName);
    setMode(screen.doctorId ? 'single' : 'grid');
    setSingleDoctorId(screen.doctorId || doctors[0]?.id || '');
    setSelectedDoctorIds(screen.visibleDoctorIds || []);
    setTickerText(screen.tickerText || '');
  }, [screen, doctors]);

  const toggleGridDoctor = (docId: string) => {
    setSelectedDoctorIds((prev) => {
      if (prev.includes(docId)) {
        return prev.filter((id) => id !== docId);
      }
      if (prev.length >= 6) {
        onFeedback('error', 'Select up to 6 doctors for Grid mode.');
        return prev;
      }
      return [...prev, docId];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        id: screen.id,
        hospitalId,
        screenName: screenName.trim() || screen.screenName,
        doctorId: mode === 'single' ? (singleDoctorId || null) : null,
        visibleDoctorIds:
          mode === 'grid'
            ? selectedDoctorIds.length > 0
              ? selectedDoctorIds
              : null
            : screen.visibleDoctorIds,
        tickerText: tickerText.trim(),
      };

      const res = await fetch('/api/hospital/tv-screens', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success && data.screen) {
        onUpdated(data.screen);
        onFeedback('success', `Saved "${data.screen.screenName}". TV syncs in a few seconds.`);
      } else {
        onFeedback('error', data.error || 'Failed to save settings.');
      }
    } catch {
      onFeedback('error', 'Network error while saving.');
    } finally {
      setSaving(false);
    }
  };

  const online = isOnline(screen.lastSeenAt);
  const modeLabel = screen.doctorId
    ? 'Single'
    : screen.visibleDoctorIds && screen.visibleDoctorIds.length > 0
    ? `${screen.visibleDoctorIds.length} Doctors`
    : 'All Doctors';

  return (
    <div
      className={`tv-card-enter rounded-2xl border border-slate-200/80 bg-white overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isRemoving ? 'opacity-0 scale-95 -translate-y-2 pointer-events-none' : 'opacity-100 scale-100 translate-y-0'
      }`}
    >
      {/* Compact Header Row */}
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-50 text-[#3B82C4] flex items-center justify-center shrink-0">
            <Tv className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 truncate">
                {screen.screenName}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  online ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
                title={online ? 'Online' : 'Offline'}
              />
            </div>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
              {online ? 'Online' : 'Offline'} • {modeLabel}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            expanded ? 'rotate-180 text-sky-600' : ''
          }`}
        />
      </button>

      {/* Smooth Expandable Controls */}
      <div
        className={`grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pt-3 border-t border-slate-100 space-y-4">
            {/* Screen Name */}
            <div>
              <label className="text-[11.5px] font-semibold text-slate-500 block mb-1">
                TV Name
              </label>
              <input
                type="text"
                value={screenName}
                onChange={(e) => setScreenName(e.target.value)}
                placeholder="e.g. Ground Floor Lobby"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
              />
            </div>

            {/* Mode Segmented Switcher */}
            <div>
              <span className="text-[11.5px] font-semibold text-slate-500 block mb-1.5">
                Display Mode
              </span>
              <div className="relative grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
                <div
                  className="absolute inset-y-1 left-1 w-[calc(50%-4px)] bg-white rounded-lg shadow-xs transition-transform duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                  style={{ transform: mode === 'single' ? 'translateX(100%)' : 'translateX(0%)' }}
                />
                <button
                  type="button"
                  onClick={() => setMode('grid')}
                  className={`relative z-10 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-300 active:scale-[0.98] ${
                    mode === 'grid' ? 'text-sky-700' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('single')}
                  className={`relative z-10 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-300 active:scale-[0.98] ${
                    mode === 'single' ? 'text-sky-700' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Single</span>
                </button>
              </div>
            </div>

            {/* Doctors Selection */}
            <div key={mode} className="space-y-1.5 tv-mode-fade">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-slate-500">
                  {mode === 'grid'
                    ? `Doctors (${selectedDoctorIds.length === 0 ? 'All' : `${selectedDoctorIds.length}/6`})`
                    : 'Doctor'}
                </span>
                {mode === 'grid' && selectedDoctorIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDoctorIds([])}
                    className="text-[11px] font-semibold text-sky-600 hover:underline cursor-pointer"
                  >
                    Reset to All
                  </button>
                )}
              </div>

              {doctors.length === 0 ? (
                <p className="text-xs text-slate-400 bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-100">
                  No doctors added yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {doctors.map((doc) => {
                    const isSelected =
                      mode === 'grid'
                        ? selectedDoctorIds.includes(doc.id)
                        : singleDoctorId === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() =>
                          mode === 'grid' ? toggleGridDoctor(doc.id) : setSingleDoctorId(doc.id)
                        }
                        className={`px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-sky-50 border-sky-400 text-sky-900 font-bold'
                            : 'bg-white border-slate-200/80 text-slate-700 hover:border-slate-300 font-medium'
                        }`}
                      >
                        <span className="truncate">{doc.name}</span>
                        <span
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Per-TV Custom Ticker (Auto-Growing Multi-Line Box) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11.5px] font-semibold text-slate-500">
                  Custom Ticker (Optional)
                </label>
                {tickerText.trim() && (
                  <button
                    type="button"
                    onClick={() => setTickerText('')}
                    className="text-[11px] font-semibold text-slate-400 hover:text-sky-600 transition-colors cursor-pointer"
                  >
                    Use Global
                  </button>
                )}
              </div>
              <AutoGrowTextarea
                value={tickerText}
                onChange={setTickerText}
                minHeight={88}
                placeholder={
                  globalTicker
                    ? 'Leave empty to use Global Ticker'
                    : 'Write ad or notice text for this TV...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 bg-white leading-relaxed"
              />
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onDisconnect(screen.id, screen.screenName)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-500 hover:text-rose-700 hover:bg-rose-50 active:scale-[0.96] transition-all duration-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.96] text-white text-xs font-bold flex items-center gap-1.5 transition-all duration-200 shadow-2xs hover:shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TvScreensContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialHospitalId = searchParams.get('hospitalId') || '';

  const [hospitalId, setHospitalId] = useState(initialHospitalId);
  const [hospital, setHospital] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [screens, setScreens] = useState<TvScreenItem[]>([]);
  const [globalTicker, setGlobalTicker] = useState('');
  const [savingGlobalTicker, setSavingGlobalTicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Connect form
  const [pairingCode, setPairingCode] = useState('');
  const [screenName, setScreenName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = useCallback(async (hId?: string) => {
    try {
      const targetId = hId || hospitalId;
      const dashUrl = targetId
        ? `/api/hospital/dashboard?hospitalId=${encodeURIComponent(targetId)}`
        : '/api/hospital/dashboard';
      const dashRes = await fetch(dashUrl);
      const dashData = await dashRes.json();

      const resolvedId = dashData?.hospital?.id || targetId;
      if (dashData?.success && dashData?.hospital) {
        setHospital(dashData.hospital);
        if (!hospitalId && dashData.hospital.id) {
          setHospitalId(dashData.hospital.id);
        }
        setDoctors(dashData.approvedDoctors || []);
      }

      if (resolvedId) {
        const tvRes = await fetch(`/api/hospital/tv-screens?hospitalId=${encodeURIComponent(resolvedId)}`);
        const tvData = await tvRes.json();
        if (tvData.success) {
          setScreens(tvData.screens || []);
          setGlobalTicker(tvData.globalTicker || '');
        }
      }
    } catch (err) {
      console.error('Failed to load TV screens:', err);
    } finally {
      setLoading(false);
    }
  }, [hospitalId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    const minSpin = new Promise((r) => setTimeout(r, 450));
    await Promise.all([loadData(hospitalId), minSpin]);
    setRefreshing(false);
  };

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 2800);
    return () => clearTimeout(timer);
  }, [feedback]);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const handleConnectTv = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const digits = pairingCode.replace(/[^0-9]/g, '');
    if (digits.length !== 6) {
      setFeedback({ type: 'error', text: 'Enter the 6-digit code shown on your TV.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/tv/pair/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pairingCode: digits,
          hospitalId,
          screenName: screenName.trim() || 'Lobby TV',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', text: data.message || 'TV connected.' });
        setPairingCode('');
        setScreenName('');
        loadData(hospitalId);
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to connect TV.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveGlobalTicker = async () => {
    if (!hospitalId) return;
    setSavingGlobalTicker(true);
    try {
      const res = await fetch('/api/hospital/tv-screens', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId,
          globalTicker,
          overrideCustomTickers: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showFeedback('success', 'Ticker applied to all TVs.');
        setScreens((prev) => prev.map((s) => ({ ...s, tickerText: '' })));
      } else {
        showFeedback('error', data.error || 'Failed to update ticker.');
      }
    } catch {
      showFeedback('error', 'Network error while updating ticker.');
    } finally {
      setSavingGlobalTicker(false);
    }
  };

  const handleDisconnect = async (screenId: string, name: string) => {
    if (!window.confirm(`Disconnect "${name}"?`)) return;
    setRemovingId(screenId);
    try {
      const res = await fetch(
        `/api/hospital/tv-screens?id=${encodeURIComponent(screenId)}&hospitalId=${encodeURIComponent(hospitalId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (data.success) {
        setTimeout(() => {
          setScreens((prev) => prev.filter((s) => s.id !== screenId));
          setRemovingId(null);
        }, 280);
        showFeedback('success', `"${name}" disconnected.`);
      } else {
        setRemovingId(null);
      }
    } catch {
      setRemovingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 text-slate-800 antialiased">
      <style jsx global>{`
        @keyframes tvCardEnter {
          0% {
            opacity: 0;
            transform: translateY(14px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes tvModeFade {
          0% {
            opacity: 0;
            transform: translateY(6px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .tv-card-enter {
          animation: tvCardEnter 460ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .tv-mode-fade {
          animation: tvModeFade 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>
      {/* Compact Blue Header Bar */}
      <header className="sticky top-0 z-50 w-full bg-[#649DD3] rounded-b-[18px] sm:rounded-b-[20px]">
        <div className="max-w-3xl mx-auto py-3 px-4 sm:px-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => router.push(`/hospital/dashboard?hospitalId=${hospitalId}`)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0"
            aria-label="Back"
          >
            <ChevronLeft className="w-4 h-4 text-white" />
          </button>

          <h1 className="text-base sm:text-lg font-bold text-white tracking-wide truncate text-center flex-1">
            TV Display Control
          </h1>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 text-white ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-4">

        {/* 1. Connect New TV */}
        <form
          onSubmit={handleConnectTv}
          className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Connect TV</h2>
            <Link
              href="/tv"
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline shrink-0"
            >
              <span>Open /tv</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={9}
              value={pairingCode}
              onChange={(e) => setPairingCode(e.target.value)}
              placeholder="6-digit code"
              className="sm:col-span-4 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 tracking-widest outline-none focus:border-sky-500 font-mono"
              required
            />
            <input
              type="text"
              value={screenName}
              onChange={(e) => setScreenName(e.target.value)}
              placeholder="TV name (optional)"
              className="sm:col-span-5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-3 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Connecting...' : 'Connect'}</span>
            </button>
          </div>
        </form>

        {/* 2. Global Ticker (All TVs) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Global Ticker</h2>

          <AutoGrowTextarea
            value={globalTicker}
            onChange={setGlobalTicker}
            minHeight={72}
            placeholder="Ad or notice text for all TVs..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 bg-white leading-relaxed"
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingGlobalTicker}
              onClick={handleSaveGlobalTicker}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.96] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 shadow-2xs hover:shadow-sm cursor-pointer disabled:opacity-60 shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingGlobalTicker ? 'Saving...' : 'Apply to All'}</span>
            </button>
          </div>
        </div>

        {/* 3. Connected TVs */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Connected TVs ({screens.length})
            </h2>
            {hospital?.slug && (
              <Link
                href={`/hospital/tv-display?hospitalSlug=${encodeURIComponent(hospital.slug)}`}
                target="_blank"
                className="text-xs font-semibold text-sky-600 hover:underline flex items-center gap-1"
              >
                <span>Preview</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-400">
              Loading...
            </div>
          ) : screens.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-slate-400 space-y-1">
              <Monitor className="w-7 h-7 mx-auto text-slate-300" />
              <p className="text-xs font-semibold text-slate-500">No TVs connected yet.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {screens.map((screen, idx) => (
                <TvScreenControlCard
                  key={screen.id}
                  screen={screen}
                  doctors={doctors}
                  globalTicker={globalTicker}
                  hospitalId={hospitalId}
                  defaultExpanded={idx === 0 && screens.length === 1}
                  isRemoving={removingId === screen.id}
                  onUpdated={(updated) =>
                    setScreens((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
                  }
                  onDisconnect={handleDisconnect}
                  onFeedback={showFeedback}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Clean Auto-Dismissing Toast Popup */}
      <div
        className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          feedback
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
        }`}
      >
        {feedback && (
          <div
            className={`px-4 py-2.5 rounded-2xl shadow-lg border flex items-center gap-2 text-xs font-semibold whitespace-nowrap backdrop-blur-md ${
              feedback.type === 'success'
                ? 'bg-slate-900/95 border-slate-700/80 text-white'
                : 'bg-rose-600 border-rose-500 text-white'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-white shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function HospitalTvScreensPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
          <div className="w-7 h-7 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <TvScreensContent />
    </Suspense>
  );
}
