import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { Video, ArrowLeft } from 'lucide-react';
import TelemedicineClientView from './TelemedicineClientView';

export const metadata: Metadata = {
  title: 'টেলিমেডিসিন | অনলাইন ভিডিও কনসালটেশন - CD Doctors',
  description: 'ঘরে বসেই দেশের সেরা বিশেষজ্ঞ চিকিৎসকদের সাথে সরাসরি ভিডিও কলে পরামর্শ নিন এবং ডিজিটাল প্রেসক্রিপশন সংগ্রহ করুন।',
};

export default function TelemedicinePage() {
  if (process.env.NODE_ENV === 'production') {
    return (
      <div className="min-h-[75vh] bg-slate-50/60 flex items-center justify-center px-4 py-12 pb-28 md:pb-12">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 shadow-xs p-7 sm:p-9 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center mx-auto text-sky-600">
            <Video className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200/80 text-[11px] font-bold tracking-wide uppercase">
              Coming Soon
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-nuvicaNavy-950 tracking-tight">
              Under Development
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
              Our Telemedicine video consultation service is currently under development. We are working to launch it soon.
            </p>
          </div>

          <div className="pt-1">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-bold text-xs sm:text-sm transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <TelemedicineClientView />;
}
