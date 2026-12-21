'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import PosThermalTokenModal from '@/components/PosThermalTokenModal';
import {
  Users,
  Volume2,
  CheckCircle2,
  Plus,
  Search,
  Phone,
  AlertCircle,
  RotateCcw,
  Printer,
  RefreshCw,
  Check,
  FileText,
  X,
} from 'lucide-react';

interface Props {
  doctorId: string;
  doctorName: string;
  doctorInfo?: any;
  schedules?: any[];
  onStatsUpdate?: () => void;
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'IN_CONSULTATION':
      return { label: 'Active', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
    case 'CALLING':
      return { label: 'Calling', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
    case 'COMPLETED':
      return { label: 'Completed', cls: 'bg-slate-100 text-slate-500 border-slate-200' };
    case 'SKIPPED':
      return { label: 'Skipped', cls: 'bg-slate-100 text-slate-500 border-slate-200' };
    default:
      return { label: 'Waiting', cls: 'bg-slate-50 text-slate-600 border-slate-200' };
  }
}

export default function DoctorLiveQueueManager({
  doctorId,
  doctorName,
  doctorInfo,
  schedules = [],
  onStatsUpdate,
}: Props) {
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedChamber, setSelectedChamber] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const chamberOptions = useMemo(() => {
    const map = new Map<string, { name: string; hospitalId: string | null }>();
    if (Array.isArray(schedules)) {
      for (const s of schedules) {
        const name = s.hospital?.name || s.chamberName || doctorInfo?.hospital?.name;
        if (name && !map.has(name)) {
          map.set(name, {
            name,
            hospitalId: s.hospital?.id || s.hospitalId || doctorInfo?.hospital?.id || null,
          });
        }
      }
    }
    if (map.size === 0 && (doctorInfo?.hospital?.name || doctorInfo?.chamberAddress)) {
      const name = doctorInfo?.hospital?.name || doctorInfo?.chamberAddress;
      map.set(name, {
        name,
        hospitalId: doctorInfo?.hospital?.id || null,
      });
    }
    return Array.from(map.values());
  }, [schedules, doctorInfo]);

  // Queue Data States
  const [appointments, setAppointments] = useState<any[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    waiting: 0,
    calling: 0,
    inConsultation: 0,
    skipped: 0,
  });

  const [currentActive, setCurrentActive] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Walk-in Form State
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [walkInError, setWalkInError] = useState('');
  const [walkInSuccess, setWalkInSuccess] = useState('');
  const [printToken, setPrintToken] = useState<any>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const fetchQueueData = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      try {
        const chamberParam = selectedChamber !== 'ALL' ? `&chamber=${encodeURIComponent(selectedChamber)}` : '';
        const res = await fetch(`/api/doctor/appointments/list?doctorId=${doctorId}&date=${selectedDate}${chamberParam}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setAppointments(data.appointments || []);
          setStats(
            data.stats || {
              total: 0,
              completed: 0,
              waiting: 0,
              calling: 0,
              inConsultation: 0,
              skipped: 0,
            }
          );
          setCurrentActive(data.currentActive || null);
        }
      } catch (err) {
        console.error('Queue data fetch error:', err);
      } finally {
        setRefreshing(false);
      }
    },
    [doctorId, selectedDate, selectedChamber]
  );

  useEffect(() => {
    fetchQueueData();
    const interval = setInterval(() => {
      fetchQueueData();
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchQueueData]);

  const handleQueueAction = async (action: string, appointmentId?: string) => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/doctor/appointments/queue-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          appointmentId,
          doctorId,
          date: selectedDate,
          chamberName: selectedChamber !== 'ALL' ? selectedChamber : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchQueueData();
        if (onStatsUpdate) onStatsUpdate();
      } else {
        alert(data.error || 'Action failed');
      }
    } catch {
      alert('Server error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInName.trim()) {
      setWalkInError('Patient name is required');
      return;
    }
    setWalkInSubmitting(true);
    setWalkInError('');
    setWalkInSuccess('');
    try {
      const targetChamberObj =
        selectedChamber !== 'ALL'
          ? chamberOptions.find((c) => c.name === selectedChamber) || { name: selectedChamber, hospitalId: null }
          : chamberOptions[0] || null;

      const res = await fetch('/api/doctor/appointments/walkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId,
          patientName: walkInName.trim(),
          patientPhone: walkInPhone.trim() || 'N/A',
          patientAge: 30,
          patientGender: 'Male',
          chamberName: targetChamberObj?.name,
          hospitalId: targetChamberObj?.hospitalId,
          visitReason: 'Walk-in Serial',
          appointmentDate: selectedDate,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setWalkInSuccess(
          `Serial #${data.appointment.serialNumber} (${data.appointment.patientName}) added`
        );
        setWalkInName('');
        setWalkInPhone('');
        await fetchQueueData();
        if (onStatsUpdate) onStatsUpdate();
        setTimeout(() => nameInputRef.current?.focus(), 100);
        setTimeout(() => setWalkInSuccess(''), 3500);
      } else {
        setWalkInError(data.error || 'Failed to add serial');
      }
    } catch {
      setWalkInError('Server error');
    } finally {
      setWalkInSubmitting(false);
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    const matchesSearch =
      !searchQuery ||
      apt.patientName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.patientPhone?.includes(searchQuery) ||
      apt.appointmentCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(apt.serialNumber).includes(searchQuery);

    const matchesStatus = statusFilter === 'ALL' || apt.queueStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-3.5">
      {/* 0. MULTI-CHAMBER SWITCHER PILLS */}
      {chamberOptions.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <span className="text-[11px] font-semibold text-slate-400 shrink-0 pr-0.5">Chamber:</span>
          <div className="inline-flex items-center bg-white p-1 rounded-xl border border-slate-200/80 gap-1">
            {chamberOptions.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedChamber('ALL')}
                className={`px-3 py-1 rounded-lg text-[11.5px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedChamber === 'ALL'
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                All Chambers
              </button>
            )}
            {chamberOptions.map((ch) => {
              const active = selectedChamber === ch.name || (chamberOptions.length === 1 && selectedChamber === 'ALL');
              return (
                <button
                  key={ch.name}
                  type="button"
                  onClick={() => setSelectedChamber(ch.name)}
                  className={`px-3 py-1 rounded-lg text-[11.5px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {ch.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. COMPACT TOP BAR: DATE + ADD SERIAL */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200/80 text-xs">
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                selectedDate === todayStr
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(tomorrowStr)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                selectedDate === tomorrowStr
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tomorrow
            </button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200/80 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-sky-500"
          />

          <button
            type="button"
            onClick={() => fetchQueueData(true)}
            disabled={refreshing}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-sky-600' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowWalkIn((prev) => !prev);
            if (!showWalkIn) setTimeout(() => nameInputRef.current?.focus(), 80);
          }}
          className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
        >
          {showWalkIn ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showWalkIn ? 'Close' : 'New Serial'}</span>
        </button>
      </div>

      {/* 2. SLEEK INLINE WALK-IN ENTRY (EXPANDABLE) */}
      {showWalkIn && (
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-sky-200/90 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-nuvicaNavy-950">Add Walk-in Serial</span>
            {walkInSuccess && (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200 flex items-center gap-1">
                <Check className="w-3 h-3" />
                {walkInSuccess}
              </span>
            )}
          </div>

          {walkInError && (
            <div className="p-2 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{walkInError}</span>
            </div>
          )}

          <form onSubmit={handleWalkInSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-6">
              <input
                ref={nameInputRef}
                type="text"
                placeholder="Patient Name *"
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500"
                required
              />
            </div>
            <div className="sm:col-span-4">
              <input
                type="tel"
                placeholder="Phone Number (Optional)"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={walkInSubmitting}
                className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
              >
                {walkInSubmitting ? '...' : 'Add'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. CLEAN NOW-SERVING CONSOLE */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse shrink-0" />
            <h3 className="text-xs sm:text-sm font-black text-nuvicaNavy-950 truncate">Current Serial</h3>
          </div>
          <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-500 shrink-0">
            <span>Total: <strong className="text-slate-800">{stats.total}</strong></span>
            <span>Waiting: <strong className="text-sky-700">{stats.waiting}</strong></span>
            <span>Done: <strong className="text-emerald-700">{stats.completed}</strong></span>
          </div>
        </div>

        {currentActive ? (
          <div className="bg-sky-50/50 rounded-xl p-3.5 border border-sky-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-sky-600 text-white font-black text-base flex items-center justify-center shrink-0">
                #{currentActive.serialNumber}
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-black text-nuvicaNavy-950 truncate">{currentActive.patientName}</h4>
                <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                  {currentActive.patientPhone && currentActive.patientPhone !== 'N/A'
                    ? currentActive.patientPhone
                    : currentActive.appointmentCode}
                  {currentActive.patientAge ? ` • ${currentActive.patientAge} yrs` : ''}
                </p>
              </div>
            </div>

            <span
              className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-sky-100 text-sky-700 shrink-0"
            >
              {currentActive.queueStatus === 'IN_CONSULTATION' ? 'In Consultation' : 'Calling'}
            </span>
          </div>
        ) : (
          <div className="py-3.5 px-3 text-center bg-slate-50/70 rounded-xl border border-slate-100">
            <p className="text-xs font-semibold text-slate-500">
              No active patient — tap <strong className="text-sky-700">Next Serial</strong> to call.
            </p>
          </div>
        )}

        {/* 2 Big Primary Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => handleQueueAction('CALL_NEXT')}
            disabled={actionLoading}
            className="py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>Next Serial</span>
          </button>

          {currentActive ? (
            <Link
              href={`/doctor/prescription?${new URLSearchParams({
                doctorId,
                appointmentId: currentActive.id,
                name: currentActive.patientName || '',
                phone: currentActive.patientPhone && currentActive.patientPhone !== 'N/A' ? currentActive.patientPhone : '',
                age: currentActive.patientAge ? String(currentActive.patientAge) : '',
                gender: currentActive.patientGender || 'MALE',
                serial: currentActive.serialNumber ? String(currentActive.serialNumber) : '',
                date: selectedDate,
              }).toString()}`}
              target="_blank"
              className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-sky-50 text-nuvicaNavy-950 hover:text-sky-800 border border-slate-200/80 active:scale-[0.98] font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4 shrink-0 text-sky-600" />
              <span>Prescription</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="py-3 px-4 rounded-xl bg-slate-100 text-slate-400 border border-slate-200/60 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Prescription</span>
            </button>
          )}
        </div>
      </div>

      {/* 4. PATIENT QUEUE LIST */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {/* Search & Filter */}
        <div className="p-3.5 border-b border-slate-100 space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, phone or serial #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] text-[11.5px]">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'WAITING', label: 'Waiting' },
              { id: 'CALLING', label: 'Calling' },
              { id: 'IN_CONSULTATION', label: 'Active' },
              { id: 'COMPLETED', label: 'Completed' },
              { id: 'SKIPPED', label: 'Skipped' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* List / Table */}
        {filteredAppointments.length > 0 ? (
          <>
            {/* Mobile Clean Card Rows */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredAppointments.map((apt: any) => {
                const badge = getStatusBadge(apt.queueStatus);
                const isCurrent = currentActive?.id === apt.id;
                return (
                  <div
                    key={apt.id}
                    className={`px-3.5 py-3 flex items-center justify-between gap-2.5 ${
                      isCurrent ? 'bg-sky-50/40' : apt.queueStatus === 'COMPLETED' ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 font-black text-xs flex items-center justify-center shrink-0">
                        #{apt.serialNumber}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 truncate">{apt.patientName}</h4>
                        <p className="text-[11px] text-slate-500 font-medium truncate">
                          {apt.patientPhone && apt.patientPhone !== 'N/A' ? apt.patientPhone : apt.appointmentCode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border ${badge.cls}`}>
                        {badge.label}
                      </span>

                      {apt.queueStatus === 'WAITING' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleQueueAction('CALL_PATIENT', apt.id)}
                            disabled={actionLoading}
                            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] transition cursor-pointer"
                          >
                            Call
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQueueAction('SKIP_PATIENT', apt.id)}
                            disabled={actionLoading}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-bold text-[11px] transition cursor-pointer"
                          >
                            Skip
                          </button>
                        </>
                      )}
                      {(apt.queueStatus === 'CALLING' || apt.queueStatus === 'IN_CONSULTATION') && (
                        <button
                          type="button"
                          onClick={() => handleQueueAction('SKIP_PATIENT', apt.id)}
                          disabled={actionLoading}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-bold text-[11px] transition cursor-pointer"
                        >
                          Skip
                        </button>
                      )}
                      {apt.queueStatus === 'SKIPPED' && (
                        <button
                          type="button"
                          onClick={() => handleQueueAction('RECALL_PATIENT', apt.id)}
                          disabled={actionLoading}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition cursor-pointer flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Recall</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Clean Minimal Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-100">
                    <th className="py-2.5 px-4">Serial</th>
                    <th className="py-2.5 px-4">Patient</th>
                    <th className="py-2.5 px-4">Phone</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredAppointments.map((apt: any) => {
                    const badge = getStatusBadge(apt.queueStatus);
                    const isCurrent = currentActive?.id === apt.id;
                    return (
                      <tr
                        key={apt.id}
                        className={`transition-colors ${
                          isCurrent
                            ? 'bg-sky-50/50'
                            : apt.queueStatus === 'COMPLETED'
                            ? 'opacity-65 hover:bg-slate-50/50'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 px-4 font-black text-sky-700">
                          #{apt.serialNumber}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">{apt.patientName}</span>
                          <span className="text-[10.5px] text-slate-400 font-mono">{apt.appointmentCode}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">{apt.patientPhone}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {apt.queueStatus === 'WAITING' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleQueueAction('CALL_PATIENT', apt.id)}
                                  disabled={actionLoading}
                                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] transition cursor-pointer"
                                >
                                  Call
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleQueueAction('SKIP_PATIENT', apt.id)}
                                  disabled={actionLoading}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-bold text-[11px] transition cursor-pointer"
                                >
                                  Skip
                                </button>
                              </>
                            )}
                            {(apt.queueStatus === 'CALLING' || apt.queueStatus === 'IN_CONSULTATION') && (
                              <button
                                type="button"
                                onClick={() => handleQueueAction('SKIP_PATIENT', apt.id)}
                                disabled={actionLoading}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-bold text-[11px] transition cursor-pointer"
                              >
                                Skip
                              </button>
                            )}
                            {apt.queueStatus === 'SKIPPED' && (
                              <button
                                type="button"
                                onClick={() => handleQueueAction('RECALL_PATIENT', apt.id)}
                                disabled={actionLoading}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition cursor-pointer flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Recall</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="p-10 text-center text-slate-400 space-y-2.5">
            <Users className="w-8 h-8 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-600 text-xs">No serials found for this date</p>
            <button
              type="button"
              onClick={() => {
                setShowWalkIn(true);
                setTimeout(() => nameInputRef.current?.focus(), 80);
              }}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition cursor-pointer"
            >
              + Add New Serial
            </button>
          </div>
        )}
      </div>

      {/* POS THERMAL TOKEN MODAL */}
      {printToken && (
        <PosThermalTokenModal
          token={{
            ...printToken,
            fee: printToken.fee ?? doctorInfo?.consultationFee,
          }}
          doctor={{
            ...(doctorInfo || {}),
            name: doctorName || doctorInfo?.name,
          }}
          autoPrint={printToken?.isAutoPrint ?? false}
          onClose={() => setPrintToken(null)}
        />
      )}
    </div>
  );
}
