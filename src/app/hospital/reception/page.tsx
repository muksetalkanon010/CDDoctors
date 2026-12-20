'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';

const PosThermalTokenModal = dynamic(() => import('@/components/PosThermalTokenModal'), {
  ssr: false,
});
import { 
  Building2, 
  Users, 
  Clock, 
  Phone, 
  Printer, 
  Tv, 
  Search, 
  Plus, 
  CheckCircle2, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Calendar, 
  Filter, 
  ChevronDown, 
  ChevronLeft,
  RefreshCw, 
  AlertCircle, 
  Sparkles, 
  ArrowRight, 
  X, 
  Check, 
  Receipt, 
  UserCheck, 
  Stethoscope, 
  DollarSign,
  Menu,
  ZoomIn,
  Bell,
  SkipForward
} from 'lucide-react';

function formatSerial(serial: number | string | null | undefined): string {
  if (!serial && serial !== 0) return '01';
  const num = parseInt(serial.toString().replace(/[^0-9]/g, ''), 10);
  if (isNaN(num)) return String(serial);
  return num < 10 ? `0${num}` : `${num}`;
}

// Clean Web Audio Calling Chime
function playCallingChime() {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
    gain1.gain.setValueAtTime(0.35, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.6);

    setTimeout(() => {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      gain2.gain.setValueAtTime(0.4, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(ctx.currentTime);
      osc2.stop(ctx.currentTime + 0.9);
    }, 190);
  } catch (e) {
    console.log('Audio not supported');
  }
}

function HospitalReceptionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get('hospitalSlug') || searchParams.get('slug') || '';
  const initialId = searchParams.get('hospitalId') || '';
  const initialDoctorId = searchParams.get('doctorId') || '';

  // Main State
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(initialId);
  const [selectedHospitalSlug, setSelectedHospitalSlug] = useState<string>(initialSlug);
  const resolvedHospitalIdRef = useRef<string>(initialId);
  const [currentHospital, setCurrentHospital] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [overallStats, setOverallStats] = useState<any>({
    totalToday: 0,
    waitingToday: 0,
    callingToday: 0,
    inConsultationToday: 0,
    completedToday: 0,
    totalRevenueToday: 0,
    totalDoctors: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<string>(initialDoctorId || 'ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);

  // Lightbox Modal
  const [lightboxImage, setLightboxImage] = useState<{ url: string; name: string } | null>(null);

  // Rapid Walk-in Booking Modal State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingDoctorId, setBookingDoctorId] = useState<string>('');
  const [bookingPatientName, setBookingPatientName] = useState('');
  const [bookingPatientPhone, setBookingPatientPhone] = useState('');
  const [bookingPatientAge, setBookingPatientAge] = useState('32');
  const [bookingPatientGender, setBookingPatientGender] = useState('Male');
  const [isDoctorDropdownOpen, setIsDoctorDropdownOpen] = useState(false);
  const [isGenderDropdownOpen, setIsGenderDropdownOpen] = useState(false);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const doctorDropdownRef = useRef<HTMLDivElement>(null);
  const genderDropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (doctorDropdownRef.current && !doctorDropdownRef.current.contains(e.target as Node)) {
        setIsDoctorDropdownOpen(false);
      }
      if (genderDropdownRef.current && !genderDropdownRef.current.contains(e.target as Node)) {
        setIsGenderDropdownOpen(false);
      }
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setIsStatusDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [bookingIsWalkIn, setBookingIsWalkIn] = useState(true);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [autoPrintToken, setAutoPrintToken] = useState(true);

  // POS Thermal Token Print Modal State
  const [printToken, setPrintToken] = useState<any>(null);
  const [printDoctor, setPrintDoctor] = useState<any>(null);

  // Daily Summary Report Modal State
  const [showReportModal, setShowReportModal] = useState(false);
  const [dailyReportData, setDailyReportData] = useState<any>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const doctorsCountRef = useRef(0);
  doctorsCountRef.current = doctors.length;

  // Cache key helper for instant zero-lag rendering
  const getCacheKey = (hId?: string, dt?: string) =>
    `cddoctors_reception_${hId || initialId || 'default'}_${dt || selectedDate}`;

  // Instant SWR cache initialization on mount
  useEffect(() => {
    try {
      const key = getCacheKey(selectedHospitalId, selectedDate);
      const cached = sessionStorage.getItem(key);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.doctors && parsed.doctors.length > 0) {
          setCurrentHospital(parsed.hospital);
          setDoctors(parsed.doctors);
          setOverallStats(parsed.overallStats || {});
          setLoading(false);
        }
      }
    } catch {}
  }, []);

  // Fetch Queue & Doctor Data (with SWR Background Sync)
  const fetchQueue = useCallback(async (isManual = false, silent = false) => {
    if (isManual) setRefreshing(true);
    else if (!silent && doctorsCountRef.current === 0) setLoading(true);

    try {
      let url = `/api/hospital/reception/queue?date=${selectedDate}`;
      const targetId = selectedHospitalId || initialId || resolvedHospitalIdRef.current;
      if (targetId) url += `&hospitalId=${targetId}`;
      else if (selectedHospitalSlug) url += `&hospitalSlug=${selectedHospitalSlug}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setCurrentHospital(data.hospital);
        setDoctors(data.doctors || []);
        setOverallStats(data.overallStats || {});
        if (data.hospital?.id) {
          resolvedHospitalIdRef.current = data.hospital.id;
        }

        // Cache for instant next load
        try {
          const key = getCacheKey(targetId || data.hospital?.id, selectedDate);
          sessionStorage.setItem(
            key,
            JSON.stringify({
              hospital: data.hospital,
              doctors: data.doctors,
              overallStats: data.overallStats,
            })
          );
        } catch {}
      }
    } catch (err) {
      console.error('Failed to load queue:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDate, selectedHospitalId, selectedHospitalSlug, initialId]);

  useEffect(() => {
    // Initial fetch (silent if cache already loaded)
    fetchQueue(false, doctorsCountRef.current > 0);
    const interval = setInterval(() => {
      fetchQueue(false, true);
    }, 12000);
    return () => clearInterval(interval);
  }, [fetchQueue]);

  // Handle Hospital Switch
  const handleHospitalChange = (id: string) => {
    setSelectedHospitalId(id);
    setSelectedHospitalSlug('');
    setSelectedDoctorFilter('ALL');
    setLoading(true);
  };

  // Open Quick Booking Modal
  const handleOpenBooking = (docId?: string) => {
    if (docId) {
      setBookingDoctorId(docId);
    } else if (doctors.length > 0 && !bookingDoctorId) {
      setBookingDoctorId(doctors[0].id);
    }
    setBookingPatientName('');
    setBookingPatientPhone('');
    setBookingError('');
    setBookingSuccess('');
    setShowBookingModal(true);
  };

  // Submit Fast Booking (Phone is optional; optimistic UI update for instant feel)
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingDoctorId || !bookingPatientName.trim()) {
      setBookingError('Please select a Doctor and enter Patient Name.');
      return;
    }

    setBookingSubmitting(true);
    setBookingError('');

    try {
      const res = await fetch('/api/hospital/reception/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId: currentHospital?.id,
          doctorId: bookingDoctorId,
          patientName: bookingPatientName.trim(),
          patientPhone: bookingPatientPhone.trim(),
          patientAge: bookingPatientAge,
          patientGender: bookingPatientGender,
          appointmentDate: selectedDate,
          isWalkIn: bookingIsWalkIn,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to complete booking.');
      }

      if (soundEnabled) playCallingChime();

      if (data.appointment) {
        // Optimistically update queue immediately
        setDoctors((prev) =>
          prev.map((d) => {
            if (d.id !== bookingDoctorId) return d;
            const nextAppts = [...(d.appointments || []), data.appointment];
            return {
              ...d,
              appointments: nextAppts,
              stats: {
                ...(d.stats || {}),
                total: (d.stats?.total || 0) + 1,
                waiting: (d.stats?.waiting || 0) + 1,
              },
            };
          })
        );
      }

      if (autoPrintToken && data.appointment && data.doctor) {
        setPrintToken({
          serialNumber: data.appointment.serialNumber,
          appointmentCode: data.appointment.appointmentCode,
          patientName: data.appointment.patientName,
          patientPhone: data.appointment.patientPhone,
          patientAge: data.appointment.patientAge,
          patientGender: data.appointment.patientGender,
          appointmentDate: data.appointment.appointmentDate,
          timeSlot: data.appointment.timeSlot,
          estimatedTime: data.appointment.estimatedTime,
          fee: data.doctor.consultationFee,
          chamberRoom: data.doctor.chamberRoom,
          chamberName: data.doctor.hospitalName || currentHospital?.name,
          createdAt: data.appointment.createdAt,
          isWalkIn: data.appointment.isWalkIn,
        });
        setPrintDoctor({
          name: data.doctor.name,
          specialization: data.doctor.specialization,
          degrees: data.doctor.degrees,
          consultationFee: data.doctor.consultationFee,
          chamberRoom: data.doctor.chamberRoom,
          hospitalName: data.doctor.hospitalName || currentHospital?.name,
          hospitalAddress: data.doctor.hospitalAddress || currentHospital?.address,
        });
      }

      setBookingPatientName('');
      setBookingPatientPhone('');
      setBookingSuccess('');
      setShowBookingModal(false);
      fetchQueue();
    } catch (err: any) {
      setBookingError(err.message);
    } finally {
      setBookingSubmitting(false);
    }
  };

  // Change Appointment Queue Status (Optimistic instant update)
  const handleUpdateStatus = async (appointmentId: string, newStatus: string) => {
    try {
      if (newStatus === 'CALLING' && soundEnabled) {
        playCallingChime();
      }

      setDoctors((prev) =>
        prev.map((d) => {
          const hasTarget = (d.appointments || []).some((a: any) => a.id === appointmentId);
          if (!hasTarget) return d;
          return {
            ...d,
            appointments: (d.appointments || []).map((a: any) => {
              if (a.id === appointmentId) {
                return { ...a, queueStatus: newStatus };
              }
              if (
                newStatus === 'CALLING' &&
                (a.queueStatus === 'CALLING' || a.queueStatus === 'IN_CONSULTATION')
              ) {
                return { ...a, queueStatus: 'COMPLETED' };
              }
              return a;
            }),
          };
        })
      );

      const res = await fetch('/api/hospital/reception/queue', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId, queueStatus: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        fetchQueue();
      }
    } catch (e) {
      console.error('Failed to update status:', e);
    }
  };

  // Call Next Patient for a Doctor
  const handleCallNextDoctor = async (doc: any) => {
    const nextWaiting = (doc.appointments || []).find((a: any) => a.queueStatus === 'WAITING');
    if (!nextWaiting) {
      alert(`No waiting patients for ${doc.name}.`);
      return;
    }
    handleUpdateStatus(nextWaiting.id, 'CALLING');
  };

  // Open POS Print Slip for an existing appointment
  const handlePrintExisting = (appt: any, doc: any) => {
    setPrintToken({
      serialNumber: appt.serialNumber,
      appointmentCode: appt.appointmentCode,
      patientName: appt.patientName,
      patientPhone: appt.patientPhone,
      patientAge: appt.patientAge,
      patientGender: appt.patientGender,
      appointmentDate: appt.appointmentDate,
      timeSlot: appt.timeSlot,
      estimatedTime: appt.estimatedTime,
      fee: doc?.consultationFee,
      chamberRoom: doc?.chamberRoom,
      chamberName: currentHospital?.name,
      createdAt: appt.createdAt,
      isWalkIn: appt.isWalkIn,
    });
    setPrintDoctor({
      name: doc?.name || '',
      specialization: doc?.specialization,
      degrees: doc?.degrees,
      consultationFee: doc?.consultationFee,
      chamberRoom: doc?.chamberRoom,
      hospitalName: currentHospital?.name,
      hospitalAddress: currentHospital?.address,
    });
  };

  // Fetch End-of-Day Report
  const handleOpenReport = async () => {
    if (!currentHospital?.id) return;
    setShowOptionsMenu(false);
    setShowReportModal(true);
    setReportLoading(true);
    try {
      const res = await fetch(`/api/hospital/reception/daily-report?hospitalId=${currentHospital.id}&date=${selectedDate}`);
      const data = await res.json();
      if (data.success) {
        setDailyReportData(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setReportLoading(false);
    }
  };

  // Flattened and Filtered Appointments List
  const allFilteredAppointments = doctors
    .filter((d) => selectedDoctorFilter === 'ALL' || d.id === selectedDoctorFilter)
    .flatMap((d) => (d.appointments || []).map((a: any) => ({ ...a, doctor: d })))
    .filter((a) => selectedStatusFilter === 'ALL' || a.queueStatus === selectedStatusFilter)
    .filter((a) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        a.patientName.toLowerCase().includes(q) ||
        a.patientPhone.includes(q) ||
        a.serialNumber.toString().includes(q) ||
        a.doctor.name.toLowerCase().includes(q)
      );
    });

  const selectedDoctorObj = doctors.find((d) => d.id === selectedDoctorFilter);

  return (
    <div className="min-h-screen bg-[#F4F5F7] pb-28 select-none">
      
      {/* ========================================================================= */}
      {/* 🌟 1. EXACT NATIVE BLUE HEADER BAR (Matching Doctor Page)                */}
      {/* ========================================================================= */}
      <div className="sticky top-0 z-50 select-none w-full bg-[#649DD3] rounded-b-[18px] sm:rounded-b-[20px] shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto pt-3 pb-3 px-4 sm:px-6">
          <div className="flex items-center justify-between">
            
            {/* Back Button */}
            <button
              type="button"
              onClick={() => router.push(selectedHospitalId ? `/hospital/dashboard?hospitalId=${selectedHospitalId}` : '/hospital/dashboard')}
              className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white flex items-center justify-center backdrop-blur-md transition-all duration-200 active:scale-90 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
              aria-label="Go Back"
              title="Back to Dashboard"
            >
              <ChevronLeft className="w-4 h-4 text-white" />
            </button>

            {/* Centered Page Title */}
            <div className="text-center min-w-0 px-2 flex-1">
              <h1 className="text-[17px] sm:text-[18.5px] font-bold text-white tracking-wide truncate">
                OPD Reception Desk
              </h1>
            </div>

            {/* Right: Options Menu Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
                aria-label="Options"
                title="Options Menu"
              >
                <Menu className="w-4 h-4 text-white" />
              </button>

              {/* Dropdown Menu for TV & Reports */}
              {showOptionsMenu && (
                <div
                  className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-3.5 py-1.5 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Quick Tools
                  </div>
                  
                  <Link
                    href={`/hospital/tv-display?hospitalId=${selectedHospitalId || currentHospital?.id}`}
                    target="_blank"
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Tv className="w-4 h-4 text-amber-500" />
                    <span>Lobby TV Display</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleOpenReport}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    <span>Daily Financial Report</span>
                  </button>

                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <Link
                      href={selectedHospitalId ? `/hospital/dashboard?hospitalId=${selectedHospitalId}` : '/hospital/dashboard'}
                      onClick={() => setShowOptionsMenu(false)}
                      className="w-full px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Hospital Dashboard</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🌟 2. MAIN CONTAINER & CONTROLS STRIP                                     */}
      {/* ========================================================================= */}
      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-5 space-y-4 sm:space-y-5">
        
        {/* ========================================================================= */}
        {/* 🌟 2. UNIFIED ULTRA-CLEAN & BALANCED RECEPTION CONTROL CARD               */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3.5">
          
          {/* Row 1: Streamlined Controls (Date Selector + Sound + Refresh + Add Serial) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            
            {/* Left: Date Picker Pill */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200/90 bg-slate-50/90 hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs flex-1 min-w-[155px] sm:flex-initial sm:min-w-[180px]">
              <Calendar className="w-4 h-4 text-sky-600 shrink-0" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-700 focus:outline-none cursor-pointer w-full"
              />
            </div>

            {/* Right: Audio, Refresh & Primary Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? 'Calling sound is ON' : 'Calling sound is MUTED'}
                className={`p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer shadow-2xs ${
                  soundEnabled
                    ? 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
                    : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => fetchQueue(true)}
                disabled={refreshing}
                title="Refresh Queue"
                className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-sky-600' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => handleOpenBooking()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add Serial</span>
              </button>
            </div>

          </div>

          {/* Row 3: Hairline Divider + Ultra-Clean 4-KPI Row */}
          <div className="pt-3.5 border-t border-slate-100 grid grid-cols-4 divide-x divide-slate-100 text-center">
            
            <div className="px-1 sm:px-2">
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
                Total
              </span>
              <span className="text-lg sm:text-2xl font-black text-slate-900 mt-1 block leading-none">
                {overallStats.totalToday}
              </span>
            </div>

            <div className="px-1 sm:px-2">
              <span className="text-[10px] sm:text-[11px] font-bold text-amber-600 block uppercase tracking-wider">
                Waiting
              </span>
              <span className="text-lg sm:text-2xl font-black text-amber-600 mt-1 block leading-none">
                {overallStats.waitingToday}
              </span>
            </div>

            <div className="px-1 sm:px-2">
              <span className="text-[10px] sm:text-[11px] font-bold text-sky-600 block uppercase tracking-wider">
                Calling
              </span>
              <span className="text-lg sm:text-2xl font-black text-sky-600 mt-1 block leading-none">
                {overallStats.inConsultationToday + overallStats.callingToday}
              </span>
            </div>

            <div className="px-1 sm:px-2">
              <span className="text-[10px] sm:text-[11px] font-bold text-emerald-600 block uppercase tracking-wider">
                Completed
              </span>
              <span className="text-lg sm:text-2xl font-black text-emerald-600 mt-1 block leading-none">
                {overallStats.completedToday}
              </span>
            </div>

          </div>

        </div>

        {/* ========================================================================= */}
        {/* 🌟 4. DOCTORS LIVE CHAMBER SECTION (Clean Doctor Profile Card Standard)   */}
        {/* ========================================================================= */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                Live Doctor Chambers
              </h2>
              <span className="text-xs font-bold px-2.5 py-0.5 bg-sky-50 text-sky-700 border border-sky-200/80 rounded-full">
                {doctors.length} Doctors
              </span>
            </div>
            <span className="text-xs font-bold text-slate-400 hidden sm:inline-block">
              Manage queues, call next patient, or issue walk-in serials
            </span>
          </div>

          {loading && doctors.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 sm:gap-5 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3.5"
                >
                  <div className="flex gap-3.5 items-start">
                    <div className="w-[100px] h-[100px] rounded-2xl bg-slate-200/80 shrink-0" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-4 bg-slate-200 rounded-md w-3/4" />
                      <div className="h-3 bg-slate-100 rounded-md w-1/2" />
                      <div className="h-3 bg-sky-100 rounded-md w-2/3" />
                      <div className="flex gap-2 pt-1">
                        <div className="h-5 bg-slate-100 rounded-lg w-16" />
                        <div className="h-5 bg-emerald-100 rounded-lg w-16" />
                      </div>
                    </div>
                  </div>
                  <div className="h-10 bg-slate-100 rounded-2xl" />
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-9 bg-slate-100 rounded-xl" />
                    <div className="h-9 bg-slate-100 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          ) : doctors.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 font-bold text-xs">
              No active doctors found for this hospital.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 sm:gap-5">
              {doctors.map((doc) => {
                const isFiltered = selectedDoctorFilter === doc.id;
                const isFemale = doc.name && /(parveen|parvin|sultana|begum|akter|yasmin|fatema|fahmida|rehana|tahmina|nazma|shamim|shamima|rumana)/i.test(doc.name);
                const fallbackPhoto = isFemale
                  ? 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=500&auto=format&fit=crop&q=80'
                  : 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=500&auto=format&fit=crop&q=80';
                const docPhoto = doc.photoUrl || fallbackPhoto;

                return (
                  <div
                    key={doc.id}
                    className={`card-nuvica flex flex-col justify-between bg-white p-4 sm:p-5 rounded-3xl border transition-all duration-300 space-y-3.5 shadow-xs hover:shadow-md ${
                      isFiltered ? 'border-sky-500 ring-2 ring-sky-100' : 'border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    {/* Top: 1:1 Photo on Left + Credentials on Right */}
                    <div className="flex gap-3.5 sm:gap-4 items-start">
                      
                      {/* 1:1 Square Doctor Photo */}
                      <div
                        onClick={() => setLightboxImage({ url: docPhoto, name: doc.name })}
                        className="relative aspect-square w-[95px] xs:w-[105px] sm:w-[115px] shrink-0 rounded-2xl overflow-hidden shadow-xs border-2 border-white bg-slate-100 cursor-pointer group/photo hover:ring-2 hover:ring-sky-400 hover:shadow-md transition-all duration-300"
                        title="Click to zoom photo"
                      >
                        <img
                          src={docPhoto}
                          alt={doc.name}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = fallbackPhoto;
                          }}
                          className="w-full h-full object-cover object-top group-hover/photo:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-6 h-6 rounded-full bg-white/90 text-sky-700 flex items-center justify-center shadow-md">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>

                      {/* Right: Credentials */}
                      <div className="flex-1 min-w-0 space-y-1">
                        
                        {/* Doctor Name & Verified Badge */}
                        <div className="flex items-start gap-1.5">
                          <h3 className="font-black text-sm sm:text-base text-nuvicaNavy-950 leading-snug truncate">
                            {doc.name}
                          </h3>
                          <OfficialVerifiedBadge size={16} />
                        </div>

                        {/* Degrees */}
                        <p className="text-[11px] sm:text-xs text-slate-400 font-medium line-clamp-1">
                          {doc.degrees || 'MBBS, Specialist'}
                        </p>

                        {/* Specialization */}
                        <p className="text-xs sm:text-[13px] font-black text-sky-700 leading-snug line-clamp-1">
                          {doc.specialization}
                        </p>

                        {/* Minimal Room & Fee Line (No pill boxes) */}
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 pt-0.5 truncate">
                          <span className="truncate">{doc.chamberRoom || 'Room 101'}</span>
                          <span>•</span>
                          <span className="text-slate-700 font-bold">৳ {doc.consultationFee || 700}</span>
                        </div>

                      </div>

                    </div>

                    {/* Middle: Sleek, Minimal Single-Line Status Strip */}
                    {doc.runningSerial ? (
                      <div className="px-3.5 py-2 rounded-2xl bg-sky-50/70 border border-sky-200/70 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0" />
                          <span className="text-xs font-extrabold text-nuvicaNavy-950">
                            Calling Serial #{formatSerial(doc.runningSerial)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedDoctorFilter(isFiltered ? 'ALL' : doc.id)}
                          className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                        >
                          {doc.stats?.waiting || 0} Waiting →
                        </button>
                      </div>
                    ) : (
                      <div className="px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                          <span className="font-semibold text-slate-500 text-[11.5px]">
                            No Active Call
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedDoctorFilter(isFiltered ? 'ALL' : doc.id)}
                          className={`text-[11px] font-bold transition-colors cursor-pointer ${
                            isFiltered ? 'text-sky-700 underline font-black' : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {isFiltered ? 'Showing Queue' : `${doc.stats?.waiting || 0} Waiting`}
                        </button>
                      </div>
                    )}

                    {/* Bottom: Exactly 2 Balanced Primary Action Buttons */}
                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                      
                      {/* Button 1: Add Serial */}
                      <button
                        type="button"
                        onClick={() => handleOpenBooking(doc.id)}
                        className="py-2.5 px-3 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                        title="Book a new serial for this doctor"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Add Serial</span>
                      </button>

                      {/* Button 2: Call Next */}
                      <button
                        type="button"
                        onClick={() => handleCallNextDoctor(doc)}
                        className="py-2.5 px-3 rounded-2xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-900 border border-slate-200/80 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                        title="Call the next waiting patient"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>Call Next</span>
                      </button>

                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ========================================================================= */}
        {/* 🌟 5. LIVE PATIENT QUEUE TABLE & MANAGEMENT SECTION                      */}
        {/* ========================================================================= */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-4">
          
          {/* Header & Filter Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center font-bold shadow-2xs">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>Live Patient Queue</span>
                  {selectedDoctorFilter !== 'ALL' && selectedDoctorObj && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-sky-100 text-sky-800 text-[11px] rounded-full font-bold">
                      {selectedDoctorObj.name}
                      <button
                        type="button"
                        onClick={() => setSelectedDoctorFilter('ALL')}
                        className="hover:text-rose-600"
                        title="Clear filter"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </h3>
                <p className="text-xs font-bold text-slate-400">
                  {selectedDoctorFilter === 'ALL'
                    ? 'All doctors combined queue'
                    : `Active queue for ${selectedDoctorObj?.name}`}
                </p>
              </div>
            </div>

            {/* Filter controls row */}
            <div className="flex items-center gap-2 flex-wrap">
              
              {/* Search bar */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Patient name or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 w-44 sm:w-56 transition-all"
                />
              </div>

              {/* Status filter custom animated dropdown */}
              <div className="relative" ref={statusDropdownRef}>
                {(() => {
                  const statusOptions = [
                    { value: 'ALL', label: `All Status (${allFilteredAppointments.length})` },
                    { value: 'WAITING', label: 'Waiting' },
                    { value: 'CALLING', label: 'Calling' },
                    { value: 'IN_CONSULTATION', label: 'In Consultation' },
                    { value: 'COMPLETED', label: 'Completed' },
                    { value: 'SKIPPED', label: 'Skipped' },
                  ];
                  const activeOption = statusOptions.find((o) => o.value === selectedStatusFilter) || statusOptions[0];
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsStatusDropdownOpen((prev) => !prev)}
                        className={`inline-flex items-center justify-between gap-2 py-1.5 px-3 text-xs font-bold rounded-xl border transition-all duration-200 cursor-pointer min-w-[140px] ${
                          isStatusDropdownOpen
                            ? 'bg-white border-sky-500 ring-2 ring-sky-500/20 text-slate-900'
                            : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="truncate">{activeOption.label}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isStatusDropdownOpen ? 'rotate-180 text-sky-600' : 'text-slate-400'
                          }`}
                        />
                      </button>

                      <div
                        className={`absolute right-0 top-full mt-1.5 w-48 z-50 grid transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] origin-top ${
                          isStatusDropdownOpen
                            ? 'grid-rows-[1fr] opacity-100 translate-y-0 scale-100 pointer-events-auto'
                            : 'grid-rows-[0fr] opacity-0 -translate-y-1.5 scale-[0.98] pointer-events-none'
                        }`}
                      >
                        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-xl">
                          <div className="p-1.5 space-y-0.5">
                            {statusOptions.map((opt) => {
                              const isSelected = selectedStatusFilter === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    setSelectedStatusFilter(opt.value);
                                    setIsStatusDropdownOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-sky-600 text-white shadow-xs'
                                      : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
                                  }`}
                                >
                                  <span>{opt.label}</span>
                                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-white" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

            </div>

          </div>

          {/* Queue List (Mobile-First Cards + Desktop Table, Zero Horizontal Scroll) */}
          <div>
            {loading && doctors.length === 0 ? (
              <div className="py-6 space-y-2 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-slate-100 rounded-2xl w-full" />
                ))}
              </div>
            ) : allFilteredAppointments.length === 0 ? (
              <div className="py-12 text-center text-slate-400 font-bold text-xs space-y-2">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
                <p>No patient appointments found for this selection.</p>
                <button
                  type="button"
                  onClick={() => handleOpenBooking()}
                  className="px-3.5 py-1.5 bg-sky-50 text-sky-700 rounded-xl text-xs font-bold border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                >
                  + Add New Patient Serial
                </button>
              </div>
            ) : (
              <>
                {/* Mobile Card View (Zero Horizontal Scroll, Direct Thumb Actions) */}
                <div className="md:hidden space-y-2.5">
                  {allFilteredAppointments.map((appt) => {
                    const isCalling = appt.queueStatus === 'CALLING';
                    const isInConsultation = appt.queueStatus === 'IN_CONSULTATION';
                    const isCompleted = appt.queueStatus === 'COMPLETED';
                    const isSkipped = appt.queueStatus === 'SKIPPED';

                    return (
                      <div
                        key={appt.id}
                        className={`p-3.5 rounded-2xl border transition-colors space-y-3 ${
                          isCalling || isInConsultation
                            ? 'bg-sky-50/40 border-sky-200'
                            : 'bg-white border-slate-200/80'
                        }`}
                      >
                        {/* Top Row: Serial, Patient Info & Status */}
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ${
                                isCalling || isInConsultation
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {formatSerial(appt.serialNumber)}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 text-sm truncate">
                                {appt.patientName}
                              </div>
                              <div className="text-[11px] text-slate-500 font-medium truncate">
                                {appt.patientPhone || 'Walk-in'} • {appt.estimatedTime || appt.timeSlot}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isCalling ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">
                                Calling
                              </span>
                            ) : isInConsultation ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">
                                In Chamber
                              </span>
                            ) : isCompleted ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                                Completed
                              </span>
                            ) : isSkipped ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700">
                                Skipped
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                                Waiting
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Bottom Row: Direct Thumb-Friendly Action Buttons */}
                        <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                          {isCalling || isInConsultation ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                                className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-98 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Complete</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'SKIPPED')}
                                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                              >
                                <SkipForward className="w-3.5 h-3.5" />
                                <span>Skip</span>
                              </button>
                            </>
                          ) : isSkipped ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'WAITING')}
                                className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-98 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'CALLING')}
                                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Call</span>
                              </button>
                            </>
                          ) : isCompleted ? (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(appt.id, 'CALLING')}
                              className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-sky-50 active:scale-98 text-slate-700 hover:text-sky-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Recall</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'CALLING')}
                                className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-98 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Call</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'SKIPPED')}
                                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                              >
                                <SkipForward className="w-3.5 h-3.5" />
                                <span>Skip</span>
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => handlePrintExisting(appt, appt.doctor)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer shrink-0"
                            title="Print Token"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-3">Serial</th>
                    <th className="py-3 px-3">Patient Details</th>
                    <th className="py-3 px-3">Doctor & Room</th>
                    <th className="py-3 px-3">Time & Type</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {allFilteredAppointments.map((appt) => {
                    const isCalling = appt.queueStatus === 'CALLING';
                    const isInConsultation = appt.queueStatus === 'IN_CONSULTATION';
                    const isCompleted = appt.queueStatus === 'COMPLETED';

                    return (
                      <tr
                        key={appt.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        {/* Serial */}
                        <td className="py-3.5 px-3">
                          <span
                            className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-sm shadow-2xs ${
                              isCalling || isInConsultation
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {formatSerial(appt.serialNumber)}
                          </span>
                        </td>

                        {/* Patient info */}
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900 text-xs sm:text-sm">
                            {appt.patientName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                            {appt.patientPhone ? (
                              <>
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{appt.patientPhone}</span>
                              </>
                            ) : (
                              <span className="text-slate-400">Walk-in Patient</span>
                            )}
                            {appt.patientAge && <span>• {appt.patientAge} yrs</span>}
                          </div>
                        </td>

                        {/* Doctor info */}
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900 line-clamp-1">
                            {appt.doctor?.name}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500">
                            {appt.doctor?.chamberRoom || 'Room 101'}
                          </div>
                        </td>

                        {/* Time & type */}
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-700">
                            {appt.estimatedTime || appt.timeSlot}
                          </div>
                          <span className="text-[11px] font-medium text-slate-400 block mt-0.5">
                            {appt.isWalkIn ? 'Walk-in' : 'Online Booking'}
                          </span>
                        </td>

                        {/* Status Badge */}
                        <td className="py-3.5 px-3">
                          {isCalling ? (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-flex items-center gap-1">
                              <Volume2 className="w-3 h-3" /> Calling
                            </span>
                          ) : isInConsultation ? (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-flex items-center gap-1">
                              <Stethoscope className="w-3 h-3" /> In Consultation
                            </span>
                          ) : isCompleted ? (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-sky-600" /> Completed
                            </span>
                          ) : appt.queueStatus === 'SKIPPED' ? (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                              Skipped
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-50 text-slate-600 border border-slate-200">
                              Waiting
                            </span>
                          )}
                        </td>

                        {/* Action buttons */}
                        <td className="py-3.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            
                            {/* Call Button */}
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(appt.id, 'CALLING')}
                              title="Call patient"
                              className="p-1.5 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-sky-700 border border-slate-200/80 transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>

                            {/* In Consultation Button */}
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(appt.id, 'IN_CONSULTATION')}
                              title="Entered Chamber"
                              className="p-1.5 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-sky-700 border border-slate-200/80 transition-colors cursor-pointer"
                            >
                              <Stethoscope className="w-3.5 h-3.5" />
                            </button>

                            {/* Complete Button */}
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(appt.id, 'COMPLETED')}
                              title="Mark Completed"
                              className="p-1.5 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-sky-700 border border-slate-200/80 transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>

                            {/* Skip (Absent) or Restore to Waiting (Priority by Serial) */}
                            {appt.queueStatus === 'SKIPPED' ? (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'WAITING')}
                                title="Restore to Waiting (Priority by Serial)"
                                className="p-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            ) : (appt.queueStatus === 'CALLING' || appt.queueStatus === 'WAITING') ? (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(appt.id, 'SKIPPED')}
                                title="Skip (Patient Absent)"
                                className="p-1.5 rounded-xl bg-slate-50 hover:bg-amber-50 text-slate-500 hover:text-amber-700 border border-slate-200/80 transition-colors cursor-pointer"
                              >
                                <SkipForward className="w-3.5 h-3.5" />
                              </button>
                            ) : null}

                            {/* Print Slip Button */}
                            <button
                              type="button"
                              onClick={() => handlePrintExisting(appt, appt.doctor)}
                              title="Print Thermal Token Slip"
                              className="p-1.5 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-sky-700 border border-slate-200/80 transition-colors cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                          </div>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
                </div>
              </>
            )}
          </div>

        </section>

      </main>

      {/* ========================================================================= */}
      {/* 🌟 6. LIGHTBOX PHOTO ZOOM MODAL                                           */}
      {/* ========================================================================= */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-sm w-full bg-white rounded-3xl overflow-hidden shadow-2xl p-3 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pt-1">
              <span className="font-bold text-sm text-slate-900">{lightboxImage.name}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-square w-full rounded-2xl overflow-hidden bg-slate-100">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🌟 7. RAPID WALK-IN BOOKING MODAL                                         */}
      {/* ========================================================================= */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-sky-600 to-sky-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <Plus className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-base font-bold">New Patient Serial</h3>
                  <p className="text-xs text-sky-100 font-medium">Counter & Walk-in Entry</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleBookingSubmit} className="p-5 space-y-4">
              
              {bookingError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  ⚠️ {bookingError}
                </div>
              )}

              {bookingSuccess && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                  ✅ {bookingSuccess}
                </div>
              )}

              {/* Select Doctor (Custom Professional Animated Dropdown) */}
              <div className="relative" ref={doctorDropdownRef}>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Doctor *
                </label>
                {(() => {
                  const selectedDoc = doctors.find((d) => d.id === bookingDoctorId);
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsDoctorDropdownOpen((prev) => !prev);
                          setIsGenderDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 py-2.5 px-3.5 rounded-2xl border text-left text-xs font-bold transition-all duration-200 cursor-pointer ${
                          isDoctorDropdownOpen
                            ? 'bg-white border-sky-500 ring-2 ring-sky-500/20 text-slate-900'
                            : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="p-1 rounded-lg bg-sky-100 text-sky-700 shrink-0">
                            <Stethoscope className="w-3.5 h-3.5" />
                          </span>
                          <span className={`truncate ${selectedDoc ? 'text-slate-900' : 'text-slate-400 font-medium'}`}>
                            {selectedDoc
                              ? `${selectedDoc.name} — ${selectedDoc.chamberRoom || 'Chamber'} (৳${selectedDoc.consultationFee || 800})`
                              : doctors.length === 0
                                ? 'No doctors available in this hospital'
                                : 'Select a doctor...'}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isDoctorDropdownOpen ? 'rotate-180 text-sky-600' : 'text-slate-400'
                          }`}
                        />
                      </button>

                      {/* Smooth Expand / Minimize Popover */}
                      <div
                        className={`absolute left-0 right-0 top-full mt-1.5 z-50 grid transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] origin-top ${
                          isDoctorDropdownOpen
                            ? 'grid-rows-[1fr] opacity-100 translate-y-0 scale-100 pointer-events-auto'
                            : 'grid-rows-[0fr] opacity-0 -translate-y-1.5 scale-[0.98] pointer-events-none'
                        }`}
                      >
                        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-xl">
                          <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
                            {doctors.length === 0 ? (
                              <div className="px-3 py-3 text-xs text-slate-400 font-medium text-center">
                                No active doctors found.
                              </div>
                            ) : (
                              doctors.map((d) => {
                                const isSelected = d.id === bookingDoctorId;
                                return (
                                  <button
                                    key={d.id}
                                    type="button"
                                    onClick={() => {
                                      setBookingDoctorId(d.id);
                                      setIsDoctorDropdownOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-sky-600 text-white shadow-xs'
                                        : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="truncate font-extrabold">{d.name}</div>
                                      <div className={`text-[10.5px] truncate ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                                        {d.chamberRoom || 'Chamber'} • Fee: ৳{d.consultationFee || 800}
                                      </div>
                                    </div>
                                    {isSelected && <Check className="w-4 h-4 shrink-0 text-white" />}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Patient Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Patient Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={bookingPatientName}
                  onChange={(e) => setBookingPatientName(e.target.value)}
                  autoFocus
                  className="w-full py-2.5 px-3 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Patient Phone (Optional) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number <span className="text-slate-400 font-medium">(Optional)</span>
                </label>
                <input
                  type="tel"
                  placeholder="017xxxxxxxx (Optional)"
                  value={bookingPatientPhone}
                  onChange={(e) => setBookingPatientPhone(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Age & Gender */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    placeholder="30"
                    value={bookingPatientAge}
                    onChange={(e) => setBookingPatientAge(e.target.value)}
                    className="w-full py-2.5 px-3 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="relative" ref={genderDropdownRef}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Gender
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsGenderDropdownOpen((prev) => !prev);
                      setIsDoctorDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 py-2.5 px-3.5 rounded-2xl border text-xs font-bold transition-all duration-200 cursor-pointer ${
                      isGenderDropdownOpen
                        ? 'bg-white border-sky-500 ring-2 ring-sky-500/20 text-slate-900'
                        : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-900'
                    }`}
                  >
                    <span>{bookingPatientGender}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isGenderDropdownOpen ? 'rotate-180 text-sky-600' : 'text-slate-400'
                      }`}
                    />
                  </button>

                  {/* Smooth Expand / Minimize Popover */}
                  <div
                    className={`absolute left-0 right-0 top-full mt-1.5 z-50 grid transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] origin-top ${
                      isGenderDropdownOpen
                        ? 'grid-rows-[1fr] opacity-100 translate-y-0 scale-100 pointer-events-auto'
                        : 'grid-rows-[0fr] opacity-0 -translate-y-1.5 scale-[0.98] pointer-events-none'
                    }`}
                  >
                    <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-xl">
                      <div className="p-1.5 space-y-0.5">
                        {['Male', 'Female', 'Child', 'Other'].map((g) => {
                          const isSelected = bookingPatientGender === g;
                          return (
                            <button
                              key={g}
                              type="button"
                              onClick={() => {
                                setBookingPatientGender(g);
                                setIsGenderDropdownOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-sky-600 text-white shadow-xs'
                                  : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
                              }`}
                            >
                              <span>{g}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-white" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Walk-in vs Phone toggle & Auto Print toggle */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={bookingIsWalkIn}
                    onChange={(e) => setBookingIsWalkIn(e.target.checked)}
                    className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                  <span>Direct Counter Walk-in</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-sky-700">
                  <input
                    type="checkbox"
                    checked={autoPrintToken}
                    onChange={(e) => setAutoPrintToken(e.target.checked)}
                    className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                  <Printer className="w-3.5 h-3.5" />
                  <span>Auto-Print Slip</span>
                </label>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={bookingSubmitting}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer mt-2 flex items-center justify-center gap-2"
              >
                {bookingSubmitting ? 'Generating Serial...' : 'Confirm Serial ➜'}
              </button>

            </form>

          </div>
        </div>
      )}

      {/* POS Thermal Token Slip Modal */}
      {printToken && printDoctor && (
        <PosThermalTokenModal
          token={printToken}
          doctor={printDoctor}
          hospital={currentHospital}
          onClose={() => {
            setPrintToken(null);
            setPrintDoctor(null);
          }}
          autoPrint={true}
        />
      )}

      {/* Daily Summary Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold">{currentHospital?.name} — Daily Summary Report</h3>
                  <p className="text-xs text-slate-400 font-medium">Date: {selectedDate}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {reportLoading ? (
                <div className="py-12 text-center text-slate-400 font-bold text-xs">
                  Generating summary report...
                </div>
              ) : dailyReportData ? (
                <div className="space-y-4">
                  
                  {/* Summary Bar */}
                  <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 block">Total Patients</span>
                      <span className="text-lg font-black text-slate-900">
                        {dailyReportData.summary?.grandTotalPatients || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 block">Completed</span>
                      <span className="text-lg font-black text-emerald-700">
                        {dailyReportData.summary?.grandCompletedPatients || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 block">Total Revenue</span>
                      <span className="text-lg font-black text-indigo-700">
                        ৳ {dailyReportData.summary?.grandTotalRevenue || 0}
                      </span>
                    </div>
                  </div>

                  {/* Doctor-wise table */}
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-bold text-[11px]">
                        <th className="py-2 px-2">Doctor & Chamber</th>
                        <th className="py-2 px-2 text-center">Total Patients</th>
                        <th className="py-2 px-2 text-center">Completed</th>
                        <th className="py-2 px-2 text-right">Fee</th>
                        <th className="py-2 px-2 text-right">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {(dailyReportData.doctorReports || []).map((doc: any) => (
                        <tr key={doc.doctorId}>
                          <td className="py-2.5 px-2">
                            <div className="font-bold text-slate-900">{doc.name}</div>
                            <div className="text-[10.5px] text-slate-400">{doc.chamberRoom}</div>
                          </td>
                          <td className="py-2.5 px-2 text-center">{doc.totalPatients}</td>
                          <td className="py-2.5 px-2 text-center text-emerald-700">{doc.completedPatients}</td>
                          <td className="py-2.5 px-2 text-right text-slate-600">৳{doc.consultationFee}</td>
                          <td className="py-2.5 px-2 text-right font-black text-indigo-700">৳{doc.totalRevenue}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                </div>
              ) : null}
            </div>

            {/* Modal Footer with Print */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default function HospitalReceptionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs font-bold text-slate-400">Loading OPD Reception Desk...</div>}>
      <HospitalReceptionContent />
    </Suspense>
  );
}
