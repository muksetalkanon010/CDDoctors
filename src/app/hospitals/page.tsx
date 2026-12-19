import { Metadata } from 'next';
import { db } from '@/lib/db';
import HospitalsClientView from './HospitalsClientView';
import { FALLBACK_HOSPITALS } from '@/lib/staticHospitalData';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'বাংলাদেশের সেরা হাসপাতাল ও ডায়াগনস্টিক সেন্টারের তালিকা | CD Doctors',
  description: 'বাংলাদেশের শীর্ষ প্রাইভেট ও সরকারি হাসপাতাল, ক্লিনিক এবং ডায়াগনস্টিক সেন্টারের আইসিইউ, বেড প্রাপ্যতা, বিশেষজ্ঞ ডাক্তার ও জরুরি যোগাযোগ নম্বর।',
  keywords: [
    'বাংলাদেশের হাসপাতাল তালিকা',
    'প্রাইভেট ক্লিনিক ও ডায়াগনস্টিক সেন্টার',
    'হাসপাতাল জরুরি নম্বর',
    'আইসিইউ বেড বাংলাদেশ',
    'Hospitals in Bangladesh',
    'Diagnostic Centers in Bangladesh',
  ],
  alternates: {
    canonical: 'https://www.cddoctors.online/hospitals',
  },
};


interface PageProps {
  searchParams?: {
    q?: string;
    type?: string;
    district?: string;
  };
}

export default async function HospitalsPage({ searchParams }: PageProps) {
  const query = searchParams?.q || '';
  const typeFilter = searchParams?.type || 'all';
  const paramDistrict = searchParams?.district;
  const userDistrict = paramDistrict || null;

  let hospitals: any[] = [];

  try {
    const dbHospitals = await db.hospital.findMany({
      where: {
        status: { in: ['ACTIVE', 'APPROVED'] },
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
        facilities: { select: { id: true, facilityName: true } },
        _count: { select: { doctors: true, departments: true, reviews: true } },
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
    console.error('Error fetching hospitals on Vercel, using fallback:', err);
    hospitals = FALLBACK_HOSPITALS;
  }

  return (
    <HospitalsClientView
      initialHospitals={hospitals}
      initialQuery={query}
      initialType={typeFilter}
      initialUserDistrict={userDistrict}
    />
  );
}

