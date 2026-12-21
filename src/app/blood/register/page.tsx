'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Heart,
  ArrowLeft,
  ShieldCheck,
  MapPin,
  ChevronDown,
  Check,
  Trash2,
} from 'lucide-react';
import DistrictSelectDropdown, { ALL_64_DISTRICTS } from '@/components/DistrictSelectDropdown';
import { getUpazilasForDistrict } from '@/lib/bangladeshLocations';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function BloodDonorRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditMode = searchParams?.get('mode') === 'edit';

  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    bloodGroup: 'O+',
    age: '',
    gender: 'পুরুষ',
    district: 'চুয়াডাঙ্গা',
    area: 'চুয়াডাঙ্গা সদর',
    lastDonationDate: '',
    availability: 'available',
    consent: true,
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState(false);
  const [phoneShakeKey, setPhoneShakeKey] = useState(0);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const [ageError, setAgeError] = useState(false);
  const [ageShakeKey, setAgeShakeKey] = useState(0);
  const ageInputRef = useRef<HTMLInputElement>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [upazilaOpen, setUpazilaOpen] = useState(false);
  const upazilaDropdownRef = useRef<HTMLDivElement>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (upazilaDropdownRef.current && !upazilaDropdownRef.current.contains(e.target as Node)) {
        setUpazilaOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('no-scrollbar-page');
    return () => {
      document.documentElement.classList.remove('no-scrollbar-page');
    };
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const meRes = await fetch('/api/auth/me', { cache: 'no-store' });
        const meData = await meRes.json();
        if (!meData.user) {
          setCurrentUser(null);
          return;
        }
        setCurrentUser(meData.user);

        if (isEditMode) {
          const profRes = await fetch('/api/blood/profile', { cache: 'no-store' });
          const profData = await profRes.json();
          if (profRes.ok && profData.donor) {
            const d = profData.donor;
            const matchedDist =
              ALL_64_DISTRICTS.find((dist) => d.address?.includes(dist.nameBn))?.nameBn ||
              meData.user.district ||
              'চুয়াডাঙ্গা';
            setFormData((prev) => ({
              ...prev,
              fullName: d.fullName || '',
              phone: d.phone || '',
              bloodGroup: d.bloodGroup || 'O+',
              age: d.age ? String(d.age) : '',
              gender: d.gender || 'পুরুষ',
              district: matchedDist,
              area: d.area || getUpazilasForDistrict(matchedDist)[0] || 'সদর',
              lastDonationDate: d.lastDonationDate || '',
              availability: d.availability || 'available',
              consent: true,
            }));
            return;
          }
        }

        const dist = meData.user.district || 'চুয়াডাঙ্গা';
        const upazilas = getUpazilasForDistrict(dist);
        setFormData((prev) => ({
          ...prev,
          fullName: meData.user.name || prev.fullName,
          phone: meData.user.phone || prev.phone,
          district: dist,
          area: upazilas[0] || 'সদর',
          gender:
            meData.user.gender === 'FEMALE' ||
            meData.user.gender === 'Female' ||
            meData.user.gender === 'মহিলা'
              ? 'মহিলা'
              : 'পুরুষ',
        }));
      } catch {
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    }
    init();
  }, [isEditMode]);

  const upazilaList = useMemo(() => {
    const list = getUpazilasForDistrict(formData.district);
    return [...list].sort((a, b) => a.localeCompare(b, 'bn'));
  }, [formData.district]);

  const handleDistrictChange = (districtBn: string) => {
    const resolved = districtBn === 'সকল জেলা' ? 'চুয়াডাঙ্গা' : districtBn;
    const upazilas = getUpazilasForDistrict(resolved);
    const sorted = [...upazilas].sort((a, b) => a.localeCompare(b, 'bn'));
    setFormData((prev) => ({
      ...prev,
      district: resolved,
      area: sorted[0] || 'সদর',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.fullName.trim()) {
      setErrorMessage('অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।');
      return;
    }

    const cleanedPhone = formData.phone.trim();
    if (!/^01\d{9}$/.test(cleanedPhone)) {
      setPhoneError(true);
      setPhoneShakeKey((k) => k + 1);
      phoneInputRef.current?.focus();
      return;
    }

    if (!formData.age.trim()) {
      setAgeError(true);
      setAgeShakeKey((k) => k + 1);
      ageInputRef.current?.focus();
      return;
    }

    const numAge = Number(formData.age);
    if (isNaN(numAge) || numAge < 18 || numAge > 65) {
      setAgeError(true);
      setAgeShakeKey((k) => k + 1);
      ageInputRef.current?.focus();
      setErrorMessage(
        numAge > 65
          ? 'রক্তদাতার বয়স সর্বোচ্চ ৬৫ বছরের মধ্যে হতে হবে।'
          : 'রক্তদাতার বয়স অবশ্যই ১৮ বছর বা তার বেশি হতে হবে।'
      );
      return;
    }

    if (!isEditMode && !formData.consent) {
      setErrorMessage('নিবন্ধনের জন্য আপনাকে শর্তাবলী ও সম্মতিতে টিক দিতে হবে।');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(isEditMode ? '/api/blood/profile' : '/api/blood/register', {
        method: isEditMode ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'তথ্য সংরক্ষণ করা যায়নি');
      }
      setSubmittedSuccess(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'কোনো সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDonor = async () => {
    try {
      setDeleting(true);
      const res = await fetch('/api/blood/profile', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'প্রোফাইল ডিলিট করা যায়নি');
      }
      router.push('/blood');
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'ডিলিট করা যায়নি');
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 font-bengali">
        <Loader2 className="w-7 h-7 animate-spin text-rose-600 mb-2" />
        <p className="text-xs font-semibold text-slate-500">তথ্য যাচাই হচ্ছে...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-24 pt-4 sm:pt-8 px-4 font-bengali">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Desktop Back Bar */}
        <div className="hidden md:flex items-center justify-between">
          <Link
            href="/blood"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>রক্তদান নেটওয়ার্কে ফিরুন</span>
          </Link>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 space-y-5">
          {!currentUser ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center mx-auto text-rose-600">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-xs mx-auto">
                <h2 className="text-base font-black text-slate-900">সাইন-ইন প্রয়োজন</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  রক্তদাতা হিসেবে আপনার প্রোফাইল যুক্ত করতে অনুগ্রহ করে আগে আপনার অ্যাকাউন্টে প্রবেশ করুন।
                </p>
              </div>
              <Link
                href="/login?callbackUrl=/blood/register"
                className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm transition"
              >
                সাইন-ইন / অ্যাকাউন্ট তৈরি করুন
              </Link>
            </div>
          ) : submittedSuccess ? (
            <div className="py-8 text-center space-y-4">
              <div className="space-y-1.5 max-w-xs mx-auto">
                <h2 className="text-lg font-black text-slate-900">
                  {isEditMode ? 'প্রোফাইল আপডেট হয়েছে!' : 'নিবন্ধন সফল হয়েছে!'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                  {isEditMode
                    ? 'আপনার রক্তদাতা প্রোফাইলের তথ্য সফলভাবে আপডেট করা হয়েছে।'
                    : 'আপনার তথ্য রক্তদাতা নেটওয়ার্কে সংরক্ষিত হয়েছে। মহৎ এই কাজের জন্য আন্তরিক ধন্যবাদ!'}
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => router.push('/blood')}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 active:scale-[0.99] text-white font-extrabold text-sm shadow-xs transition-all cursor-pointer"
                >
                  রক্তদাতা তালিকায় ফিরে যান
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {errorMessage && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200/80 text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Blood Group */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  রক্তের গ্রুপ নির্বাচন করুন *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {BLOOD_GROUPS.map((bg) => {
                    const isSelected = formData.bloodGroup === bg;
                    return (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, bloodGroup: bg }))}
                        className={`h-10 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer border ${
                          isSelected
                            ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                            : 'bg-slate-50 hover:bg-white text-slate-700 border-slate-200/80'
                        }`}
                      >
                        {bg}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">পূর্ণ নাম *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  required
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-rose-500 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none"
                />
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">মোবাইল নম্বর *</label>
                <input
                  key={phoneShakeKey}
                  ref={phoneInputRef}
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => {
                    setPhoneError(false);
                    setFormData((prev) => ({
                      ...prev,
                      phone: e.target.value.replace(/\D/g, '').slice(0, 11),
                    }));
                  }}
                  placeholder="01XXXXXXXXX"
                  maxLength={11}
                  required
                  className={`w-full px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none transition-colors ${
                    phoneError
                      ? 'bg-rose-50/50 border-2 border-rose-500 ring-4 ring-rose-500/10 animate-field-shake'
                      : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-rose-500'
                  }`}
                />
              </div>

              {/* Age & Gender */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">বয়স *</label>
                  <input
                    key={ageShakeKey}
                    ref={ageInputRef}
                    type="number"
                    min={18}
                    max={65}
                    value={formData.age}
                    onChange={(e) => {
                      setAgeError(false);
                      setErrorMessage(null);
                      setFormData((prev) => ({ ...prev, age: e.target.value }));
                    }}
                    placeholder="যেমন: ২৫"
                    required
                    className={`w-full px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none transition-colors ${
                      ageError
                        ? 'bg-rose-50/50 border-2 border-rose-500 ring-4 ring-rose-500/10 animate-field-shake'
                        : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-rose-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">লিঙ্গ *</label>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        gender: prev.gender === 'পুরুষ' ? 'মহিলা' : 'পুরুষ',
                      }))
                    }
                    className="w-full px-3.5 py-3 rounded-2xl bg-slate-50/80 hover:bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 text-left cursor-pointer transition"
                  >
                    {formData.gender}
                  </button>
                </div>
              </div>

              {/* District & Upazila (Both Open Upward) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DistrictSelectDropdown
                  value={formData.district}
                  onChange={handleDistrictChange}
                  label="জেলা *"
                  openDirection="up"
                  accent="rose"
                />

                <div className="space-y-1.5 relative select-none" ref={upazilaDropdownRef}>
                  <label className="text-xs font-bold text-slate-700 block">উপজেলা / এলাকা *</label>
                  <button
                    type="button"
                    onClick={() => setUpazilaOpen((prev) => !prev)}
                    className={`w-full flex items-center justify-between rounded-2xl bg-slate-50/90 hover:bg-white border transition-all duration-200 px-3.5 py-3 shadow-2xs group cursor-pointer text-left ${
                      upazilaOpen
                        ? 'border-sky-500 bg-white ring-4 ring-sky-500/10'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <MapPin className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors shrink-0" />
                      <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        {formData.area}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                        upazilaOpen ? 'rotate-180 text-sky-600' : ''
                      }`}
                    />
                  </button>

                  {upazilaOpen && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 z-[9999] bg-white rounded-2xl border border-slate-200/90 shadow-[0_14px_40px_-10px_rgba(15,23,42,0.16)] p-2 animate-in fade-in zoom-in-95 duration-150 origin-bottom">
                      <div className="max-h-52 overflow-y-auto space-y-0.5 overscroll-contain pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
                        {upazilaList.map((u) => {
                          const isSelected = formData.area === u;
                          return (
                            <button
                              key={u}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, area: u }));
                                setUpazilaOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-sky-50 text-sky-700 font-bold'
                                  : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                              }`}
                            >
                              <span className="truncate">{u}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Consent (Create mode only) */}
              {!isEditMode && (
                <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.consent}
                    onChange={(e) => setFormData((prev) => ({ ...prev, consent: e.target.checked }))}
                    className="mt-0.5 w-4 h-4 accent-rose-600 cursor-pointer"
                  />
                  <span className="text-[11.5px] text-slate-600 font-medium leading-relaxed">
                    আমি স্বেচ্ছায় রক্তদানে আগ্রহী এবং জরুরি প্রয়োজনে রোগীর পরিবার আমার নম্বরে যোগাযোগ করতে পারবে।
                  </span>
                </label>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-[0.99] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isEditMode ? 'আপডেট হচ্ছে...' : 'নিবন্ধন জমা হচ্ছে...'}</span>
                  </>
                ) : (
                  <>
                    <Heart className="w-4 h-4 fill-white text-white" />
                    <span>{isEditMode ? 'প্রোফাইল আপডেট করুন' : 'নিবন্ধন সম্পন্ন করুন'}</span>
                  </>
                )}
              </button>

              {/* Delete Donor Profile (Edit mode only) */}
              {isEditMode && (
                <div className="pt-2 border-t border-slate-100">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full py-2.5 rounded-2xl bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200/80 hover:border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ডোনার প্রোফাইল ডিলিট করুন</span>
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5 text-center">
                      <p className="text-xs font-bold text-rose-800">
                        আপনি কি নিশ্চিতভাবে ডোনার প্রোফাইল ডিলিট করতে চান?
                      </p>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          disabled={deleting}
                          className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                        >
                          বাতিল
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteDonor}
                          disabled={deleting}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer disabled:opacity-60"
                        >
                          {deleting ? 'ডিলিট হচ্ছে...' : 'হ্যাঁ, ডিলিট করুন'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BloodDonorRegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center p-6">
          <Loader2 className="w-7 h-7 animate-spin text-rose-600" />
        </div>
      }
    >
      <BloodDonorRegisterContent />
    </Suspense>
  );
}
