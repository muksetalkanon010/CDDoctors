import { Metadata } from 'next';
import { getCachedHospitalsList } from '@/lib/cachedData';
import HospitalsClientView from './HospitalsClientView';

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

  const hospitals = await getCachedHospitalsList();

  return (
    <HospitalsClientView
      initialHospitals={hospitals}
      initialQuery={query}
      initialType={typeFilter}
      initialUserDistrict={userDistrict}
    />
  );
}

