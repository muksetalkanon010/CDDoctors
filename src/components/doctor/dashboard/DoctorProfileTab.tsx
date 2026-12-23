'use client';

import React from 'react';

interface DoctorProfileForm {
  name: string;
  bmdcNumber: string;
  degrees: string;
  specialization: string;
  experienceYears: number;
  consultationFee: number;
  chamberRoom: string;
  chamberAddress: string;
  bio: string;
  phone: string;
  photoUrl: string;
  treatedDiseases: string;
  nameEn: string;
  degreesBn: string;
  specializationEn: string;
  designationBn: string;
  designationEn: string;
}

interface DoctorProfileTabProps {
  profileForm: DoctorProfileForm;
  setProfileForm: React.Dispatch<React.SetStateAction<DoctorProfileForm>>;
  profileLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export default function DoctorProfileTab({
  profileForm,
  setProfileForm,
  profileLoading,
  onSubmit,
}: DoctorProfileTabProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 space-y-4">
      <div className="border-b border-slate-100 pb-2.5">
        <h3 className="text-sm font-bold text-slate-900">প্রোফাইল ও ডিগ্রি তথ্য</h3>
        <p className="text-xs text-slate-500">রোগীদের জন্য সঠিক তথ্য ও ডিগ্রি আপডেট রাখুন।</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">ডাক্তারের নাম</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">BMDC রেজিস্ট্রেশন নম্বর</label>
            <input
              type="text"
              value={profileForm.bmdcNumber}
              onChange={(e) => setProfileForm({ ...profileForm, bmdcNumber: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">ডিগ্রি ও পদবী</label>
            <input
              type="text"
              value={profileForm.degrees}
              onChange={(e) => setProfileForm({ ...profileForm, degrees: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">স্পেশালাইজেশন</label>
            <input
              type="text"
              value={profileForm.specialization}
              onChange={(e) => setProfileForm({ ...profileForm, specialization: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">অভিজ্ঞতা (বছর)</label>
            <input
              type="number"
              value={profileForm.experienceYears}
              onChange={(e) =>
                setProfileForm({ ...profileForm, experienceYears: parseInt(e.target.value, 10) || 0 })
              }
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">মোবাইল নম্বর</label>
            <input
              type="text"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">প্রোফাইল ছবির লিংক (Photo URL)</label>
          <input
            type="text"
            value={profileForm.photoUrl}
            onChange={(e) => setProfileForm({ ...profileForm, photoUrl: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">চিকিৎসা প্রদানকৃত রোগসমূহ</label>
          <textarea
            value={profileForm.treatedDiseases}
            onChange={(e) => setProfileForm({ ...profileForm, treatedDiseases: e.target.value })}
            rows={2}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 font-medium focus:bg-white focus:outline-none"
          />
        </div>

        {/* Bilingual Prescription Pad Details */}
        <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5 space-y-3">
          <div className="border-b border-slate-200/70 pb-2">
            <h4 className="text-xs font-bold text-slate-900">প্রেসক্রিপশন প্যাড তথ্য (বাংলা ও ইংরেজি)</h4>
            <p className="text-[11px] text-slate-500">
              A4 প্রেসক্রিপশন প্রিন্টের উপরের দুই পাশে বাংলা ও ইংরেজি পরিচিতি দেখানোর জন্য।
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">ইংরেজি নাম (Name in English)</label>
              <input
                type="text"
                placeholder="Dr. A.S.M. Musa Kobir"
                value={profileForm.nameEn}
                onChange={(e) => setProfileForm({ ...profileForm, nameEn: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">ডিগ্রি (বাংলায়)</label>
              <input
                type="text"
                placeholder="এমবিবিএস (ডিএমসি), এমআরসিপি (ইউকে)"
                value={profileForm.degreesBn}
                onChange={(e) => setProfileForm({ ...profileForm, degreesBn: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">স্পেশালাইজেশন (ইংরেজিতে)</label>
              <input
                type="text"
                placeholder="Medicine Specialist"
                value={profileForm.specializationEn}
                onChange={(e) => setProfileForm({ ...profileForm, specializationEn: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">কর্মস্থল / মেডিকেল কলেজ (বাংলায়)</label>
              <input
                type="text"
                placeholder="কনসালটেন্ট (মেডিসিন), কুষ্টিয়া মেডিকেল কলেজ হাসপাতাল"
                value={profileForm.designationBn}
                onChange={(e) => setProfileForm({ ...profileForm, designationBn: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Designation &amp; Workplace / College (English)</label>
              <input
                type="text"
                placeholder="Consultant (Medicine), Kushtia Medical College Hospital, Kushtia"
                value={profileForm.designationEn}
                onChange={(e) => setProfileForm({ ...profileForm, designationEn: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-900 font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={profileLoading}
          className="px-4 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs cursor-pointer"
        >
          {profileLoading ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
        </button>
      </form>
    </div>
  );
}
