import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import {
  Building2,
  UserPlus,
  CalendarCheck,
  Plus,
  Stethoscope,
  Star,
  ChevronRight,
  Tv,
  Droplet,
  Truck,
  Bell
} from 'lucide-react';

export const revalidate = 0;

export default async function AdminDashboardPage() {
  const session = await getSession().catch(() => null);
  const roleLabel = session?.role === 'OWNER_ADMIN' ? 'Owner Admin' : 'Super Admin';

  let totalHospitals = 0;
  let activeHospitals = 0;
  let totalDoctors = 0;
  let totalAppointments = 0;
  let totalReviews = 0;
  let recentAppointments: any[] = [];

  try {
    const [hCount, actCount, dCount, aCount, rCount, recAppts] = await Promise.all([
      db.hospital.count().catch(() => 0),
      db.hospital.count({ where: { status: { in: ['ACTIVE', 'APPROVED'] } } }).catch(() => 0),
      db.doctor.count().catch(() => 0),
      db.appointment.count().catch(() => 0),
      db.review.count().catch(() => 0),
      db.appointment
        .findMany({
          take: 6,
          orderBy: { createdAt: 'desc' },
          include: {
            doctor: { select: { name: true } },
            hospital: { select: { name: true } },
          },
        })
        .catch(() => []),
    ]);

    totalHospitals = hCount;
    activeHospitals = actCount;
    totalDoctors = dCount;
    totalAppointments = aCount;
    totalReviews = rCount;
    recentAppointments = recAppts || [];
  } catch (err) {
    console.error('Error in AdminDashboardPage queries:', err);
  }

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const stats = [
    {
      label: 'Hospitals',
      value: totalHospitals,
      sub: `${activeHospitals} active`,
      href: '/admin/hospitals',
      icon: Building2,
    },
    {
      label: 'Doctors',
      value: totalDoctors,
      sub: 'Verified profiles',
      href: '/admin/doctors',
      icon: Stethoscope,
    },
    {
      label: 'Appointments',
      value: totalAppointments,
      sub: 'Total bookings',
      href: '/admin/appointments',
      icon: CalendarCheck,
    },
    {
      label: 'Reviews',
      value: totalReviews,
      sub: 'Patient feedback',
      href: '/admin/reviews',
      icon: Star,
    },
  ];

  const shortcuts = [
    { label: 'TV Display Ads', sub: 'Manage tickers & branding', href: '/admin/tv-ads', icon: Tv },
    { label: 'Blood Donors', sub: 'Donor directory & approvals', href: '/admin/blood', icon: Droplet },
    { label: 'Ambulances', sub: 'Manage contacts & status', href: '/admin/ambulances', icon: Truck },
    { label: 'Notifications', sub: 'Send alerts & updates', href: '/admin/notifications', icon: Bell },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Minimal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-nuvicaNavy-950 tracking-tight">
            {roleLabel} Dashboard
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-0.5">{todayStr}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/admin/hospitals/new"
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.97] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Hospital</span>
          </Link>
          <Link
            href="/admin/doctors/new"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 active:scale-[0.97] text-slate-700 border border-slate-200/90 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <UserPlus className="w-4 h-4 text-sky-600" />
            <span>Add Doctor</span>
          </Link>
        </div>
      </div>

      {/* 4 Minimal Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className="group bg-white rounded-2xl border border-slate-200/80 hover:border-sky-300/80 p-4 sm:p-5 transition-all duration-200 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{item.label}</span>
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black text-nuvicaNavy-950 tracking-tight leading-none">
                  {item.value}
                </div>
                <p className="text-[11px] font-medium text-slate-400 mt-1.5">{item.sub}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Compact Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shortcuts.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="group bg-white rounded-2xl border border-slate-200/80 hover:border-sky-300/80 px-4 py-3.5 flex items-center justify-between gap-3 transition-all duration-200"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-50 text-slate-600 group-hover:bg-sky-50 group-hover:text-sky-600 flex items-center justify-center shrink-0 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{s.label}</div>
                  <div className="text-[11px] text-slate-400 truncate">{s.sub}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          );
        })}
      </div>

      {/* Recent Appointments */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-nuvicaNavy-950">Recent Appointments</h2>
          <Link
            href="/admin/appointments"
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-0.5"
          >
            <span>View all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentAppointments.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-medium">
            No appointments yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentAppointments.map((app) => (
              <div
                key={app.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {app.patientName}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {app.doctor?.name || 'Doctor'}
                    {app.hospital?.name ? ` • ${app.hospital.name}` : ''}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-semibold text-slate-700">{app.appointmentDate}</div>
                  {app.timeSlot && (
                    <div className="text-[11px] text-slate-400">{app.timeSlot}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
