'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  Users,
  Tv,
  Globe,
  ExternalLink,
  Plus,
  Stethoscope,
  Bed,
  Activity,
  Settings,
  LayoutDashboard,
  Menu,
  X,
  ChevronDown,
  UserPlus,
  Bell,
  Clock,
  CheckCircle2,
  AlertCircle,
  PhoneCall,
  ShieldCheck,
  ChevronRight,
  LogOut,
  Home,
  LogIn
} from 'lucide-react';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';
import { getDistrictWithDivision, ALL_BD_DISTRICTS } from '@/components/CustomLocationSelector';
import HospitalNotificationModal from './HospitalNotificationModal';

interface HospitalPortalNavbarProps {
  hospital: any;
  hospitalsList: any[];
  onHospitalChange: (hospitalId: string) => void;
  onOpenAddDoctor: () => void;
  onOpenAddStaff: () => void;
  pendingRequestsCount?: number;
}

// Helper to determine hospital district name matching user website style
const getHospitalDistrict = (h: any) => {
  if (h?.district) {
    if (typeof h.district === 'object') {
      const name = h.district.nameBn || h.district.nameEn || '';
      const divName = h.district.division?.nameBn || h.district.division?.nameEn || '';
      if (name && divName) return `${name}, ${divName}`;
      if (name) return getDistrictWithDivision(name);
    }
    return getDistrictWithDivision(h.district);
  }
  const text = `${h?.name || ''} ${h?.address || ''}`.toLowerCase();
  if (text.includes('chuadanga') || text.includes('চুয়াডাঙ্গা')) {
    return 'চুয়াডাঙ্গা, খুলনা';
  }
  for (const dist of ALL_BD_DISTRICTS) {
    if (text.includes(dist.toLowerCase())) {
      return getDistrictWithDivision(dist);
    }
  }
  return 'চুয়াডাঙ্গা, খুলনা';
};

export default function HospitalPortalNavbar({
  hospital,
  hospitalsList = [],
  onHospitalChange,
  onOpenAddDoctor,
  onOpenAddStaff,
  pendingRequestsCount = 0,
}: HospitalPortalNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [notificationModalOpen, setNotificationModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch session to determine if a hospital authority/operator is logged in
  useEffect(() => {
    let isSubscribed = true;
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (isSubscribed) {
          if (data?.user) {
            setCurrentUser(data.user);
          } else {
            setCurrentUser(null);
          }
        }
      })
      .catch(() => {
        if (isSubscribed) setCurrentUser(null);
      });

    return () => {
      isSubscribed = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error:', e);
    }
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.clear();
      } catch {}
    }
    setCurrentUser(null);
    closeDrawer();
    router.push('/hospital/login');
    router.refresh();
  };

  const closeDrawer = () => {
    if (isClosing) return;
    setIsClosing(true);
    setDrawerVisible(false);
    setTimeout(() => {
      setDrawerOpen(false);
      setIsClosing(false);
    }, 450);
  };

  const openDrawer = () => {
    setIsClosing(false);
    setDrawerOpen(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setDrawerVisible(true);
      });
    });
  };

  // Hide mobile bottom nav when drawer is open
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cd-hide-bottom-nav', { detail: drawerOpen }));
    }
  }, [drawerOpen]);

  const getHref = (path: string) => {
    return hospital?.id ? `${path}?hospitalId=${hospital.id}` : path;
  };

  // 1. Signature 8 Category Icons (Illustrated Icons Grid)
  const categoryMenuItems = [
    {
      id: 'overview',
      name: 'Overview',
      iconSrc: '/images/hospital-icon.png',
      href: getHref('/hospital/dashboard'),
      active: pathname === '/hospital/dashboard',
    },
    {
      id: 'doctors',
      name: 'Doctors',
      iconSrc: '/images/doctor-icon.png',
      href: getHref('/hospital/dashboard/doctors'),
      active: pathname.startsWith('/hospital/dashboard/doctors'),
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : null,
    },
    {
      id: 'reception',
      name: 'OPD Desk',
      iconSrc: '/images/locker-icon.png',
      href: getHref('/hospital/reception'),
      active: pathname.startsWith('/hospital/reception'),
    },
    {
      id: 'staff',
      name: 'Staff',
      iconSrc: '/images/health-tips-icon.png',
      href: getHref('/hospital/dashboard/staff'),
      active: pathname.startsWith('/hospital/dashboard/staff'),
    },
    {
      id: 'tests',
      name: 'Lab Tests',
      iconSrc: '/images/medicine-icon.png',
      href: getHref('/hospital/dashboard/tests'),
      active: pathname.startsWith('/hospital/dashboard/tests'),
    },
    {
      id: 'tv',
      name: 'TV Display',
      iconSrc: '/images/scanner-icon.png',
      href: getHref('/hospital/tv-display'),
      active: false,
      external: true,
    },
    {
      id: 'public',
      name: 'Public View',
      iconSrc: '/images/serial-icon.png',
      href: hospital?.slug ? `/hospitals/${hospital.slug}` : '/hospitals',
      active: false,
      external: true,
    },
    {
      id: 'settings',
      name: 'Settings',
      iconSrc: '/images/ambulance-icon.png',
      href: getHref('/hospital/dashboard/settings'),
      active: pathname.startsWith('/hospital/dashboard/settings'),
    },
  ];

  return (
    <>
      {/* 1. SCENIC MEDICAL ART HEADER (Signature Panoramic Header) */}
      <header className="relative w-full aspect-[2.9/1] min-h-[140px] max-h-[170px] overflow-hidden bg-[#73B0EB] font-bengali select-none shadow-xs">
        
        {/* Layer 1: Panoramic Medical Artwork Background */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          <img 
            src="/images/mobile-header-medical-art.png" 
            alt="Medical Header Artwork" 
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Layer 2: Soft Sky Vignette for Maximum Text Legibility */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(180deg, rgba(8, 30, 65, 0.42) 0%, rgba(8, 30, 65, 0.12) 50%, rgba(8, 30, 65, 0.20) 100%)'
          }}
        />

        {/* Layer 3: Hospital Identity & Primary Controls */}
        <div className="relative z-10 w-full pt-8 xs:pt-9 pb-3 px-3.5 xs:px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="flex items-center justify-between gap-3">
            
            {/* Left: Hospital Logo & Name (Enlarged Avatar, Prominent Name & Location) */}
            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <div className="relative w-[54px] h-[54px] xs:w-[58px] xs:h-[58px] sm:w-[64px] sm:h-[64px] rounded-full border-2 sm:border-[2.5px] border-white overflow-hidden shadow-md bg-white/20 shrink-0 flex items-center justify-center">
                {hospital?.logoUrl ? (
                  <img
                    src={hospital.logoUrl}
                    alt={hospital.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Building2 className="w-6 h-6 xs:w-7 xs:h-7 sm:w-8 sm:h-8 text-white" />
                )}
              </div>

              <div className="text-left flex flex-col justify-center min-w-0">
                <h1 className="text-[17.5px] xs:text-[19px] sm:text-[22px] md:text-2xl font-black text-white leading-tight tracking-tight line-clamp-2 min-w-0 drop-shadow-xs">
                  {hospital?.name || 'চুয়াডাঙ্গা মেডিকেল সেন্টার'}
                </h1>
                <div className="text-[11.5px] xs:text-[12.5px] sm:text-[13px] text-white/95 font-semibold pt-0.5 sm:pt-1 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-200 shrink-0 shadow-2xs" />
                  <span className="truncate">{getHospitalDistrict(hospital)}</span>
                </div>
              </div>
            </div>

            {/* Right: Quick Action Buttons & Interactive Header Controls */}
            <div className="flex items-center gap-2 shrink-0">
              
              {/* Primary Action 1: Add Doctor */}
              <button
                type="button"
                onClick={onOpenAddDoctor}
                className="hidden sm:inline-flex py-2 px-3.5 rounded-2xl bg-white hover:bg-sky-50 text-sky-900 font-black text-xs transition-all active:scale-95 border border-white/60 shadow-sm items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-sky-600" />
                <span>ডাক্তার যুক্ত করুন</span>
              </button>

              {/* Primary Action 2: Add Staff */}
              <button
                type="button"
                onClick={onOpenAddStaff}
                className="hidden md:inline-flex py-2 px-3.5 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-black text-xs transition-all active:scale-95 border border-white/30 backdrop-blur-md items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <UserPlus className="w-4 h-4 text-sky-200" />
                <span>স্টাফ নিয়োগ</span>
              </button>

              {/* Dedicated Hospital Operations Notification Bell Button */}
              <button
                id="hospital-notification-bell"
                type="button"
                onClick={() => setNotificationModalOpen(true)}
                className="w-[36px] h-[36px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/30 cursor-pointer relative shadow-sm"
                title="হাসপাতাল নোটিফিকেশন"
                aria-label="Hospital Notifications"
              >
                <Bell className="w-3.5 h-3.5 text-white" />
                {pendingRequestsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-500 border border-white text-white text-[8.5px] font-black flex items-center justify-center animate-pulse">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>

              {/* Interactive Hamburger / Drawer Menu Button (Opens Full Portal Sheet) */}
              <button
                id="hospital-menu-button"
                type="button"
                onClick={openDrawer}
                className="w-[36px] h-[36px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/30 cursor-pointer relative shadow-sm"
                aria-label="Open Hospital Menu"
                title="হাসপাতাল মেনু"
              >
                <Menu className="w-3.5 h-3.5 text-white" />
              </button>
            </div>

          </div>
        </div>

        {/* Layer 4: Signature Seamless Upward White Bottom Curve */}
        <div className="absolute -bottom-0.5 left-0 right-0 h-4 xs:h-5 bg-[#73B0EB] pointer-events-none z-20">
          <div className="w-full h-full bg-white rounded-t-[14px] xs:rounded-t-[16px] sm:rounded-t-[18px] shadow-[0_-3px_10px_rgba(4,20,50,0.06)]" />
        </div>
      </header>

      {/* 2. SIGNATURE CATEGORY ICON GRID (Zero Horizontal Scrollbar) */}
      <section className="w-full bg-white border-b border-slate-200/80 font-bengali pt-2 pb-3.5 px-3 sm:px-6 shadow-2xs select-none">
        <div className="max-w-7xl mx-auto">
          {/* 4 columns on mobile, 8 columns on desktop */}
          <div className="grid grid-cols-4 md:grid-cols-8 gap-y-3 gap-x-2 sm:gap-3 justify-items-center">
            {categoryMenuItems.map((item) => {
              const isSelected = item.active;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform w-full"
                >
                  {/* Clean 3D Illustrated Icon Container */}
                  <div className="relative w-12 h-12 xs:w-13.5 xs:h-13.5 sm:w-15 sm:h-15 flex items-center justify-center group-hover:-translate-y-1 transition-transform duration-200 ease-out">
                    {isSelected && (
                      <span className="absolute inset-0 rounded-2xl bg-sky-100/80 -z-10 animate-pulse border border-sky-300 shadow-xs" />
                    )}

                    <img
                      src={item.iconSrc}
                      alt={item.name}
                      className={`w-11 h-11 xs:w-12 sm:w-13.5 sm:h-13.5 object-contain select-none transition-transform duration-200 ${
                        isSelected ? 'scale-105' : 'group-hover:scale-105'
                      }`}
                    />

                    {/* Pending Request / Notification Badge */}
                    {item.badge ? (
                      <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full border border-white shadow-xs">
                        {item.badge}
                      </span>
                    ) : null}
                  </div>

                  {/* Refined Bengali Label */}
                  <span
                    className={`text-[11px] xs:text-[11.5px] sm:text-[12px] text-center mt-1 tracking-tight truncate max-w-full transition-colors ${
                      isSelected
                        ? 'font-black text-sky-800'
                        : 'font-semibold text-slate-700 group-hover:text-sky-700'
                    }`}
                  >
                    {item.name}
                  </span>

                  {/* Active Indicator Dot */}
                  {isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-600 mt-0.5" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2.5 Dedicated Hospital Operations Notification Modal */}
      <HospitalNotificationModal
        isOpen={notificationModalOpen}
        onClose={() => setNotificationModalOpen(false)}
        hospital={hospital}
        pendingRequestsCount={pendingRequestsCount}
      />

      {/* ========================================================================= */}
      {/* 3. MOBILE SLIDE-OUT DRAWER MENU (Clean, Minimal & Matches User Website)   */}
      {/* ========================================================================= */}
      {mounted && drawerOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[99999] font-bengali">
          {/* Dark Overlay Backdrop with Smooth Blur Fade In/Out */}
          <div 
            className={`fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-[450ms] ease-out ${
              drawerVisible && !isClosing ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
            onClick={closeDrawer}
          />

          {/* Slide-out Drawer with Rounded-Left Edge (32px) & Silky 450ms Cubic-Bezier Transition */}
          <div 
            className={`fixed top-0 right-0 bottom-0 w-[305px] sm:w-[325px] max-w-[86vw] bg-white rounded-l-[32px] sm:rounded-l-[36px] shadow-[-16px_0_40px_rgba(15,23,42,0.14)] border-l border-slate-200/90 p-5 pt-4 flex flex-col justify-between z-20 transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] select-none will-change-transform ${
              drawerVisible && !isClosing ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            {/* Top Area: Handle, Close Button, Hospital Branding Header & Quick Actions */}
            <div className="flex-1 overflow-y-auto pr-0.5 scrollbar-none">
              
              {/* Grab Handle & Close Button */}
              <div className="flex items-center justify-between pb-3">
                <div className="w-10 h-1 bg-slate-200 rounded-full" />
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  aria-label="Close Menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Hospital Header Profile Card (Matches User Website Navbar Profile Card) */}
              <div className="flex items-center gap-3 pt-1 pb-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white ring-2 ring-sky-100 shadow-xs shrink-0 overflow-hidden">
                  {hospital?.logoUrl ? (
                    <img src={hospital.logoUrl} alt={hospital.name} className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-6 h-6 text-white" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="font-extrabold text-[15px] text-slate-900 leading-tight truncate">
                      {hospital?.name || 'চুয়াডাঙ্গা মেডিকেল সেন্টার'}
                    </h3>
                    <OfficialVerifiedBadge className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="text-[11.5px] text-slate-500 font-medium truncate mt-0.5">
                    {hospital?.address || getHospitalDistrict(hospital)}
                  </p>
                  {currentUser ? (
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-[10.5px] font-bold text-emerald-700 truncate">
                        {currentUser.name || currentUser.email || 'Hospital Authority'}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                      <span className="text-[10.5px] font-medium text-slate-400">
                        Hospital Authority Portal
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Branch Selector if multiple branches exist */}
              {hospitalsList.length > 1 && (
                <div className="mb-2.5">
                  <select
                    value={hospital?.id || ''}
                    onChange={(e) => onHospitalChange(e.target.value)}
                    className="w-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl px-2.5 py-1.5 border border-slate-200/90 outline-none cursor-pointer truncate transition-colors"
                  >
                    {hospitalsList.map((h) => (
                      <option key={h.id} value={h.id}>
                        Branch: {h.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Quick Actions (Add Doctor & Add Staff) */}
              <div className="grid grid-cols-2 gap-2 pb-2.5">
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    onOpenAddDoctor();
                  }}
                  className="py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-sky-200/80 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5 text-sky-600" />
                  <span>Add Doctor</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    onOpenAddStaff();
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 transition-all cursor-pointer shadow-2xs"
                >
                  <UserPlus className="w-3.5 h-3.5 text-slate-600" />
                  <span>Add Staff</span>
                </button>
              </div>

              {/* Subtle Elegant Separator Line */}
              <div className="h-px bg-slate-100 my-2" />

              {/* Navigation Links (Matches User Website Minimal Clean Style) */}
              <nav className="space-y-0.5 pr-0.5">
                
                {/* Section 1: Management */}
                <div className="px-3 py-1.5 text-[10.5px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Management
                </div>

                {[
                  {
                    name: 'Overview Dashboard',
                    href: getHref('/hospital/dashboard'),
                    icon: LayoutDashboard,
                    active: pathname === '/hospital/dashboard',
                  },
                  {
                    name: 'Doctor & Chamber Roster',
                    href: getHref('/hospital/dashboard/doctors'),
                    icon: Stethoscope,
                    active: pathname.startsWith('/hospital/dashboard/doctors'),
                    badge: pendingRequestsCount > 0 ? pendingRequestsCount : null,
                  },
                  {
                    name: 'Reception & Staff',
                    href: getHref('/hospital/dashboard/staff'),
                    icon: Users,
                    active: pathname.startsWith('/hospital/dashboard/staff'),
                  },
                  {
                    name: 'Lab Tests & Pricing',
                    href: getHref('/hospital/dashboard/tests'),
                    icon: Activity,
                    active: pathname.startsWith('/hospital/dashboard/tests'),
                  },
                  {
                    name: 'Hospital Profile & Settings',
                    href: getHref('/hospital/dashboard/settings'),
                    icon: Settings,
                    active: pathname.startsWith('/hospital/dashboard/settings'),
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = item.active;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={closeDrawer}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-[13.5px] font-bold transition-all duration-200 group ${
                        isActive
                          ? 'bg-sky-50 text-sky-700 font-black border-l-3 border-sky-600 shadow-2xs'
                          : 'text-slate-700 hover:text-sky-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                          isActive ? 'text-sky-600' : 'text-slate-400 group-hover:text-sky-600'
                        }`} />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.badge ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10.5px] font-black shrink-0">
                          {item.badge}
                        </span>
                      ) : (
                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                          isActive ? 'text-sky-600' : 'text-slate-300'
                        }`} />
                      )}
                    </Link>
                  );
                })}

                {/* Section 2: Live Operations */}
                <div className="px-3 pt-3 pb-1.5 text-[10.5px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Live Operations
                </div>

                {[
                  {
                    name: 'OPD Central Reception',
                    href: getHref('/hospital/reception'),
                    icon: Users,
                    active: pathname.startsWith('/hospital/reception'),
                  },
                  {
                    name: 'Waiting Lounge TV Display',
                    href: getHref('/hospital/tv-display'),
                    icon: Tv,
                    active: false,
                    external: true,
                  },
                  {
                    name: 'View Public Profile',
                    href: hospital?.slug ? `/hospitals/${hospital.slug}` : '/hospitals',
                    icon: Globe,
                    active: false,
                    external: true,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = item.active;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      onClick={closeDrawer}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-[13.5px] font-bold transition-all duration-200 group ${
                        isActive
                          ? 'bg-sky-50 text-sky-700 font-black border-l-3 border-sky-600 shadow-2xs'
                          : 'text-slate-700 hover:text-sky-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                          isActive ? 'text-sky-600' : 'text-slate-400 group-hover:text-sky-600'
                        }`} />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.external ? (
                        <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 shrink-0" />
                      ) : (
                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                          isActive ? 'text-sky-600' : 'text-slate-300'
                        }`} />
                      )}
                    </Link>
                  );
                })}

              </nav>

            </div>

            {/* Bottom Section (Matching User Website Style & Auth Controls) */}
            <div className="shrink-0 pt-3 border-t border-slate-100 space-y-2 mt-2">
              {hospital?.emergencyPhone && (
                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500 font-medium text-[11px]">
                    <PhoneCall className="w-3.5 h-3.5 text-slate-400" />
                    <span>24/7 Hotline:</span>
                  </div>
                  <a href={`tel:${hospital.emergencyPhone}`} className="font-bold text-slate-800 hover:text-sky-600">
                    {hospital.emergencyPhone}
                  </a>
                </div>
              )}

              {/* Hospital Login / Logout Controls */}
              {currentUser ? (
                /* Logged-In State: Sign Out button */
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 rounded-full border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 hover:text-rose-800 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98 shadow-2xs"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600" />
                  <span>Sign Out (লগআউট)</span>
                </button>
              ) : (
                /* Guest / Not Signed-In: Hospital Login button */
                <Link
                  href={`/hospital/login${hospital?.id ? `?hospitalId=${hospital.id}` : ''}`}
                  onClick={closeDrawer}
                  className="w-full py-2.5 px-4 rounded-full bg-gradient-to-r from-sky-500 via-sky-600 to-sky-700 hover:from-sky-600 hover:to-sky-800 text-white font-extrabold text-xs shadow-md shadow-sky-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98 text-center"
                >
                  <LogIn className="w-3.5 h-3.5 text-white" />
                  <span>Hospital Login (লগইন)</span>
                </Link>
              )}

              {/* Return to Consumer Website */}
              <Link
                href="/"
                onClick={closeDrawer}
                className="w-full py-2 px-3 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-98 shadow-2xs"
              >
                <Home className="w-3.5 h-3.5 text-slate-500" />
                <span>Return to Consumer Website</span>
              </Link>
            </div>
          </div>
        </div>,
        document.body
      )}

    </>
  );
}
