'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

function BedsRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hospitalId = searchParams.get('hospitalId');

  useEffect(() => {
    const targetUrl = hospitalId 
      ? `/hospital/dashboard/settings?hospitalId=${hospitalId}`
      : '/hospital/dashboard/settings';
    router.replace(targetUrl);
  }, [router, hospitalId]);

  return (
    <div className="min-h-screen bg-slate-50 font-bengali flex flex-col items-center justify-center p-4 text-center">
      <div className="w-10 h-10 border-3 border-sky-600 border-t-transparent rounded-full animate-spin mb-3" />
      <p className="text-sm font-bold text-slate-700">সেটিংস পেজে নিয়ে যাওয়া হচ্ছে...</p>
      <p className="text-xs text-slate-400 mt-1">হাসপাতালের বেড ও কেবিন সক্ষমতা এখন সেটিংস থেকে সহজে পরিচালনা করা যায়।</p>
    </div>
  );
}

export default function BedsRedirectPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">লোড হচ্ছে...</div>}>
      <BedsRedirectContent />
    </Suspense>
  );
}
