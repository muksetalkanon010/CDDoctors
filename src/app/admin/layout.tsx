'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import '@/app/globals.css';
import { usePathname, useRouter } from 'next/navigation';
import { prefetchAdminApi } from '@/lib/adminCache';
import { 
  LayoutDashboard, 
  Building2, 
  Stethoscope, 
  CalendarCheck, 
  MapPin, 
  FileText, 
  Star, 
  Users, 
  UserCheck,
  ShieldAlert,
  LogOut,
  ChevronRight,
  Droplet,
  KeyRound,
  Bell,
  Truck,
  Tv,
  Images
} from 'lucide-react';
import AdminChangePasswordModal from '@/components/admin/AdminChangePasswordModal';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const authCheckedRef = useRef(false);

  useEffect(() => {
    if (pathname === '/admin/login') {
      authCheckedRef.current = false;
      return;
    }
    if (authCheckedRef.current) return;
    authCheckedRef.current = true;
    fetch('/api/auth/me', { cache: 'no-store', credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        const role = data?.user?.role;
        if (!data?.user || (role !== 'SUPER_ADMIN' && role !== 'OWNER_ADMIN')) {
          router.replace('/admin/login');
        }
      })
      .catch(() => null);
  }, [pathname, router]);

  useEffect(() => {
    if (pathname === '/admin/login') return;
    const routesToPrefetch = [
      '/admin',
      '/admin/hospitals',
      '/admin/doctors',
      '/admin/blood',
      '/admin/ambulances',
      '/admin/appointments',
      '/admin/patients',
      '/admin/users',
      '/admin/locations',
      '/admin/hero-slider',
      '/admin/tv-ads',
      '/admin/notifications',
    ];
    const timer = setTimeout(() => {
      routesToPrefetch.forEach((r) => router.prefetch(r));
    }, 300);
    return () => clearTimeout(timer);
  }, [pathname, router]);

  const handleNavHover = (href: string) => {
    router.prefetch(href);
    const apiMap: Record<string, string[]> = {
      '/admin': ['/api/admin/hospitals', '/api/admin/doctors', '/api/admin/appointments'],
      '/admin/hospitals': ['/api/admin/hospitals'],
      '/admin/doctors': ['/api/admin/doctors', '/api/admin/hospitals'],
      '/admin/appointments': ['/api/admin/appointments', '/api/admin/hospitals'],
      '/admin/patients': ['/api/admin/appointments'],
      '/admin/locations': ['/api/admin/locations'],
      '/admin/hero-slider': ['/api/admin/hero-slides'],
      '/admin/tv-ads': ['/api/admin/tv-ads', '/api/admin/hospitals'],
      '/admin/users': ['/api/admin/users'],
      '/admin/notifications': ['/api/admin/notifications'],
    };
    (apiMap[href] || []).forEach((apiUrl) => prefetchAdminApi(apiUrl));
  };

  // If on login page, render full width without sidebar
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  const sidebarGroups = [
    {
      groupTitle: 'MAIN',
      items: [
        { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
      ],
    },
    {
      groupTitle: 'HEALTHCARE DIRECTORIES',
      items: [
        { name: 'Hospitals', href: '/admin/hospitals', icon: Building2 },
        { name: 'Specialist Doctors', href: '/admin/doctors', icon: Stethoscope },
        { name: 'Blood Donors', href: '/admin/blood', icon: Droplet },
        { name: 'Ambulances', href: '/admin/ambulances', icon: Truck },
      ],
    },
    {
      groupTitle: 'PATIENT OPERATIONS',
      items: [
        { name: 'Appointments', href: '/admin/appointments', icon: CalendarCheck },
        { name: 'Patients List', href: '/admin/patients', icon: Users },
        { name: 'User Accounts', href: '/admin/users', icon: UserCheck },
        { name: 'Reviews', href: '/admin/reviews', icon: Star },
      ],
    },
    {
      groupTitle: 'SYSTEM & AUDIT',
      items: [
        { name: 'Hero Slider', href: '/admin/hero-slider', icon: Images },
        { name: 'TV Display Ads', href: '/admin/tv-ads', icon: Tv },
        { name: 'Notifications', href: '/admin/notifications', icon: Bell },
        { name: 'Emergency Helplines', href: '/admin/emergency', icon: ShieldAlert },
        { name: 'Locations', href: '/admin/locations', icon: MapPin },
        { name: 'Audit Logs', href: '/admin/logs', icon: FileText },
      ],
    },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-slate-100/90 flex flex-col md:flex-row">
      {/* Executive Sidebar — Nuvica Navy & Sky Blue Branding Theme */}
      <aside className="w-full md:w-64 md:h-screen md:overflow-y-auto bg-nuvicaNavy-950 text-white shrink-0 p-5 space-y-6 flex flex-col justify-between border-r border-nuvicaNavy-900 shadow-xl">
        <div className="space-y-6">
          {/* Clean Minimal Admin Brand Header */}
          <div className="flex items-center gap-3 px-2 pb-4 border-b border-white/10">
            <img
              src="/logo.png"
              alt="CD Doctors Logo"
              width="36"
              height="36"
              className="w-9 h-9 rounded-xl object-cover shrink-0 bg-white p-0.5"
            />
            <div className="min-w-0">
              <div className="text-sm font-black text-white tracking-tight leading-tight truncate">
                CD Doctors
              </div>
              <div className="text-[11px] font-semibold text-sky-300/90 tracking-wide mt-0.5 truncate">
                Control Panel
              </div>
            </div>
          </div>

          {/* Grouped Sidebar Navigation */}
          <nav className="space-y-5">
            {sidebarGroups.map((group, idx) => (
              <div key={idx} className="space-y-1.5">
                <h4 className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider px-3">
                  {group.groupTitle}
                </h4>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        prefetch={true}
                        onMouseEnter={() => handleNavHover(item.href)}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-sky-600 text-white border-l-4 border-sky-300 shadow-md shadow-sky-600/30'
                            : 'text-slate-300 hover:bg-nuvicaNavy-900 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-sky-400'}`} />
                          <span>{item.name}</span>
                        </div>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-white" />}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-nuvicaNavy-900 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="w-full text-xs font-bold text-white hover:text-white bg-sky-600/30 hover:bg-sky-600 py-2.5 px-3 rounded-xl transition-all border border-sky-500/40 flex items-center justify-center gap-2"
          >
            Visit Public Platform
          </Link>
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="w-full text-xs font-bold text-sky-200 hover:text-white bg-nuvicaNavy-900 hover:bg-nuvicaNavy-800 py-2.5 px-3 rounded-xl transition-all border border-sky-500/30 flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-sky-400" /> Change Password
          </button>
          <button
            onClick={handleLogout}
            className="w-full text-xs font-bold text-rose-300 hover:text-white bg-rose-950/40 hover:bg-rose-900/60 py-2.5 px-3 rounded-xl transition-all border border-rose-800/30 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Admin Content Container */}
      <main className="flex-1 md:h-screen md:overflow-y-auto p-6 sm:p-8 bg-slate-100/80">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>

      <AdminChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </div>
  );
}
