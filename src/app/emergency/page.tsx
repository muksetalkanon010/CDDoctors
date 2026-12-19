import { Metadata } from 'next';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { STATIC_AMBULANCES, AmbulanceItem } from '@/lib/staticAmbulanceData';
import AmbulanceDirectoryClientView from '@/components/AmbulanceDirectoryClientView';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: '২৪/৭ জরুরি অ্যাম্বুলেন্স সেবা ও হেল্পলাইন নম্বর | বাংলাদেশ - CD Doctors',
  description: 'সারাদেশে জরুরি মুহূর্তে দ্রুততম সময়ে আইসিইউ ও সাধারণ অ্যাম্বুলেন্স সার্ভিস, জরুরি রক্ত এবং সরকারি স্বাস্থ্য হেল্পলাইন নম্বরসমূহ সহজে পান।',
  keywords: [
    'জরুরি অ্যাম্বুলেন্স সার্ভিস বাংলাদেশ',
    'আইসিইউ অ্যাম্বুলেন্স নম্বর',
    'Ambulance Service Bangladesh',
    'Emergency Healthcare Bangladesh',
  ],
  alternates: {
    canonical: 'https://www.cddoctors.online/emergency',
  },
};


export default async function EmergencyAmbulancePage() {
  const session = await getSession().catch(() => null);
  const userDistrict = session?.district || 'চুয়াডাঙ্গা';

  let ambulances: AmbulanceItem[] = [];
  let dbFailed = false;

  try {
    const rows = await db.ambulance.findMany({
      where: { isAvailable: true },
      orderBy: { createdAt: 'desc' },
    });

    ambulances = rows.map((r) => {
      let facs: string[] = [];
      try {
        const parsed = JSON.parse(r.facilities);
        if (Array.isArray(parsed)) facs = parsed;
      } catch {}
      return {
        id: r.id,
        name: r.name,
        type: (['ICU', 'AC', 'NON_AC', 'FREEZER'].includes(r.type) ? r.type : 'AC') as AmbulanceItem['type'],
        typeNameBn: r.typeNameBn,
        district: r.district,
        upazila: r.upazila,
        locationDetails: r.locationDetails,
        driverName: r.driverName,
        driverPhone: r.driverPhone,
        regNumber: r.regNumber,
        vehicleModel: r.vehicleModel,
        isAvailable: r.isAvailable,
        facilities: facs,
        approxFare: r.approxFare,
      };
    });
  } catch (err) {
    dbFailed = true;
    console.error('Error loading ambulances from DB:', err);
  }

  if (dbFailed) {
    ambulances = STATIC_AMBULANCES;
  }

  return (
    <AmbulanceDirectoryClientView
      initialAmbulances={ambulances}
      userDistrict={userDistrict}
    />
  );
}

