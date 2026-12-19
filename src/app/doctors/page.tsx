import { Metadata } from 'next';
import { db } from '@/lib/db';
import { FALLBACK_DOCTORS } from '@/lib/staticHospitalData';
import DoctorsClientView from './DoctorsClientView';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'সকল বিশেষজ্ঞ ডাক্তার তালিকা ও সিরিয়াল | বাংলাদেশের চেম্বার সময়সূচি',
  description: 'মেডিসিন, হৃদরোগ, শিশু, গাইনী, অর্থোপেডিক, চর্ম ও সার্জারিসহ বাংলাদেশের ৬৪ জেলার সেরা বিশেষজ্ঞ চিকিৎসকদের চেম্বার তালিকা, ভিজিট ফি ও সরাসরি সিরিয়াল বুকিং।',
  keywords: [
    'বাংলাদেশের ডাক্তার তালিকা',
    'বিশেষজ্ঞ ডাক্তার সিরিয়াল',
    'ডাক্তার চেম্বার ও সময়সূচি',
    'মেডিসিন বিশেষজ্ঞ ডাক্তার',
    'কার্ডিওলজিস্ট বাংলাদেশ',
    'গাইনী বিশেষজ্ঞ ডাক্তার',
    'শিশু বিশেষজ্ঞ ডাক্তার',
    'Doctor Appointment Bangladesh',
    'Best Doctors in Bangladesh',
  ],
  alternates: {
    canonical: 'https://www.cddoctors.online/doctors',
  },
};


interface PageProps {
  searchParams: {
    q?: string;
    specialty?: string;
    district?: string;
  };
}

export default async function DoctorsPage({ searchParams }: PageProps) {
  const query = searchParams?.q || '';
  const specialtyFilter = searchParams?.specialty || 'all';
  const paramDistrict = searchParams?.district;
  const userDistrict = paramDistrict || null;

  let doctors: any[] = [];

  try {
    const dbDoctors = await db.doctor.findMany({
      where: {
        status: 'ACTIVE',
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
            district: {
              select: {
                id: true,
                nameBn: true,
                nameEn: true,
                slug: true,
                division: {
                  select: {
                    id: true,
                    nameBn: true,
                    nameEn: true,
                  },
                },
              },
            },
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
    });

    doctors = (dbDoctors || []).map((d: any) => {
      const v = d.createdAt ? new Date(d.createdAt).getTime() : 1;
      return {
        ...d,
        photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(d.id)}&v=${v}`,
      };
    });
  } catch (err) {
    console.error('Error fetching doctors:', err);
    doctors = FALLBACK_DOCTORS;
  }

  return (
    <DoctorsClientView
      initialDoctors={doctors}
      initialQuery={query}
      initialSpecialty={specialtyFilter}
      initialUserDistrict={userDistrict}
    />
  );
}
