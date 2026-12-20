'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Building2, 
  Stethoscope, 
  Droplet, 
  Video,
  Users,
  Activity,
  Settings
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function MobileBottomNavContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hospitalId = searchParams?.get('hospitalId') || '';

  // Hide on admin portal, doctor portal, doctor detail pages, booking page, video room, and auth pages
  const isDoctorPortal = pathname === '/doctor' || pathname.startsWith('/doctor/');
  const isAdminPortal = pathname === '/admin' || pathname.startsWith('/admin/');
  const isHospitalPortal = pathname === '/hospital' || pathname.startsWith('/hospital/');
  const isTvRoute = pathname === '/tv' || pathname.startsWith('/tv/') || pathname.includes('/tv-display');
  const isDoctorDetailPage = pathname.startsWith('/doctors/') && pathname !== '/doctors';
  const isBookingPage = pathname.startsWith('/book/') || pathname === '/book';
  const isVideoRoom = pathname.startsWith('/telemedicine/room');
  const isAuthPage = 
    pathname === '/login' || 
    pathname.startsWith('/login/') || 
    pathname === '/register' || 
    pathname.startsWith('/register/');

  const [hiddenBySheet, setHiddenBySheet] = React.useState(false);

  React.useEffect(() => {
    const handler = (e: any) => {
      setHiddenBySheet(Boolean(e.detail));
    };
    window.addEventListener('cd-hide-bottom-nav', handler);
    return () => window.removeEventListener('cd-hide-bottom-nav', handler);
  }, []);

  if (isAdminPortal || isDoctorPortal || isTvRoute || isAuthPage || isDoctorDetailPage || isBookingPage || isVideoRoom) {
    return null;
  }

  const getHospitalHref = (path: string) => hospitalId ? `${path}?hospitalId=${hospitalId}` : path;

  // Regular Public Consumer Navigation Items
  const consumerNavItems = [
    { id: 'home', label: 'হোম', href: '/', icon: Home, isActive: pathname === '/' },
    { id: 'telemedicine', label: 'টেলিমেডিসিন', href: '/telemedicine', icon: Video, isActive: pathname.startsWith('/telemedicine') },
    { id: 'hospitals', label: 'হাসপাতাল', href: '/hospitals', icon: Building2, isActive: pathname.startsWith('/hospitals') },
    { id: 'doctors', label: 'ডাক্তার', href: '/doctors', icon: Stethoscope, isActive: pathname.startsWith('/doctors') },
    { id: 'blood', label: 'রক্তদান', href: '/blood', icon: Droplet, isActive: pathname.startsWith('/blood') },
  ];

  // Dedicated Hospital Management Navigation Items
  const hospitalNavItems = [
    { id: 'dashboard', label: 'Overview', href: getHospitalHref('/hospital/dashboard'), icon: Home, isActive: pathname === '/hospital/dashboard' },
    { id: 'doctors', label: 'Doctors', href: getHospitalHref('/hospital/dashboard/doctors'), icon: Stethoscope, isActive: pathname.startsWith('/hospital/dashboard/doctors') },
    { id: 'reception', label: 'OPD Desk', href: getHospitalHref('/hospital/reception'), icon: Users, isActive: pathname.startsWith('/hospital/reception') },
    { id: 'tests', label: 'Lab Tests', href: getHospitalHref('/hospital/dashboard/tests'), icon: Activity, isActive: pathname.startsWith('/hospital/dashboard/tests') },
    { id: 'settings', label: 'Settings', href: getHospitalHref('/hospital/dashboard/settings'), icon: Settings, isActive: pathname.startsWith('/hospital/dashboard/settings') },
  ];

  const navItems = isHospitalPortal ? hospitalNavItems : consumerNavItems;

  return (
    <>
      {/* Spacer so page content does not get hidden behind the fixed bottom nav */}
      <div className="h-20 md:hidden pointer-events-none" aria-hidden="true" />
      <nav 
        aria-label="Mobile Bottom Navigation" 
        className={`md:hidden fixed bottom-0 left-0 right-0 z-50 w-full select-none font-bengali mobile-bottom-bar transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          hiddenBySheet ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
      <div className="bg-white/95 backdrop-blur-xl border-t border-x border-slate-200/80 rounded-t-[32px] sm:rounded-t-[36px] px-3 pt-3 pb-3.5 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] flex items-center justify-around relative">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;
          const isBlood = item.id === 'blood';

          return (
            <Link
              key={item.id}
              href={item.href}
              scroll={false}
              onClick={() => {
                if (item.href === '/') window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              className="flex-1 flex flex-col items-center justify-center py-1 group cursor-pointer transition-all duration-200"
            >
              {active ? (
                /* 🌟 ACTIVE CLEAN & PROFESSIONAL STATE */
                <div className="flex flex-col items-center justify-center transition-all duration-200">
                  <Icon 
                    className={`w-[22px] h-[22px] stroke-[2.3] transition-colors ${
                      isBlood ? 'text-rose-600' : 'text-sky-600'
                    }`} 
                  />
                  <span 
                    className={`text-[11px] font-black tracking-tight mt-1 transition-colors ${
                      isBlood ? 'text-rose-600' : 'text-sky-700'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              ) : (
                /* 🌟 INACTIVE SUBTLE OUTLINE STATE */
                <div className="flex flex-col items-center justify-center transition-all duration-200 group-hover:text-slate-600 group-active:scale-95">
                  <Icon className="w-[21px] h-[21px] text-slate-400 stroke-[1.6] group-hover:text-slate-600 transition-colors" />
                  <span className="text-[10.5px] font-semibold text-slate-400 tracking-tight mt-1 group-hover:text-slate-600 transition-colors">
                    {item.label}
                  </span>
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
    </>
  );
}

export default function MobileBottomNav() {
  return (
    <Suspense fallback={null}>
      <MobileBottomNavContent />
    </Suspense>
  );
}
