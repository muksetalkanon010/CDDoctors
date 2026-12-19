import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { MapPin, ArrowUpRight, Phone, Building2, Stethoscope } from 'lucide-react';
import HeroHospitalSlider from '@/components/HeroHospitalSlider';
import HomeHospitalCarousel from '@/components/HomeHospitalCarousel';
import HomeDoctorCarousel from '@/components/HomeDoctorCarousel';
import StatCards from '@/components/StatCards';
import PatientSignupBanner from '@/components/PatientSignupBanner';
import HomeCategoryGrid from '@/components/HomeCategoryGrid';
import { FALLBACK_HOSPITALS, FALLBACK_DOCTORS } from '@/lib/staticHospitalData';

export const revalidate = 60;

export default async function HomePage() {
  const userDistrict: string | null = null;
  let registeredHospitals: any[] = [];
  let registeredDoctors: any[] = [];
  let doctorCount = 0;
  let bloodDonorCount = 0;

  try {
    const [hospitals, doctors, dCount, bCount] = await Promise.all([
      db.hospital.findMany({
        where: {
          status: { in: ['ACTIVE', 'APPROVED'] },
          ...(userDistrict
            ? {
                OR: [
                  { district: { nameBn: userDistrict } },
                  { address: { contains: userDistrict } },
                  { name: { contains: userDistrict } },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          name: true,
          slug: true,
          hospitalType: true,
          address: true,
          phone: true,
          emergencyPhone: true,
          updatedAt: true,
          isFeatured: true,
          status: true,
          districtId: true,
          facilities: { select: { id: true, facilityName: true } },
          _count: { select: { doctors: true } },
        },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      }),
      db.doctor.findMany({
        where: {
          status: 'ACTIVE',
          ...(userDistrict
            ? {
                OR: [
                  { hospital: { district: { nameBn: userDistrict } } },
                  { hospital: { address: { contains: userDistrict } } },
                  { schedules: { some: { district: { contains: userDistrict } } } },
                ],
              }
            : {}),
        },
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
          hospital: {
            select: {
              id: true,
              name: true,
              slug: true,
              address: true,
              phone: true,
            },
          },
          department: {
            select: {
              id: true,
              nameBn: true,
              nameEn: true,
            },
          },
          schedules: {
            select: {
              id: true,
              dayOfWeek: true,
              startTime: true,
              endTime: true,
              chamberName: true,
              chamberAddress: true,
              roomNumber: true,
              district: true,
              consultationFee: true,
              isTelemedicine: true,
            },
          },
        },
        orderBy: { experienceYears: 'desc' },
      }),
      db.doctor.count(),
      db.bloodDonor.count({ where: { status: 'approved' } }),
    ]);

    registeredHospitals = (hospitals || []).map((h: any) => {
      const v = h.updatedAt ? new Date(h.updatedAt).getTime() : 1;
      return {
        ...h,
        logoUrl: `/api/media/image?type=hospital-logo&id=${encodeURIComponent(h.id)}&v=${v}`,
        coverUrl: `/api/media/image?type=hospital-cover&id=${encodeURIComponent(h.id)}&v=${v}`,
      };
    });
    registeredDoctors = (doctors || []).map((d: any) => {
      const v = d.createdAt ? new Date(d.createdAt).getTime() : 1;
      return {
        ...d,
        photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(d.id)}&v=${v}`,
      };
    });
    doctorCount = dCount;
    bloodDonorCount = bCount;
  } catch (err) {
    console.error('Error fetching homepage data, using static fallback:', err);
    registeredHospitals = FALLBACK_HOSPITALS;
    registeredDoctors = FALLBACK_DOCTORS;
    doctorCount = FALLBACK_DOCTORS.length;
    bloodDonorCount = 12;
  }

  return (
    <div className="min-h-screen bg-white space-y-6 sm:space-y-12 pb-16 lg:pb-[96px] pt-0 md:pt-3">
      {/* 🌟 Category Icons Section (Directly below header) */}
      <HomeCategoryGrid />

        {/* Interactive Registered Hospitals Hero Slider */}
        <HeroHospitalSlider hospitals={registeredHospitals} />


      {/* 1. Specialist Doctors Section (First) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16 lg:mb-[80px]">
        {/* Heading Box (Centered) */}
        <div className="border-b border-slate-200/80 pb-5 mb-6 lg:mb-[40px] text-center">
          <h2 className="text-2xl sm:text-4xl lg:text-[30px] font-black lg:font-bold text-nuvicaNavy-900 tracking-tight">
            Specialist Doctors
          </h2>
        </div>

        {/* 📱 Mobile Shuffled Infinite Carousel + 💻 Desktop Doctor Grid */}
        <HomeDoctorCarousel doctors={registeredDoctors} />

        {/* See More Doctors CTA */}
        {registeredDoctors.length > 0 && (
          <div className="pt-4 lg:pt-2 text-center">
            <Link
              href="/doctors"
              className="relative inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl bg-white text-sky-900 font-extrabold text-sm border border-sky-200/80 shadow-sm hover:shadow-xl hover:shadow-sky-500/20 hover:-translate-y-1 hover:border-sky-500 active:translate-y-0 active:scale-[0.98] transition-all duration-300 ease-out overflow-hidden group"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-sky-600 via-sky-500 to-sky-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out" />
              <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 ease-in-out" />
              <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                সকল বিশেষজ্ঞ ডাক্তার দেখুন
              </span>
            </Link>
          </div>
        )}
      </section>

      {/* 2. Hospitals & Clinics Section (Second) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16 lg:mb-[80px]">
        {/* Heading Box (Centered) */}
        <div className="border-b border-slate-200/80 pb-5 mb-6 lg:mb-[40px] text-center">
          <h2 className="text-2xl sm:text-4xl lg:text-[30px] font-black lg:font-bold text-nuvicaNavy-900 tracking-tight">
            Hospitals & Clinics
          </h2>
        </div>

        {/* 📱 Mobile Swipeable Carousel + 💻 Desktop Grid */}
        <HomeHospitalCarousel hospitals={registeredHospitals} />

        {/* See More Hospitals CTA */}
        {registeredHospitals.length > 0 && (
          <div className="pt-4 lg:pt-2 text-center">
            <Link
              href="/hospitals"
              className="relative inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl bg-white text-sky-900 font-extrabold text-sm border border-sky-200/80 shadow-sm hover:shadow-xl hover:shadow-sky-500/20 hover:-translate-y-1 hover:border-sky-500 active:translate-y-0 active:scale-[0.98] transition-all duration-300 ease-out overflow-hidden group"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-sky-600 via-sky-500 to-sky-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out" />
              <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-1000 ease-in-out" />
              <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                সকল হাসপাতাল দেখুন
              </span>
            </Link>
          </div>
        )}
      </section>

      {/* Patient Account & Verified Sign-Up Banner (Automatically hidden for logged-in users) */}
      <PatientSignupBanner initialSession={null} />

      {/* Structured 4-Card Metric Stats Grid */}
      <StatCards 
        hospitalCount={registeredHospitals.length} 
        doctorCount={doctorCount} 
        bloodDonorCount={bloodDonorCount} 
      />

      {/* Google Knowledge Graph & Local SEO Organization Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'MedicalOrganization',
            name: 'CD Doctors',
            alternateName: ['সিডি ডক্টরস', 'CD Doctors Bangladesh'],
            url: 'https://www.cddoctors.online',
            logo: 'https://www.cddoctors.online/logo.png',
            description: 'বাংলাদেশের শীর্ষস্থানীয় ডিজিটাল স্বাস্থ্যসেবা, ডাক্তার সিরিয়াল বুকিং ও লাইভ টেলিমেডিসিন ডিরেক্টরি প্ল্যাটফর্ম।',
            telephone: '+8801347985686',
            address: {
              '@type': 'PostalAddress',
              addressCountry: 'BD',
            },
            areaServed: {
              '@type': 'Country',
              name: 'Bangladesh',
            },
          }),
        }}
      />
    </div>
  );
}

