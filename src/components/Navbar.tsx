'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Stethoscope, 
  Search, 
  User, 
  Menu, 
  X, 
  MapPin, 
  Globe, 
  LogIn, 
  LayoutDashboard,
  LogOut,
  Edit3,
  Droplet,
  ChevronRight,
  Building2,
  Siren,
  PhoneCall,
  Home,
  Info,
  UserPlus,
  ScanLine,
  Sparkles,
  Pill,
  ShieldCheck,
  Bell,
  ChevronLeft,
  MoreVertical,
  Activity,
  Video,
  ChevronDown
} from 'lucide-react';
import NotificationModal from './NotificationModal';
import { getDistrictWithDivision } from './CustomLocationSelector';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isNavigatingBack, setIsNavigatingBack] = useState(false);
  const [notificationModalOpen, setNotificationModalOpen] = useState(false);
  const [user, setUser] = useState<{
    name: string;
    email: string;
    phone?: string | null;
    role: string;
    district?: string | null;
  } | null>(null);

  // Hide Navbar completely on login, register, doctor portal, admin portal, and hospital counter portal
  const isDoctorPortal = pathname === '/doctor' || pathname.startsWith('/doctor/');
  const isAdminPortal = pathname === '/admin' || pathname.startsWith('/admin/');
  const isHospitalPortal = pathname === '/hospital' || pathname.startsWith('/hospital/');
  const isTvRoute = pathname === '/tv' || pathname.startsWith('/tv/') || pathname.includes('/tv-display');
  const isAuthPage = 
    pathname === '/login' || 
    pathname.startsWith('/login/') || 
    pathname === '/register' || 
    pathname.startsWith('/register/');

  // Fetch user session
  useEffect(() => {
    if (isDoctorPortal || isAdminPortal || isHospitalPortal || isTvRoute || isAuthPage) return;
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .catch(() => setUser(null));
  }, [pathname, isDoctorPortal, isAdminPortal, isHospitalPortal, isTvRoute, isAuthPage]);

  if (isAuthPage || isDoctorPortal || isAdminPortal || isHospitalPortal || isTvRoute) {
    return null;
  }

  const closeMobileMenu = () => {
    if (isClosing) return;
    setIsClosing(true);
    setDrawerVisible(false);
    setTimeout(() => {
      setMobileMenuOpen(false);
      setIsClosing(false);
    }, 450);
  };

  const openMobileMenu = () => {
    setIsClosing(false);
    setMobileMenuOpen(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setDrawerVisible(true);
      });
    });
  };

  const handleBack = () => {
    if (isNavigatingBack) return;
    setIsNavigatingBack(true);

    const isTopLevelSubPage = 
      pathname === '/doctors' ||
      pathname === '/hospitals' ||
      pathname === '/notifications' ||
      pathname === '/blood' ||
      pathname === '/emergency' ||
      pathname === '/telemedicine' ||
      pathname === '/health-tips' ||
      pathname === '/districts' ||
      pathname === '/serial-tracker' ||
      pathname === '/patient/vault' ||
      pathname === '/patient/med-schedule';

    React.startTransition(() => {
      // Top-level hub pages always reliably return to homepage ('/')
      if (isTopLevelSubPage) {
        router.push('/');
      } else if (typeof window !== 'undefined' && window.history.length > 1 && document.referrer.includes(window.location.host)) {
        router.back();
      } else {
        router.push('/');
      }
    });

    setTimeout(() => {
      setIsNavigatingBack(false);
    }, 350);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    window.location.href = '/login';
  };

  const handleProfileUpdated = (updatedData: { name: string; email: string; phone?: string; district?: string }) => {
    if (user) {
      setUser({
        ...user,
        name: updatedData.name,
        email: updatedData.email,
        phone: updatedData.phone,
        district: updatedData.district,
      });
    }
  };

  const desktopNavLinks = [
    { name: 'হোম', href: '/', icon: Home },
    { name: 'হাসপাতাল', href: '/hospitals', icon: Building2 },
    { name: 'ডাক্তার', href: '/doctors', icon: Stethoscope },
    { name: 'সিরিয়াল ট্র্যাকার', href: '/serial-tracker', icon: Activity },
    { name: 'মেডিসিন রুটিন', href: '/patient/med-schedule', icon: Pill },
    { name: 'হেলথ হিস্ট্রি', href: '/patient/vault', icon: ShieldCheck },
    { name: 'রক্তদান', href: '/blood', icon: Droplet },
    { name: 'অ্যাম্বুলেন্স', href: '/ambulance', icon: Siren },
    { name: 'স্বাস্থ্যবার্তা', href: '/health-tips', icon: Sparkles },
  ];

  const navLinks = [
    { name: 'হোম', href: '/', icon: Home },
    { name: 'টেলিমেডিসিন', href: '/telemedicine', icon: Video },
    { name: 'হাসপাতাল', href: '/hospitals', icon: Building2 },
    { name: 'ডাক্তার', href: '/doctors', icon: Stethoscope },
    { name: 'সিরিয়াল ট্র্যাকার', href: '/serial-tracker', icon: Activity },
    { name: 'মেডিসিন রুটিন', href: '/patient/med-schedule', icon: Pill },
    { name: 'হেলথ হিস্ট্রি', href: '/patient/vault', icon: ShieldCheck },
    { name: 'রক্তদান', href: '/blood', icon: Droplet },
    { name: 'জরুরি সেবা', href: '/ambulance', icon: Siren },
    { name: 'স্বাস্থ্যবার্তা', href: '/health-tips', icon: Sparkles },
  ];

  // Dynamic Screen Title for Sub-Pages
  const getSubPageTitle = (path: string) => {
    if (path === '/telemedicine' || path.startsWith('/telemedicine/')) return 'টেলিমেডিসিন';
    if (path === '/doctors') return 'বিশেষজ্ঞ ডাক্তার';
    if (path.startsWith('/doctors/')) return 'ডাক্তারের প্রোফাইল';
    if (path === '/hospitals') return 'হাসপাতাল ও ডায়াগনস্টিক';
    if (path.startsWith('/hospitals/')) return 'হাসপাতাল বিবরণ';
    if (path === '/serial-tracker' || path.startsWith('/track/')) return 'লাইভ সিরিয়াল ট্র্যাকার';
    if (path === '/patient/med-schedule') return 'মেডিসিন রুটিন';
    if (path === '/patient/vault') return 'হেলথ হিস্ট্রি';
    if (path === '/patient/scanner') return 'প্রেসক্রিপশন স্ক্যানার';
    if (path === '/blood') return 'রক্তদান নেটওয়ার্ক';
    if (path === '/blood/register') return 'রক্তদাতা নিবন্ধন';
    if (path === '/emergency' || path === '/ambulance') return 'জরুরি অ্যাম্বুলেন্স';
    if (path === '/health-tips') return 'স্বাস্থ্যবার্তা ও পরামর্শ';
    if (path.startsWith('/book/')) return 'ডাক্তার চেম্বার ও সিরিয়াল';
    if (path === '/notifications' || path.startsWith('/notifications/')) return 'নোটিফিকেশন';
    if (path === '/districts') return 'জেলা নির্বাচন';
    if (path === '/profile') return 'Edit Profile';
    return 'CD Doctors';
  };

  const isHomepage = pathname === '/';

  // Check if current page is Blood or Emergency page
  const isRedHeader = 
    pathname === '/blood' || 
    pathname.startsWith('/blood/') || 
    pathname === '/emergency' || 
    pathname.startsWith('/emergency/');

  const isDoctorDetailPage = pathname?.startsWith('/doctors/') && pathname !== '/doctors';

  return (
    <>
      {/* 📱 1. NATIVE MOBILE HERO APP BAR (Red on Blood & Emergency, Sky Blue on Others) */}
      {/* 📱 1. NATIVE MOBILE HERO APP BAR */}
      {/* ========================================================================= */}
      {isHomepage ? (
        /* 🌟 HOMEPAGE SCENIC MEDICAL ART HEADER (Wide Panoramic View, Sticky with Upward White Curve) */
        <div className="block md:hidden sticky top-0 z-40 w-full aspect-[2.75/1] min-h-[135px] max-h-[165px] overflow-hidden bg-[#73B0EB] font-bengali select-none shadow-xs">
          {/* Layer 1: Scenic Medical Artwork Background (Full Wide Panoramic Display) */}
          <div className="absolute inset-0 w-full h-full pointer-events-none">
            <img 
              src="/images/mobile-header-medical-art.png" 
              alt="Medical Header Artwork" 
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Layer 2: Soft Sky Vignette for Text Legibility */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'linear-gradient(180deg, rgba(8, 30, 65, 0.35) 0%, rgba(8, 30, 65, 0.05) 50%, rgba(8, 30, 65, 0.12) 100%)'
            }}
          />

          {/* Layer 3: Top Greeting & Actions Row (Positioned in the Middle of Header) */}
          <div className="relative z-10 w-full pt-9 xs:pt-10.5 pb-3 px-3.5 xs:px-4">
            <div className="flex items-center justify-between">
              
              {/* User Avatar & Greeting */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => router.push(user ? '/profile' : '/login')}
                  className="relative w-[40px] h-[40px] rounded-full border-2 border-white overflow-hidden shadow-sm bg-[#E4E6EB] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
                  aria-label={user?.name || 'Guest Visitor'}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-7 h-7 text-[#8A93A2] translate-y-1"
                    aria-hidden="true"
                  >
                    <path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5zm0 2c-4.418 0-8 2.462-8 5.5V22h16v-2.5c0-3.038-3.582-5.5-8-5.5z" />
                  </svg>
                </button>

                <div className="text-left flex flex-col justify-center pt-1">
                  <h3 className="text-[15px] xs:text-[16px] font-bold text-white leading-tight tracking-tight">
                    <span>{user?.name || 'গেস্ট ভিজিটর'}</span>
                  </h3>
                  <div className="text-[11px] xs:text-[11.5px] text-white/90 font-medium pt-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-100" />
                    <span>{getDistrictWithDivision(user?.district)}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Notification Bell + Hamburger Menu */}
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href="/notifications"
                  className="w-[36px] h-[36px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/30 cursor-pointer relative shadow-sm"
                  aria-label="Notifications"
                  title="নোটিফিকেশন"
                >
                  <Bell className="w-3.5 h-3.5 text-white" />
                </Link>

                <button
                  type="button"
                  onClick={() => openMobileMenu()}
                  className="w-[36px] h-[36px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/30 cursor-pointer relative shadow-sm"
                  aria-label="Menu"
                  title="মেনু"
                >
                  <Menu className="w-3.5 h-3.5 text-white" />
                </button>
              </div>

            </div>
          </div>

          {/* Layer 4: Seamless Upward White Bottom Curve (Preserving original overlapping design while sticky) */}
          <div className="absolute -bottom-0.5 left-0 right-0 h-4 xs:h-5 bg-[#73B0EB] pointer-events-none z-20">
            <div className="w-full h-full bg-white rounded-t-[14px] xs:rounded-t-[16px] sm:rounded-t-[18px] shadow-[0_-3px_10px_rgba(4,20,50,0.06)]" />
          </div>
        </div>
      ) : isDoctorDetailPage ? null : (
        /* 🌟 SUB-PAGE COMPACT HEADER BAR */
        <div className={`block md:hidden sticky top-0 z-50 font-bengali select-none w-full ${
          isRedHeader 
            ? 'bg-gradient-to-r from-rose-600 via-rose-600 to-red-600 shadow-md' 
            : 'bg-[#649DD3]'
        } rounded-b-[18px] sm:rounded-b-[20px] overflow-hidden mobile-header-bar transition-colors duration-300`}>
          <div className="w-full pt-3 pb-3 px-4 sm:px-5">
            <div className="flex items-center justify-between">
              
              {/* Back Arrow Button with Smooth Page Transition */}
              <button
                type="button"
                onClick={handleBack}
                disabled={isNavigatingBack}
                className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white flex items-center justify-center backdrop-blur-md transition-all duration-200 active:scale-90 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
                aria-label="Go Back"
              >
                <ChevronLeft className="w-4 h-4 text-white" />
              </button>

              {/* Centered Page Title */}
              <h2 className="text-[16.5px] sm:text-[18px] font-bold text-white tracking-wide truncate max-w-[200px] text-center">
                {getSubPageTitle(pathname)}
              </h2>

              {/* Contextual Action / Option Menu */}
              <button
                type="button"
                onClick={() => openMobileMenu()}
                className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
                aria-label="Options"
              >
                <Menu className="w-4 h-4 text-white" />
              </button>

            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 💻 2. DESKTOP NAVBAR (Visible only on desktop screens >= md)              */}
      {/* ========================================================================= */}
      <header className={`hidden md:block sticky top-0 z-50 font-bengali transition-colors duration-300 desktop-header-bar ${
        isRedHeader
          ? 'bg-gradient-to-r from-rose-600 via-rose-600 to-red-600 border-b border-rose-700/80 shadow-md'
          : 'bg-[#F4F5F7]/95 backdrop-blur-md border-b border-slate-200/60 shadow-2xs'
      }`}>
        <div className="w-full px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Left Side: Brand Logo */}
            <Link href="/" className="flex items-center gap-3 group shrink-0">
              <img
                src="/logo.png"
                alt="CD Doctors Logo"
                width="44"
                height="44"
                style={{ width: '44px', height: '44px' }}
                className={`w-11 h-11 rounded-full object-cover shadow-xs group-hover:scale-105 transition-transform shrink-0 ${
                  isRedHeader ? 'border-2 border-white/40' : ''
                }`}
              />
              <div>
                <div className={`font-extrabold text-2xl tracking-tight leading-none ${
                  isRedHeader ? 'text-white' : 'text-nuvicaNavy-900'
                }`}>
                  CD <span className={isRedHeader ? 'text-white/90' : 'text-nuvicaNavy-800'}>Doctors</span>
                  <span className={`inline-block w-2 h-2 rounded-full ml-1 ${
                    isRedHeader ? 'bg-white' : 'bg-sky-500'
                  }`}></span>
                </div>
                <p className={`text-[10px] font-semibold tracking-wide mt-0.5 ${
                  isRedHeader ? 'text-rose-100' : 'text-slate-500'
                }`}>
                  Your Smartest Health Partner
                </p>
              </div>
            </Link>

            {/* Navigation Links */}
            <div className="flex items-center gap-3">
              <nav className="flex items-center gap-1.5">
                {desktopNavLinks.map((link) => {
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.name}
                      href={link.href}
                      className={`group relative px-4 py-2 rounded-full text-xs font-extrabold transition-all duration-200 select-none ${
                        isRedHeader
                          ? isActive
                            ? 'bg-white text-rose-700 shadow-sm'
                            : 'text-white/90 hover:text-white hover:bg-white/20'
                          : isActive
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'text-slate-700 hover:text-sky-600 hover:bg-slate-100'
                      }`}
                    >
                      <span>{link.name}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className={`h-5 w-px my-auto shrink-0 ${
                isRedHeader ? 'bg-white/25' : 'bg-slate-200'
              }`} />

              {/* Notification Link (Desktop) */}
              <Link
                href="/notifications"
                className={`p-2 rounded-full transition-colors cursor-pointer relative ${
                  isRedHeader
                    ? 'text-white/80 hover:text-white hover:bg-white/10'
                    : 'text-slate-500 hover:text-sky-600 hover:bg-slate-100'
                }`}
                title="নোটিফিকেশন"
              >
                <Bell className="w-4 h-4" />
              </Link>

              {/* Profile / Login */}
              {user ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => router.push('/profile')}
                    className={`flex items-center gap-2 p-1.5 pl-2.5 pr-3.5 rounded-full border shadow-2xs transition-all cursor-pointer shrink-0 ${
                      isRedHeader
                        ? 'bg-white/20 hover:bg-white/30 text-white border-white/30'
                        : 'bg-slate-100 hover:bg-white border-slate-200'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isRedHeader ? 'bg-white text-rose-600' : 'bg-sky-600 text-white'
                    }`}>
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <span className={`text-xs font-black truncate max-w-[110px] ${
                      isRedHeader ? 'text-white' : 'text-slate-900'
                    }`}>{user.name}</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    className={`p-2 rounded-full transition-colors cursor-pointer ${
                      isRedHeader ? 'text-white/80 hover:text-white' : 'text-slate-400 hover:text-rose-600'
                    }`}
                    title="লগআউট"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="relative group/auth">
                  <Link
                    href="/login"
                    className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full font-black text-xs shadow-sm transition-all cursor-pointer ${
                      isRedHeader
                        ? 'bg-white text-rose-600 hover:bg-rose-50'
                        : 'text-white bg-sky-600 hover:bg-sky-700'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>লগইন / সাইন আপ</span>
                    <ChevronDown className="w-3 h-3 text-white/80 group-hover/auth:rotate-180 transition-transform duration-200" />
                  </Link>

                  {/* Elegant Floating Role Popover on Hover */}
                  <div className="absolute right-0 top-full mt-2 w-56 p-2 bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/90 shadow-xl opacity-0 translate-y-2 pointer-events-none group-hover/auth:opacity-100 group-hover/auth:translate-y-0 group-hover/auth:pointer-events-auto transition-all duration-200 z-50 space-y-1">
                    <div className="px-2.5 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      পোর্টাল নির্বাচন করুন
                    </div>
                    <Link
                      href="/login"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-sky-600" />
                      <span>সাধারণ রোগী লগইন</span>
                    </Link>
                    <Link
                      href="/doctor/login"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 transition-colors"
                    >
                      <Stethoscope className="w-3.5 h-3.5 text-sky-600" />
                      <span>ডাক্তার পোর্টাল</span>
                    </Link>
                    <Link
                      href="/hospital/login"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 transition-colors"
                    >
                      <Building2 className="w-3.5 h-3.5 text-sky-600" />
                      <span>হাসপাতাল কাউন্টার</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 📱 3. MOBILE SLIDE-OUT DRAWER MENU                                       */}
      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* 📱 3. MOBILE SLIDE-OUT DRAWER MENU (EduHunters Style, CD Doctors Theme)   */}
      {/* ========================================================================= */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[99999] md:hidden font-bengali">
          {/* Dark Overlay Backdrop with Smooth Blur */}
          <div 
            className={`fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-[450ms] ease-out ${
              drawerVisible && !isClosing ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
            onClick={closeMobileMenu}
          />

          {/* Slide-out Drawer with Rounded-Left Edge (Clean Medical CD Doctors Theme) */}
          <div 
            className={`fixed top-0 right-0 bottom-0 w-[305px] sm:w-[325px] max-w-[86vw] bg-white rounded-l-[32px] sm:rounded-l-[36px] shadow-[-16px_0_40px_rgba(15,23,42,0.14)] border-l border-slate-200/90 p-5 pt-4 flex flex-col justify-between z-20 transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] select-none will-change-transform ${
              drawerVisible && !isClosing ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            {/* Top Area: Handle, Close Button & Profile Header */}
            <div>
              {/* Grab Handle & Close Button Row */}
              <div className="flex items-center justify-between pb-3">
                <div className="w-10 h-1 bg-slate-200 rounded-full" />
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  aria-label="Close Menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Profile Card Header (Matching Screenshot Layout, Clean CD Doctors Style) */}
              {user ? (
                /* Logged-In User Profile Header */
                <div className="flex items-center gap-3 pt-1 pb-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white font-black text-lg ring-2 ring-sky-200 shadow-xs shrink-0">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-[15.5px] text-slate-900 leading-tight truncate">
                      {user.name}
                    </h3>
                    <p className="text-[11.5px] text-slate-500 font-medium truncate mt-0.5">
                      {user.email || user.phone || 'CD Doctors Member'}
                    </p>
                  </div>
                </div>
              ) : (
                /* Guest / Not Signed-In Profile Header */
                <div className="flex items-center gap-3 pt-1 pb-3">
                  <div className="w-12 h-12 rounded-full bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 ring-2 ring-sky-100/70 shadow-xs shrink-0">
                    <User className="w-6 h-6 text-sky-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-[15.5px] text-slate-900 leading-tight">
                      CD Doctors
                    </h3>
                    <p className="text-[11.5px] text-slate-500 font-medium mt-0.5">
                      Not signed in
                    </p>
                  </div>
                </div>
              )}

              {/* Subtle Elegant Separator Line */}
              <div className="h-px bg-slate-100 my-2" />

              {/* Navigation Links (Exact CD Doctors Navigation Options) */}
              <nav className="space-y-0.5 mt-2 overflow-y-auto max-h-[calc(100vh-275px)] pr-1 scrollbar-none">
                {navLinks.map((link) => {
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.name}
                      href={link.href}
                      onClick={closeMobileMenu}
                      className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-[13.5px] font-bold transition-all duration-200 group ${
                        isActive
                          ? 'bg-sky-50 text-sky-700 font-black border-l-3 border-sky-600 shadow-2xs'
                          : 'text-slate-700 hover:text-sky-700 hover:bg-slate-50'
                      }`}
                    >
                      <link.icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                        isActive ? 'text-sky-600' : 'text-slate-400 group-hover:text-sky-600'
                      }`} />
                      <span className="truncate">{link.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Section (Matching Screenshot Buttons) */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              {user ? (
                /* Logged-In User Action Buttons (Edit Profile + Sign Out) */
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu();
                      router.push('/profile');
                    }}
                    className="w-full py-2.5 px-4 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-sky-600" />
                    <span>Edit Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-2.5 px-4 rounded-full border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-700 hover:text-rose-800 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-600" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                /* Guest User Action: Prominent Sign In / Register Button */
                <div className="space-y-2">
                  <Link
                    href="/login"
                    onClick={closeMobileMenu}
                    className="w-full py-3 px-6 rounded-full bg-gradient-to-r from-sky-500 via-sky-600 to-sky-700 hover:from-sky-600 hover:to-sky-800 text-white font-extrabold text-[13.5px] shadow-md shadow-sky-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98 text-center"
                  >
                    <LogIn className="w-4 h-4 text-white" />
                    <span>Sign In / Register</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </>
  );
}
