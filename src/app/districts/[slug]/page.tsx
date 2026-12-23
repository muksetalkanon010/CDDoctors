import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { findDistrictBySlug, getAllDistrictSlugs } from '@/lib/districtUtils';
import DistrictDetailClientView from './DistrictDetailClientView';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  params: {
    slug: string;
  };
}

// 1. Generate static params for all 64 Bangladesh districts
export async function generateStaticParams() {
  const districts = getAllDistrictSlugs();
  return districts.map((d) => ({
    slug: d.slug,
  }));
}

// 2. Dynamic SEO Metadata for each district
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const district = findDistrictBySlug(params.slug);
  if (!district) {
    return {
      title: 'জেলা ডিরেক্টরি | CD Doctors',
      description: 'বাংলাদেশের জেলাভিত্তিক ডাক্তার ও হাসপাতাল ডিরেক্টরি।',
    };
  }

  const title = `Doctors & Hospitals in ${district.nameEn} (${district.nameBn}) | চেম্বার ও সিরিয়াল - CD Doctors`;
  const description = `${district.nameBn} (${district.nameEn}) জেলার শীর্ষ বিশেষজ্ঞ ডাক্তারদের তালিকা, চেম্বার সময়সূচি, ভিজিট ফি ও হাসপাতালের তথ্য। সরাসরি অনলাইন সিরিয়াল বুকিং ও টেলিমেডিসিন সেবা নিন CD Doctors-এ।`;

  return {
    title,
    description,
    keywords: [
      `Doctors in ${district.nameEn}`,
      `${district.nameBn} ডাক্তার`,
      `${district.nameBn} হাসপাতাল`,
      `${district.nameBn} ডাক্তার তালিকা`,
      `${district.nameBn} বিশেষজ্ঞ ডাক্তার`,
      `Doctor Appointment in ${district.nameEn}`,
      `Best Hospitals in ${district.nameEn}`,
      `${district.nameBn} অ্যাম্বুলেন্স সার্ভিস`,
      `${district.nameBn} টেলিমেডিসিন সেবা`,
    ],
    alternates: {
      canonical: `https://www.cddoctors.online/districts/${district.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.cddoctors.online/districts/${district.slug}`,
      siteName: 'CD Doctors',
      locale: 'bn_BD',
      type: 'website',
      images: [
        {
          url: 'https://www.cddoctors.online/logo.png',
          width: 800,
          height: 800,
          alt: `${district.nameBn} ডাক্তার ও হাসপাতাল ডিরেক্টরি`,
        },
      ],
    },
  };
}

// 3. District Page Server Component
export default async function DistrictDetailPage({ params }: PageProps) {
  const district = findDistrictBySlug(params.slug);

  if (!district) {
    notFound();
  }

  let doctors: any[] = [];
  let hospitals: any[] = [];

  try {
    // Fetch doctors matching district name (Bengali or English)
    const dbDoctors = await db.doctor.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { hospital: { district: { nameBn: district.nameBn } } },
          { hospital: { district: { nameEn: district.nameEn } } },
          { hospital: { address: { contains: district.nameBn } } },
          { hospital: { address: { contains: district.nameEn } } },
          { chamberAddress: { contains: district.nameBn } },
          { chamberAddress: { contains: district.nameEn } },
          { schedules: { some: { district: { contains: district.nameBn } } } },
          { schedules: { some: { district: { contains: district.nameEn } } } },
        ],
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
        chamberAddress: true,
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
            district: { select: { id: true, nameBn: true, nameEn: true, slug: true } },
          },
        },
        department: { select: { id: true, nameBn: true, nameEn: true } },
        schedules: {
          where: { approvalStatus: 'APPROVED' },
          orderBy: { dayOfWeek: 'asc' },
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
    }).catch(() => []);

    doctors = (dbDoctors || []).map((d: any) => {
      const v = d.createdAt ? new Date(d.createdAt).getTime() : 1;
      return {
        ...d,
        photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(d.id)}&v=${v}`,
      };
    });
  } catch (err) {
    console.error('Error fetching doctors for district:', err);
    doctors = [];
  }

  try {
    // Fetch hospitals matching district
    const dbHospitals = await db.hospital.findMany({
      where: {
        status: { in: ['ACTIVE', 'APPROVED'] },
        OR: [
          { district: { nameBn: district.nameBn } },
          { district: { nameEn: district.nameEn } },
          { address: { contains: district.nameBn } },
          { address: { contains: district.nameEn } },
        ],
      },
      include: {
        district: true,
        facilities: true,
        _count: { select: { doctors: true } },
      },
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
    });

    hospitals = (dbHospitals || []).map((h: any) => {
      const v = h.updatedAt ? new Date(h.updatedAt).getTime() : 1;
      return {
        ...h,
        logoUrl: `/api/media/image?type=hospital-logo&id=${encodeURIComponent(h.id)}&v=${v}`,
        coverUrl: `/api/media/image?type=hospital-cover&id=${encodeURIComponent(h.id)}&v=${v}`,
      };
    });
  } catch (err) {
    console.error('Error fetching hospitals for district:', err);
    hospitals = [];
  }

  // Schema.org Structured Data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Doctors and Hospitals in ${district.nameEn} (${district.nameBn})`,
    description: `${district.nameBn} জেলার শীর্ষ বিশেষজ্ঞ ডাক্তার, প্রাইভেট হাসপাতাল ও ডায়াগনস্টিক সেন্টারের চেম্বার সময়সূচি ও সিরিয়াল সেবা।`,
    url: `https://www.cddoctors.online/districts/${district.slug}`,
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: 'https://www.cddoctors.online',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Districts',
          item: 'https://www.cddoctors.online/districts',
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: district.nameBn,
          item: `https://www.cddoctors.online/districts/${district.slug}`,
        },
      ],
    },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `${district.nameBn} জেলার বিশেষজ্ঞ ডাক্তারের সিরিয়াল কীভাবে নেওয়া যায়?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `CD Doctors প্ল্যাটফর্মে ${district.nameBn} জেলার বিশেষজ্ঞ চিকিৎসকদের নামের পাশে থাকা 'সিরিয়াল নিন' বাটনে ক্লিক করে অনলাইনে সরাসরি বুকিং করা যায়।`,
        },
      },
      {
        '@type': 'Question',
        name: `${district.nameBn} জেলার হাসপাতাল ও ডায়াগনস্টিক সেন্টারের তথ্য কীভাবে পাব?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `CD Doctors-এর হাসপাতাল মেন্যুতে ${district.nameBn} জেলার সকল অনুমোদিত সরকারি ও বেসরকারি হাসপাতাল, আইসিইউ এবং জরুরি হেল্পলাইন নম্বর পাওয়া যায়।`,
        },
      },
      {
        '@type': 'Question',
        name: `জরুরি প্রয়োজনে ${district.nameBn} জেলায় কীভাবে চিকিৎসা পাব?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `জরুরি প্রয়োজনে CD Doctors প্ল্যাটফর্ম থেকে সরাসরি ২৪/৭ অ্যাম্বুলেন্স নম্বর কল করতে পারেন অথবা জরুরি রক্তদাতা খুঁজে নিতে পারেন। এছাড়া ঘরে বসে সরাসরি বিশেষজ্ঞ চিকিৎসকের পরামর্শ পেতে টেলিমেডিসিন ভিডিও কল করতে পারেন।`,
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <DistrictDetailClientView
        district={district}
        initialDoctors={doctors}
        initialHospitals={hospitals}
        telemedicineDoctors={doctors.filter((d: any) => d.isTelemedicineAvailable)}
      />
    </>
  );
}
