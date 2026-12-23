import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { 
  MapPin, 
  PhoneCall, 
  Navigation, 
  Star, 
  ArrowRight,
  UserCheck,
  Calendar,
  Building2,
  CheckCircle2,
  Megaphone
} from 'lucide-react';
import HospitalInfoTabs from './HospitalInfoTabs';
import DoctorCardItem from '@/components/DoctorCardItem';

export const revalidate = 60;

const DAYS_MAP = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ALL_WEEK_DAYS = [
  { full: 'Saturday', short: 'Sat' },
  { full: 'Sunday', short: 'Sun' },
  { full: 'Monday', short: 'Mon' },
  { full: 'Tuesday', short: 'Tue' },
  { full: 'Wednesday', short: 'Wed' },
  { full: 'Thursday', short: 'Thu' },
  { full: 'Friday', short: 'Fri' },
];

interface PageProps {
  params: {
    slug: string;
  };
}

export default async function HospitalProfilePage({ params }: PageProps) {
  let hospital: any = null;

  try {
    hospital = await db.hospital.findUnique({
      where: { slug: params.slug },
      include: {
        district: { include: { division: true } },
        facilities: true,
        testAvailabilities: {
          include: { test: true },
        },
        doctors: {
          where: { status: 'ACTIVE' },
          select: {
            id: true,
            name: true,
            slug: true,
            degrees: true,
            specialization: true,
            bmdcNumber: true,
            experienceYears: true,
            consultationFee: true,
            chamberRoom: true,
            phone: true,
            createdAt: true,
            isTelemedicineAvailable: true,
            telemedicineFee: true,
            status: true,
            hospitalId: true,
            departmentId: true,
            schedules: {
              where: { approvalStatus: 'APPROVED' },
            },
          },
        },
      },
    });

    if (hospital) {
      const hV = hospital.updatedAt ? new Date(hospital.updatedAt).getTime() : 1;
      hospital = {
        ...hospital,
        logoUrl: `/api/media/image?type=hospital-logo&id=${encodeURIComponent(hospital.id)}&v=${hV}`,
        coverUrl: `/api/media/image?type=hospital-cover&id=${encodeURIComponent(hospital.id)}&v=${hV}`,
      };

      // Also fetch doctors with approved chamber affiliations at this hospital
      const affiliatedSchedules = await db.doctorSchedule.findMany({
        where: {
          hospitalId: hospital.id,
          approvalStatus: 'APPROVED',
          doctor: { status: 'ACTIVE' },
        },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              slug: true,
              degrees: true,
              specialization: true,
              bmdcNumber: true,
              experienceYears: true,
              consultationFee: true,
              chamberRoom: true,
              phone: true,
              createdAt: true,
              isTelemedicineAvailable: true,
              telemedicineFee: true,
              status: true,
              hospitalId: true,
              departmentId: true,
              schedules: {
                where: { approvalStatus: 'APPROVED' },
              },
            },
          },
        },
      }).catch(() => []);

      // Merge direct & affiliated doctors uniquely and serve optimized image URLs
      const doctorMap = new Map<string, any>();
      (hospital.doctors || []).forEach((doc: any) => {
        const dV = doc.createdAt ? new Date(doc.createdAt).getTime() : 1;
        doctorMap.set(doc.id, {
          ...doc,
          photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(doc.id)}&v=${dV}`,
        });
      });
      affiliatedSchedules.forEach((sch: any) => {
        if (sch.doctor && sch.doctor.status === 'ACTIVE' && !doctorMap.has(sch.doctor.id)) {
          const dV = sch.doctor.createdAt ? new Date(sch.doctor.createdAt).getTime() : 1;
          doctorMap.set(sch.doctor.id, {
            ...sch.doctor,
            photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(sch.doctor.id)}&v=${dV}`,
          });
        }
      });
      hospital.doctors = Array.from(doctorMap.values());
    }
  } catch (err) {
    console.error('Error fetching hospital by slug:', err);
  }

  if (!hospital) {
    notFound();
  }

  const mapDirectionsUrl = hospital.googleMapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    hospital.name + ' ' + hospital.address
  )}`;

  return (
    <div className="space-y-8 sm:space-y-10 pb-16 pt-4 sm:pt-6 font-bengali">
      {/* 🌟 EXACT REFERENCE HOSPITAL PROFILE CARD UI */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-[32px] sm:rounded-[40px] p-3.5 sm:p-6 border border-slate-200/80 shadow-[0_16px_40px_rgba(0,0,0,0.06)]">
          
          {/* Top Banner Cover Photo */}
          <div className="relative h-44 sm:h-56 w-full rounded-[24px] sm:rounded-[28px] overflow-hidden bg-gradient-to-r from-sky-200 via-rose-100 to-amber-100 shadow-inner">
            <img
              src={hospital.coverUrl || 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=1200&auto=format&fit=crop&q=80'}
              alt={hospital.name}
              className="w-full h-full object-cover opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
          </div>

          {/* Avatar & Action Buttons Row (55% of Avatar overlaps the banner) */}
          <div className="flex items-end justify-between px-3 sm:px-4 -mt-[64px] sm:-mt-[82px] relative z-10 mb-3">
            {/* Circular Profile Avatar (Left Aligned - 55% Over Banner) */}
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 border-white shadow-xl ring-2 ring-slate-100/80 bg-white shrink-0 overflow-hidden">
              <img
                src={hospital.logoUrl || hospital.coverUrl || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&auto=format&fit=crop&q=80'}
                alt={hospital.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Action Buttons (Right Aligned) */}
            <div className="flex items-center gap-2 pb-1">
              <a
                href={mapDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold border border-slate-200 shadow-2xs active:scale-95 transition-all cursor-pointer"
                title="গুগল ম্যাপে দিকনির্দেশনা দেখুন"
              >
                <Navigation className="w-3.5 h-3.5 text-sky-600" />
                <span>Get Directions</span>
              </a>
            </div>
          </div>

          {/* Profile Details (Name, Handle, About) */}
          <div className="px-3 sm:px-4 space-y-3 pt-1">
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                  {hospital.name}
                </h1>
                <CheckCircle2 className="w-5 h-5 text-sky-500 fill-sky-500 text-white shrink-0" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-400 mt-0.5">
                @{hospital.slug || 'chuadanga_hospital'} • <span className="text-sky-600 font-bold">{hospital.hospitalType || 'হাসপাতাল ও ডায়াগনস্টিক'}</span>
              </p>
            </div>

            {/* About Section */}
            <div className="space-y-1 pt-1">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                About
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                {hospital.description}
              </p>
              <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5 pt-1">
                <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>{hospital.address}</span>
              </p>
            </div>

            {/* 📊 Bottom 3-Column Stats Row */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
              <div className="flex flex-col items-center justify-center">
                <span className="block text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {(hospital.doctors || []).length}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 mt-0.5 block">
                  Doctors
                </span>
              </div>

              <div className="flex flex-col items-center justify-center">
                <span className="block text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {(hospital.facilities || []).length}
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 mt-0.5 block">
                  Facilities
                </span>
              </div>

              <div className="flex flex-col items-center justify-center">
                <span className="block text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  24/7
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-slate-400 mt-0.5 block">
                  Emergency
                </span>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Hospital Flash Notice Banner (if set by Hospital Admin) */}
      {hospital.noticeText && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50 border border-amber-200/90 text-amber-900 text-xs sm:text-sm font-bold flex items-center gap-3 shadow-xs">
            <Megaphone className="w-4 h-4 text-amber-600 shrink-0 animate-bounce" />
            <div className="flex-1 leading-snug">
              <span className="font-black text-amber-950">হাসপাতাল নোটিশ: </span>
              <span>{hospital.noticeText}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Doctors Section */}
        <div className="space-y-6">
          <div className="border-b border-slate-200 pb-4 flex justify-between items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">Medical Experts</span>
              <h2 className="text-2xl font-black text-nuvicaNavy-900 tracking-tight">Specialist Doctors</h2>
            </div>
            <span className="text-xs font-extrabold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {(hospital.doctors || []).length} Doctors Available
            </span>
          </div>

          {(!hospital.doctors || hospital.doctors.length === 0) ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 text-slate-500 text-sm font-medium shadow-sm">
              No doctors scheduled for this hospital currently.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {hospital.doctors.map((doc: any) => {
                const availableDayNamesSet = new Set<string>(
                  doc.schedules && doc.schedules.length > 0
                    ? doc.schedules.map((s: any) => DAYS_MAP[s.dayOfWeek])
                    : ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']
                );

                return (
                  <DoctorCardItem
                    key={doc.id}
                    doc={{ ...doc, hospital: { name: hospital.name, slug: hospital.slug } }}
                    ALL_WEEK_DAYS={ALL_WEEK_DAYS}
                    availableDayNamesSet={availableDayNamesSet}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Executive Hospital Information Tabbed Panel */}
        <HospitalInfoTabs hospital={hospital} mapDirectionsUrl={mapDirectionsUrl} />
      </div>
    </div>
  );
}
