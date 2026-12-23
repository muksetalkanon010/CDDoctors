'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { 
  Droplet, 
  Search, 
  MapPin, 
  Phone, 
  Heart, 
  UserPlus, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Info,
  Calendar,
  ChevronLeft,
  ChevronRight,
  LogIn,
  X,
  Loader2,
  Lock
} from 'lucide-react';
import DistrictSelectDropdown from '@/components/DistrictSelectDropdown';

interface BloodDonor {
  id: string;
  fullName: string;
  bloodGroup: string;
  age: number;
  gender?: string;
  area: string;
  address: string;
  phone: string;
  availability: 'available' | 'unavailable';
  lastDonationDate?: string;
  note?: string;
}

const BLOOD_GROUPS = ['All', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const CHUADANGA_AREAS = ['All', 'Chuadanga Sadar', 'Alamdanga', 'Damurhuda', 'Jibannagar'];

function toBanglaDigits(str: string | number | null | undefined): string {
  if (str === null || str === undefined) return '';
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(str).replace(/[0-9]/g, (d) => bnDigits[parseInt(d, 10)]);
}

function formatLastDonatedAgo(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (isNaN(parsed.getTime())) return null;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor(
    (todayMidnight.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) return null;
  if (diffDays === 0) return 'Donated today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  const remDays = diffDays % 30;
  return remDays > 0 ? `${months}m ${remDays}d ago` : `${months}m ago`;
}

function WhiteDonationCalendar({
  value,
  disabled,
  onSelectDate,
}: {
  value?: string | null;
  disabled?: boolean;
  onSelectDate: (dateStr: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const initialDate = value ? new Date(`${value}T00:00:00`) : today;
  const [viewYear, setViewYear] = useState(
    isNaN(initialDate.getTime()) ? today.getFullYear() : initialDate.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    isNaN(initialDate.getTime()) ? today.getMonth() : initialDate.getMonth()
  );

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        popRef.current &&
        !popRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleToggleOpen = () => {
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + 8,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - 276)),
      });
    }
    setOpen((prev) => !prev);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const dayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const canGoNext =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth < today.getMonth());

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const formattedDisplay = value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Select Date';

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggleOpen}
        className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white transition cursor-pointer disabled:opacity-50"
      >
        <span>{formattedDisplay}</span>
        <Calendar className="w-3.5 h-3.5 text-rose-500" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popRef}
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            className="fixed z-[99999] w-[264px] bg-white rounded-2xl border border-slate-200 shadow-2xl p-3 text-slate-900 animate-in fade-in zoom-in-95 duration-150 font-bengali"
          >
          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-100">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-extrabold text-slate-900">
              {monthNames[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              disabled={!canGoNext}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {dayLabels.map((d) => (
              <span key={d} className="text-[10px] font-bold text-slate-400">
                {d}
              </span>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <span key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const isFuture = dateStr > todayStr;
              const isSelected = value === dateStr;
              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={isFuture}
                  onClick={() => {
                    onSelectDate(dateStr);
                    setOpen(false);
                  }}
                  className={`h-7 w-7 mx-auto rounded-full text-[11px] font-bold flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-rose-600 text-white shadow-xs'
                      : isFuture
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'text-slate-700 hover:bg-rose-50 hover:text-rose-700 cursor-pointer'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Today */}
          <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onSelectDate('');
                setOpen(false);
              }}
              className="font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectDate(todayStr);
                setOpen(false);
              }}
              className="font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

interface UserSessionInfo {
  name: string;
  email: string;
  phone?: string;
  district?: string;
  isDonor?: boolean;
  donorStatus?: string;
  donorName?: string;
  donorBloodGroup?: string;
  donorAvailability?: 'available' | 'unavailable';
  donorLastDonationDate?: string | null;
  donorCooldownDaysRemaining?: number;
}

export default function BloodDonorDirectoryPage() {
  const router = useRouter();
  const [donors, setDonors] = useState<BloodDonor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState('All');
  const [selectedDistrict, setSelectedDistrict] = useState('সকল জেলা');
  const [selectedArea, setSelectedArea] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [showLoginRequiredModal, setShowLoginRequiredModal] = useState(false);
  const [loginModalReason, setLoginModalReason] = useState<'register' | 'call'>('call');
  const [isClosingLoginModal, setIsClosingLoginModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserSessionInfo | null>(null);
  const [authChecking, setAuthChecking] = useState(false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const closeLoginRequiredModal = () => {
    if (isClosingLoginModal) return;
    setIsClosingLoginModal(true);
    document.body.classList.remove('hide-nav-for-modal');
    document.documentElement.classList.remove('hide-nav-for-modal');
    setTimeout(() => {
      setShowLoginRequiredModal(false);
      setIsClosingLoginModal(false);
    }, 280);
  };

  const handleToggleAvailability = async (newAvailability: 'available' | 'unavailable') => {
    try {
      setTogglingAvailability(true);
      const res = await fetch('/api/blood/toggle-availability', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability: newAvailability }),
      });
      const data = await res.json();
      if (data.success) {
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                donorAvailability: data.availability,
                donorLastDonationDate: data.lastDonationDate,
                donorCooldownDaysRemaining: data.cooldownDaysRemaining || 0,
              }
            : null
        );
        fetchDonors();
      } else {
        alert(data.error || 'Failed to update donor availability.');
      }
    } catch (err) {
      console.error('Failed to toggle availability:', err);
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleUpdateDonationDate = async (dateStr: string) => {
    try {
      setTogglingAvailability(true);
      const res = await fetch('/api/blood/toggle-availability', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lastDonationDate: dateStr }),
      });
      const data = await res.json();
      if (data.success) {
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                donorAvailability: data.availability,
                donorLastDonationDate: data.lastDonationDate,
                donorCooldownDaysRemaining: data.cooldownDaysRemaining || 0,
              }
            : null
        );
        fetchDonors();
      } else {
        alert(data.error || 'Failed to update donation date.');
      }
    } catch (err) {
      console.error('Failed to update donation date:', err);
    } finally {
      setTogglingAvailability(false);
    }
  };

  useEffect(() => {
    let urlDist: string | null = null;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      urlDist = params.get('district');
      if (urlDist) {
        setSelectedDistrict(urlDist);
      }
    }

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setCurrentUser(data.user);
          if (!urlDist && data.user.district) {
            setSelectedDistrict(data.user.district);
          }
          if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('openDonorModal') === 'true' && !data.user.isDonor) {
              setIsRegisterModalOpen(true);
            }
          }
        }
      })
      .catch(() => setCurrentUser(null));
  }, []);

  // Lock body scroll and hide header/navbar when modal is active
  useEffect(() => {
    if (showLoginRequiredModal || isRegisterModalOpen) {
      if (showLoginRequiredModal) setIsClosingLoginModal(false);
      document.body.style.overflow = 'hidden';
      document.body.classList.add('hide-nav-for-modal');
      document.documentElement.classList.add('hide-nav-for-modal');
    } else {
      document.body.style.overflow = 'unset';
      document.body.classList.remove('hide-nav-for-modal');
      document.documentElement.classList.remove('hide-nav-for-modal');
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.body.classList.remove('hide-nav-for-modal');
      document.documentElement.classList.remove('hide-nav-for-modal');
    };
  }, [showLoginRequiredModal, isRegisterModalOpen]);

  const handleRegisterClick = () => {
    router.push('/blood/register');
  };

  const handleCallLockClick = () => {
    setIsClosingLoginModal(false);
    setLoginModalReason('call');
    setShowLoginRequiredModal(true);
  };

  const fetchDonors = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedGroup !== 'All') params.set('bloodGroup', selectedGroup);
      if (selectedDistrict && selectedDistrict !== 'সকল জেলা') params.set('district', selectedDistrict);
      if (selectedArea !== 'All') params.set('area', selectedArea);
      if (searchQuery.trim() !== '') params.set('q', searchQuery.trim());

      const res = await fetch(`/api/blood?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.donors)) {
        const sorted = [...data.donors].sort((a, b) => {
          if (a.availability === b.availability) return 0;
          return a.availability === 'available' ? -1 : 1;
        });
        setDonors(sorted);
      } else {
        setDonors([]);
      }
    } catch (err) {
      console.error('Failed to fetch blood donors:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, [selectedGroup, selectedDistrict, selectedArea]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDonors();
  };

  const handleResetFilters = () => {
    setSelectedGroup('All');
    setSelectedDistrict(currentUser?.district || 'সকল জেলা');
    setSelectedArea('All');
    setSearchQuery('');
  };

  const scrollToFilters = () => {
    const filterElement = document.getElementById('search-filter-section');
    if (filterElement) {
      filterElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-2.5 pb-8 sm:py-8 space-y-8 sm:space-y-10">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-nuvicaNavy-950 via-slate-900 to-rose-950 text-white p-6 sm:p-10 border border-white/15 shadow-2xl">
        {/* Glow Effects & Decorative Watermarks */}
        <div className="absolute -right-10 -top-10 w-72 h-72 bg-rose-600/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -left-10 -bottom-10 w-72 h-72 bg-sky-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute right-12 bottom-6 opacity-10 hidden md:block pointer-events-none transition-all duration-700 hover:scale-105">
          <Droplet className="w-56 h-56 text-rose-500 fill-rose-500" />
        </div>

        <div className="relative z-10 max-w-2xl space-y-5">
          {/* Headline with Gradient Text */}
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight sm:leading-none">
            Find a Blood Donor in{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-rose-300 to-amber-200">
              {selectedDistrict && selectedDistrict !== 'সকল জেলা' ? selectedDistrict : 'Bangladesh'}
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-slate-200 text-xs sm:text-base font-semibold leading-relaxed max-w-2xl tracking-wide">
            একজন রক্তদাতা জীবন বাঁচানোর মহৎ কাজে পাশে দাঁড়ান। তাঁর সম্মান, নিরাপত্তা ও স্বাচ্ছন্দ্যকে সর্বোচ্চ গুরুত্ব দিয়ে আন্তরিকতা, কৃতজ্ঞতা ও সৌজন্যের সঙ্গে যোগাযোগ করুন।
          </p>

          {/* Donor Controls / Registration CTA */}
          <div className="pt-2">
            {currentUser?.isDonor ? (
              <div className="w-full sm:w-auto max-w-sm bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 space-y-2.5">
                {/* Row 1: Last Donated White Calendar + Red Set Available/Unavailable */}
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-semibold text-slate-300 shrink-0">Last Donated:</span>
                    <WhiteDonationCalendar
                      value={currentUser.donorLastDonationDate}
                      disabled={togglingAvailability}
                      onSelectDate={(dateStr) => handleUpdateDonationDate(dateStr)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleToggleAvailability(
                        currentUser.donorAvailability === 'available' ? 'unavailable' : 'available'
                      )
                    }
                    disabled={togglingAvailability}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 shrink-0 ${
                      currentUser.donorAvailability === 'available'
                        ? 'bg-rose-500/20 hover:bg-rose-500/35 text-rose-100 border border-rose-400/40'
                        : 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                    }`}
                  >
                    {togglingAvailability
                      ? '...'
                      : currentUser.donorAvailability === 'available'
                      ? 'Set Unavailable'
                      : 'Set Available'}
                  </button>
                </div>

                {/* Row 2: Circular Blood Group + Donor Name + Edit Profile */}
                <div className="flex items-center justify-between gap-2.5 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {currentUser.donorBloodGroup && (
                      <span className="w-8 h-8 rounded-full bg-rose-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                        {currentUser.donorBloodGroup}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {currentUser.donorName || currentUser.name}
                      </p>
                      {formatLastDonatedAgo(currentUser.donorLastDonationDate) && (
                        <p className="text-[10.5px] text-rose-500 font-semibold leading-tight">
                          {formatLastDonatedAgo(currentUser.donorLastDonationDate)}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => router.push('/blood/register?mode=edit')}
                    className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 text-[11px] font-bold border border-white/15 transition cursor-pointer shrink-0"
                  >
                    Edit Profile
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <button
                  type="button"
                  onClick={handleRegisterClick}
                  className="relative group/btn inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:from-rose-700 hover:via-rose-600 hover:to-red-700 text-white font-extrabold text-xs sm:text-sm shadow-sm hover:shadow-md shadow-rose-600/15 hover:shadow-rose-600/25 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-300 ease-out overflow-hidden border border-rose-400/30 cursor-pointer touch-manipulation"
                >
                  {/* Professional Light Shimmer Reflection Overlay */}
                  <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 ease-in-out pointer-events-none" />
                  
                  {/* Micro-animated Icon */}
                  <UserPlus className="relative z-10 w-4 h-4 text-white group-hover/btn:rotate-12 group-hover/btn:scale-110 transition-transform duration-300 shrink-0" />
                  
                  {/* Button Label */}
                  <span className="relative z-10 tracking-wide font-extrabold">Register as a Donor</span>
                </button>
                <span className="text-xs text-rose-200 font-semibold flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400 animate-pulse" />
                  Become a blood donor and help save lives.
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. SEARCH & FILTER SECTION */}
      <section id="search-filter-section" className="relative z-30 glass-nuvica p-6 rounded-3xl space-y-4">

        {/* Blood Group Quick Pills */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
            <Droplet className="w-3.5 h-3.5 text-rose-600 fill-rose-600" /> রক্তের গ্রুপ নির্বাচন করুন:
          </label>
          <div className="flex flex-wrap gap-2">
            {BLOOD_GROUPS.map((bg) => {
              const isSelected = selectedGroup === bg;
              return (
                <button
                  key={bg}
                  onClick={() => setSelectedGroup(bg)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all duration-300 ease-out active:scale-95 ${
                    isSelected
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 scale-105 -translate-y-0.5'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-rose-300 hover:bg-rose-50/70 hover:shadow-md hover:shadow-rose-500/10 hover:-translate-y-0.5 hover:scale-105'
                  }`}
                >
                  {bg === 'All' ? 'সকল রক্তের গ্রুপ' : bg}
                </button>
              );
            })}
          </div>
        </div>

        {/* District & Location Search Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          {/* District Selector (Auto-selected from user profile) */}
          <div className="md:col-span-1">
            <DistrictSelectDropdown
              value={selectedDistrict}
              onChange={(dist) => setSelectedDistrict(dist)}
              label="রক্তদাতার জেলা"
              accent="rose"
            />
          </div>

          {/* Search Box */}
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>রক্তদাতা বা এলাকা খুঁজুন</span>
              {(searchQuery || selectedGroup !== 'All') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[11px] text-rose-600 font-bold hover:underline"
                >
                  ফিল্টার রিসেট
                </button>
              )}
            </label>
            <div className="relative flex items-center rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 sm:py-3 focus-within:border-rose-500 focus-within:ring-4 focus-within:ring-rose-500/10 shadow-2xs transition-all">
              <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="রক্তদাতার নাম, এলাকা বা ঠিকানা দিয়ে খুঁজুন..."
                className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

      </section>

      {/* 3. DONOR RESULTS SECTION */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-600"></span>
            <h2 className="text-xl font-black text-nuvicaNavy-900">
              {loading ? (
                `${selectedDistrict && selectedDistrict !== 'সকল জেলা' ? selectedDistrict : 'বাংলাদেশ'}র রক্তদাতা খোঁজা হচ্ছে...`
              ) : (
                <>
                  <span className="font-black text-rose-600">{toBanglaDigits(donors.length)} জন</span> {selectedGroup !== 'All' ? `${selectedGroup} গ্রুপের ` : ''}রক্তদাতা পাওয়া গেছে
                  {selectedDistrict && selectedDistrict !== 'সকল জেলা' ? ` (${selectedDistrict})` : ' (সমগ্র বাংলাদেশ)'}
                </>
              )}
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card-nuvica animate-pulse space-y-4">
                <div className="h-6 bg-slate-200 rounded-xl w-3/4"></div>
                <div className="h-4 bg-slate-200 rounded-xl w-1/2"></div>
                <div className="h-10 bg-slate-200 rounded-2xl"></div>
              </div>
            ))}
          </div>
        ) : donors.length === 0 ? (
          /* EMPTY STATE */
          <div className="glass-nuvica rounded-3xl p-10 text-center space-y-4 max-w-lg mx-auto border border-rose-100">
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto text-rose-600">
              <Droplet className="w-8 h-8 fill-rose-600" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-nuvicaNavy-900">
                কোনো অনুমোদিত রক্তদাতা পাওয়া যায়নি
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {selectedGroup !== 'All' ? `${selectedGroup} রক্তের গ্রুপের ` : ''}
                {selectedDistrict && selectedDistrict !== 'সকল জেলা' ? `${selectedDistrict} জেলায় ` : ''}
                বর্তমানে কোনো রক্তদাতার তথ্য তালিকাভুক্ত নেই।
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                onClick={handleResetFilters}
                className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                ফিল্টার রিসেট
              </button>
              {!currentUser?.isDonor && (
                <button
                  onClick={handleRegisterClick}
                  className="relative group/btn inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:from-rose-700 hover:via-rose-600 hover:to-red-700 text-white text-xs font-extrabold shadow-md shadow-rose-600/25 hover:shadow-lg hover:shadow-rose-600/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-300 ease-out overflow-hidden border border-rose-400/30 cursor-pointer"
                >
                  <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 ease-in-out pointer-events-none" />
                  <UserPlus className="relative z-10 w-3.5 h-3.5 text-white group-hover/btn:rotate-12 group-hover/btn:scale-110 transition-transform duration-300 shrink-0" />
                  <span className="relative z-10">রক্তদাতা নিবন্ধন করুন</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          /* DONOR CARDS GRID */
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {donors.map((donor) => {
              const isAvailable = donor.availability === 'available';

              return (
                <div
                  key={donor.id}
                  className="card-nuvica flex flex-col justify-between space-y-4 hover:border-rose-200 transition-all"
                >
                  <div className="space-y-3">
                    {/* Header: Blood Group Badge & Status */}
                    <div className="flex items-start justify-between gap-3">
                      {/* Prominent Blood Group Badge */}
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-rose-700 text-white font-black text-lg flex items-center justify-center shadow-md shadow-rose-500/20 shrink-0">
                          {donor.bloodGroup}
                        </div>
                        <div>
                          <h3 className="font-extrabold text-base text-nuvicaNavy-900 leading-snug">
                            {donor.fullName}
                          </h3>
                          <p className="text-xs text-slate-500 font-semibold">
                            Age: <span className="text-nuvicaNavy-900 font-bold">{donor.age} Yrs</span>
                          </p>
                        </div>
                      </div>

                      {/* Availability Indicator (Minimal Dot + Text, No Box) */}
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11.5px] font-extrabold shrink-0 ${
                          isAvailable ? 'text-sky-700' : 'text-rose-600'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full animate-pulse ${
                            isAvailable ? 'bg-sky-500' : 'bg-rose-600'
                          }`}
                        ></span>
                        {isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    {/* Donor Details Card Box */}
                    <div className="bg-rose-50/40 p-3.5 rounded-2xl border border-rose-100/80 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                        <strong className="text-nuvicaNavy-900">
                          {donor.address && donor.area && !donor.address.includes(donor.area)
                            ? `${donor.area}, ${donor.address}`
                            : donor.address || donor.area}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Call Button OR Last Donated Info when Unavailable */}
                  {!isAvailable ? (
                    <div className="w-full py-3.5 px-5 rounded-full bg-slate-100 border border-slate-200/80 text-slate-600 font-bold text-xs sm:text-sm flex items-center justify-center gap-2">
                      <Calendar className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>
                        {formatLastDonatedAgo(donor.lastDonationDate)
                          ? `Last Donated: ${formatLastDonatedAgo(donor.lastDonationDate)}`
                          : 'Currently Unavailable'}
                      </span>
                    </div>
                  ) : currentUser && !(donor as any).isPhoneMasked ? (
                    <a
                      href={`tel:${(donor.phone || '').replace(/[^\d+]/g, '')}`}
                      className="relative group/btn w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full font-extrabold text-xs sm:text-sm tracking-wide transition-all duration-300 ease-out overflow-hidden cursor-pointer bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:from-rose-700 hover:via-rose-600 hover:to-red-700 text-white shadow-sm hover:shadow-md shadow-rose-600/15 hover:shadow-rose-600/25 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] border border-rose-400/30"
                    >
                      <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 ease-in-out pointer-events-none" />
                      <Phone className="w-4 h-4 fill-current shrink-0 transition-transform duration-300 group-hover/btn:-rotate-12 group-hover/btn:scale-110 text-white" />
                      <span className="relative z-10">Call Donor</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCallLockClick}
                      className="relative group/btn w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full font-extrabold text-xs sm:text-sm tracking-wide bg-gradient-to-r from-rose-600 via-rose-500 to-red-600 hover:from-rose-700 hover:via-rose-600 hover:to-red-700 text-white shadow-sm hover:shadow-md shadow-rose-600/15 hover:shadow-rose-600/25 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] border border-rose-400/30 transition-all duration-300 ease-out overflow-hidden cursor-pointer"
                    >
                      <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 ease-in-out pointer-events-none" />
                      <Phone className="w-4 h-4 fill-current shrink-0 text-white group-hover/btn:-rotate-12 group-hover/btn:scale-110 transition-transform duration-300" />
                      <span className="relative z-10">Call Donor</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>


      {/* 5. TRUST / DISCLAIMER NOTICE */}
      <section className="p-4 rounded-2xl bg-white/70 backdrop-blur-md border border-slate-200/80 text-slate-500 text-xs font-semibold flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-700">Disclaimer:</strong> CD Doctors provides this directory to help connect people seeking blood with registered donors across Bangladesh. Donor availability may change over time, and users should confirm availability directly with the donor before making hospital or travel arrangements.
        </p>
      </section>

      {/* LOGIN REQUIRED MODAL - FULL MOBILE & DESKTOP COMPATIBLE */}
      {showLoginRequiredModal && (
        <div 
          onClick={closeLoginRequiredModal}
          data-modal="true"
          role="dialog"
          aria-modal="true"
          className={`fixed inset-0 z-[99999] w-full h-full flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] font-bengali overflow-hidden ${
            isClosingLoginModal ? 'animate-backdrop-out' : 'animate-backdrop-in'
          }`}
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`bg-white rounded-3xl p-5 sm:p-8 max-w-[340px] xs:max-w-sm sm:max-w-md w-full space-y-4 sm:space-y-5 shadow-2xl border border-slate-200/80 text-center relative max-h-[85vh] overflow-y-auto shrink-0 my-auto transform ${
              isClosingLoginModal
                ? 'animate-modal-spring-out'
                : 'animate-modal-spring-in'
            }`}
          >
            {/* Top Mobile Ergonomic Drag Handle */}
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto sm:hidden -mt-1 mb-1" />

            <button
              type="button"
              onClick={closeLoginRequiredModal}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 active:scale-90 transition-all duration-200 cursor-pointer touch-manipulation"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Glowing Icon Container */}
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto text-rose-600 shrink-0 border border-rose-100/80 shadow-xs">
              <div className="absolute inset-0 bg-rose-500/10 rounded-2xl animate-pulse" />
              <Lock className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 text-rose-600" />
            </div>

            {/* Modal Title & Message */}
            <div className="space-y-2 font-bengali">
              <h3 className="text-xl sm:text-2xl font-extrabold text-nuvicaNavy-900 tracking-tight">
                {loginModalReason === 'call'
                  ? 'রক্তদাতার নম্বরের জন্য লগইন করুন'
                  : 'রক্তদাতা নিবন্ধনের জন্য লগইন করুন'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                {loginModalReason === 'call'
                  ? 'রক্তদাতার গোপনীয়তা ও নিরাপত্তা সুরক্ষার্থে মোবাইল নম্বর দেখতে এবং সরাসরি কল করতে অনুগ্রহ করে আপনার পেশেন্ট একাউন্টে লগইন করুন বা মাত্র ১ মিনিটে ফ্রি সাইন-আপ করুন।'
                  : 'প্রিয় ব্যবহারকারী, চুয়াডাঙ্গায় রক্তদাতাদের সঠিক তথ্য নিশ্চিতকরণ ও আমাদের স্বাস্থ্যসেবা কমিউনিটির নিরাপত্তা রক্ষার স্বার্থে, রক্তদাতা হিসেবে নিবন্ধন করার পূর্বে CD Doctors-এ লগইন অথবা নতুন অ্যাকাউন্ট তৈরি করা আবশ্যক।'}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3 font-bengali">
              <button
                type="button"
                onClick={closeLoginRequiredModal}
                className="w-full sm:w-1/2 py-3 px-4 rounded-full text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 active:scale-[0.97] transition-all duration-200 cursor-pointer touch-manipulation"
              >
                বাতিল করুন
              </button>
              <a
                href={
                  loginModalReason === 'call'
                    ? '/login?redirect=/blood'
                    : '/login?redirect=/blood?openDonorModal=true'
                }
                className="w-full sm:w-1/2 relative group/btn inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-gradient-to-r from-sky-600 via-sky-500 to-sky-600 hover:from-sky-700 hover:to-sky-600 text-white text-xs font-extrabold shadow-md hover:shadow-lg hover:shadow-sky-500/25 active:scale-[0.97] transition-all duration-300 overflow-hidden touch-manipulation"
              >
                <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-in-out pointer-events-none" />
                <LogIn className="w-4 h-4 z-10" /> 
                <span className="z-10">লগইন / সাইন-আপ</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
