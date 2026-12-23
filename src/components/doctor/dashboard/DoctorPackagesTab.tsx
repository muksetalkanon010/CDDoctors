'use client';

import React from 'react';
import { Shield, Check, Users, MessageSquare, TrendingUp } from 'lucide-react';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';

interface DurationPackage {
  id: string;
  name: string;
  durationBn: string;
  desc: string;
  price: number;
  originalPrice: number;
  perMonthText: string;
  tag?: string;
  popular?: boolean;
  bestValue?: boolean;
  savings?: string;
  features: string[];
}

interface DoctorPackagesTabProps {
  doctor: any;
  isVerified: boolean;
  activePackage: DurationPackage | null | undefined;
  remainingDays: number;
  packages: DurationPackage[];
  selectedPkgId: string;
  setSelectedPkgId: (id: string) => void;
  purchaseLoading: string | null;
  onRechargeClick: () => void;
  onSubscribeMembership: (pkgId?: string) => void;
}

export default function DoctorPackagesTab({
  doctor,
  isVerified,
  activePackage,
  remainingDays,
  packages,
  selectedPkgId,
  setSelectedPkgId,
  purchaseLoading,
  onRechargeClick,
  onSubscribeMembership,
}: DoctorPackagesTabProps) {
  return (
    <div className="space-y-6">
      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900">প্ল্যাটফর্ম মেম্বারশিপ ও বিশেষজ্ঞ ভেরিফিকেশন</h3>
          <p className="text-xs text-slate-500 font-medium pt-0.5">
            ভেরিফাইড টিক ব্যাজ, আনলিমিটেড পেশেন্ট সিরিয়াল ও দেশব্যাপী অনলাইন কনসালটেশনের জন্য মেয়াদ নির্বাচন করুন।
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="text-xs text-slate-500 font-medium">ব্যালেন্স:</span>
          <span className="text-xs font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
            ৳ {doctor.walletBalance?.toLocaleString()} BDT
          </span>
          <button
            type="button"
            onClick={onRechargeClick}
            className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
          >
            + রিচার্জ
          </button>
        </div>
      </div>

      {/* Current Active Plan Status Banner */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isVerified
            ? 'bg-sky-50/70 border-sky-200 text-sky-950'
            : 'bg-slate-100/70 border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isVerified ? 'bg-sky-700 text-white shadow-xs' : 'bg-slate-200 text-slate-500'
            }`}
          >
            {isVerified ? <OfficialVerifiedBadge className="w-7 h-7" /> : <Shield className="w-6 h-6" />}
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-slate-900">
                {isVerified
                  ? `আপনার বর্তমান মেম্বারশিপ: ${activePackage?.name || 'ভেরিফাইড স্পেশালিস্ট'}`
                  : 'বর্তমান স্ট্যাটাস: ফ্রি ট্রায়াল অ্যাকাউন্ট'}
              </span>
              {isVerified && (
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  <span>সক্রিয়</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600">
              {isVerified
                ? `মেয়াদ শেষ হবে: ${new Date(doctor.subscriptionExpiresAt).toLocaleDateString('bn-BD')} (বাকি ${remainingDays} দিন)`
                : 'ভেরিফাইড টিক ব্যাজ ও আনলিমিটেড রোগী পেতে নিচের যেকোনো একটি প্ল্যান বেছে নিন।'}
            </p>
          </div>
        </div>

        {isVerified && (
          <div className="text-right shrink-0">
            <span className="text-xs font-semibold text-slate-500 block">স্ট্যাটাস</span>
            <span className="text-xs font-bold text-sky-800">ভেরিফাইড বিশেষজ্ঞ ✓</span>
          </div>
        )}
      </div>

      {/* 4-Column Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {packages.map((pkg) => {
          const isSelected = selectedPkgId === pkg.id;
          const isPopular = pkg.popular;
          const isBestValue = pkg.bestValue;

          return (
            <div
              key={pkg.id}
              onClick={() => setSelectedPkgId(pkg.id)}
              className={`relative bg-white rounded-2xl border transition-all cursor-pointer flex flex-col justify-between p-5 space-y-4 hover:shadow-md ${
                isSelected
                  ? 'border-sky-700 ring-2 ring-sky-700/20 shadow-xs'
                  : isPopular
                  ? 'border-sky-400/80 shadow-2xs'
                  : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              {/* Top Badges */}
              <div className="flex items-center justify-between gap-2 min-h-[22px]">
                {pkg.tag ? (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isPopular
                        ? 'bg-sky-100 text-sky-800 font-black'
                        : isBestValue
                        ? 'bg-emerald-100 text-emerald-800 font-black'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {pkg.tag}
                  </span>
                ) : (
                  <span />
                )}

                {pkg.savings && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.2 rounded-md">
                    {pkg.savings}
                  </span>
                )}
              </div>

              {/* Header & Price */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">{pkg.name}</h4>
                  <span className="text-xs font-semibold text-slate-500 font-mono">({pkg.durationBn})</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-tight min-h-[30px]">{pkg.desc}</p>

                <div className="pt-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-slate-900">৳ {pkg.price}</span>
                    {pkg.originalPrice > pkg.price && (
                      <span className="text-xs text-slate-400 line-through">৳ {pkg.originalPrice}</span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-sky-800 block mt-0.5">
                    {pkg.perMonthText}
                  </span>
                </div>
              </div>

              {/* Feature Checklist */}
              <div className="pt-3 border-t border-slate-100 space-y-2 flex-1">
                <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">প্ল্যান সুবিধাসমূহ:</p>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {pkg.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-2 text-[11.5px] leading-snug">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action Button on Each Card */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPkgId(pkg.id);
                    onSubscribeMembership(pkg.id);
                  }}
                  disabled={purchaseLoading === pkg.id}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 ${
                    isSelected || isPopular
                      ? 'bg-sky-700 hover:bg-sky-800 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  {purchaseLoading === pkg.id ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>সক্রিয় করুন — ৳{pkg.price}</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Platform Core Benefits Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          মেম্বারশিপের সাথে প্ল্যাটফর্মে যা যা পাচ্ছেন:
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1.5">
            <div className="w-7 h-7 rounded-lg bg-sky-50 flex items-center justify-center font-bold">
              <OfficialVerifiedBadge className="w-5 h-5" />
            </div>
            <h5 className="font-bold text-slate-900">ভেরিফাইড স্পেশালিস্ট ব্যাজ</h5>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              রোগীদের কাছে আপনার প্রোফাইল বিশ্বস্ত ও অফিশিয়াল বিশেষজ্ঞ হিসেবে চিহ্নিত হবে।
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
            <h5 className="font-bold text-slate-900">আনলিমিটেড পেশেন্ট সিরিয়াল</h5>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              চেম্বারের যত খুশি রোগী সরাসরি অনলাইনে সিরিয়াল বুকিং নিতে পারবে।
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <MessageSquare className="w-4 h-4" />
            </div>
            <h5 className="font-bold text-slate-900">অটোমেটেড SMS নোটিফিকেশন</h5>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              সিরিয়াল বুকিংয়ের সাথে সাথে রোগীর মোবাইলে কনফার্মেশন কোড পাঠানো হবে।
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1.5">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h5 className="font-bold text-slate-900">সার্চে অগ্রাধিকার</h5>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              আপনার জেলা ও স্পেশালাইজেশন সার্চে সাধারণ তালিকার সবার উপরে প্রদর্শিত হবেন।
            </p>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions (FAQ) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-3">
        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          সাধারণ প্রশ্ন ও উত্তর (FAQ)
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-slate-100 space-y-1">
            <p className="font-bold text-slate-900">পেমেন্ট কীভাবে সম্পন্ন করব?</p>
            <p className="text-[11.5px] text-slate-600">
              আপনার ওয়ালেটে bKash বা Nagad দিয়ে ব্যালেন্স রিচার্জ করে ১-ক্লিকেই যেকোনো প্ল্যান সক্রিয় করতে পারবেন।
            </p>
          </div>

          <div className="p-3 rounded-xl border border-slate-100 space-y-1">
            <p className="font-bold text-slate-900">একাধিক চেম্বারের জন্য কি আলাদা ফি লাগবে?</p>
            <p className="text-[11.5px] text-slate-600">
              না, একটি মেম্বারশিপ প্ল্যানেই আপনার সকল চেম্বার, হাসপাতাল ও অনলাইন ভিডিও শিডিউল অন্তর্ভুক্ত থাকবে।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
