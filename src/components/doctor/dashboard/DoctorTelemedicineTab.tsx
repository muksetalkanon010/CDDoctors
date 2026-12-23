'use client';

import React from 'react';
import Link from 'next/link';
import { Video, Phone, Calendar, Clock, FileText } from 'lucide-react';

interface DoctorTelemedicineTabProps {
  doctor: any;
  isTelemedicineOnline: boolean;
  setIsTelemedicineOnline: (val: boolean) => void;
  showToast: (type: 'success' | 'error', text: string) => void;
  fetchDoctorData: () => void;
}

export default function DoctorTelemedicineTab({
  doctor,
  isTelemedicineOnline,
  setIsTelemedicineOnline,
  showToast,
  fetchDoctorData,
}: DoctorTelemedicineTabProps) {
  const completedTeleCount =
    doctor.appointments?.filter((a: any) => a.status === 'COMPLETED' && a.isTelemedicine).length || 0;
  const teleFee = doctor.telemedicineFee || 500;

  return (
    <div className="space-y-5">
      {/* Telemedicine Status & Settings Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">টেলিমেডিসিন ভার্চুয়াল চেম্বার</h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 ${
                  isTelemedicineOnline
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isTelemedicineOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>{isTelemedicineOnline ? 'অনলাইন চালু' : 'অফলাইন বন্ধ'}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              সারা দেশের রোগীদের সাথে সরাসরি ব্রাউজারে এইচডি ভিডিও কলে পরামর্শ দিন।
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              const nextState = !isTelemedicineOnline;
              setIsTelemedicineOnline(nextState);
              try {
                const res = await fetch('/api/doctor/profile', {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ isTelemedicineAvailable: nextState }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.success) {
                  setIsTelemedicineOnline(!nextState);
                  showToast('error', data.error || 'স্ট্যাটাস আপডেট করা যায়নি');
                  return;
                }
                showToast(
                  'success',
                  nextState ? 'অনলাইন চেম্বার সফলভাবে চালু করা হয়েছে' : 'অনলাইন চেম্বার সাময়িকভাবে বন্ধ করা হয়েছে'
                );
                fetchDoctorData();
              } catch {
                setIsTelemedicineOnline(!nextState);
                showToast('error', 'স্ট্যাটাস আপডেট করা যায়নি');
              }
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5 ${
              isTelemedicineOnline
                ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isTelemedicineOnline ? 'bg-rose-500' : 'bg-white'}`} />
            <span>{isTelemedicineOnline ? 'অনলাইন চেম্বার বন্ধ করুন' : 'অনলাইন চেম্বার চালু করুন'}</span>
          </button>
        </div>

        {/* Consultation Fee & Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-[11px] font-bold text-slate-500">ভিডিও কনসালটেশন ফি</span>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-slate-900">৳ {teleFee}</span>
              <button
                type="button"
                onClick={async () => {
                  const newFee = prompt('নতুন টেলিমেডিসিন ভিজিট ফি (টাকায়) লিখুন:', String(teleFee));
                  if (newFee && !isNaN(Number(newFee))) {
                    try {
                      const res = await fetch('/api/doctor/profile', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ telemedicineFee: parseInt(newFee, 10) }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (!res.ok || !data.success) {
                        showToast('error', data.error || 'ফি আপডেট করা যায়নি');
                        return;
                      }
                      showToast('success', 'ভিজিট ফি আপডেট হয়েছে');
                      fetchDoctorData();
                    } catch {
                      showToast('error', 'ফি আপডেট করা যায়নি');
                    }
                  }
                }}
                className="text-[11px] text-sky-700 font-bold hover:underline cursor-pointer"
              >
                পরিবর্তন
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-[11px] font-bold text-slate-500">অনলাইন কনসালটেশন সম্পন্ন</span>
            <p className="text-lg font-black text-emerald-700">{completedTeleCount} জন</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-[11px] font-bold text-slate-500">টেলিমেডিসিন আয়</span>
            <p className="text-lg font-black text-sky-800">৳ {(completedTeleCount * teleFee).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Telemedicine Appointments Queue */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
            <h4 className="text-sm font-bold text-slate-900">ভিডিও কনসালটেশন বুকিং তালিকা</h4>
          </div>
          <span className="text-xs font-bold text-slate-400">মোট: {doctor.appointments?.length || 0} জন</span>
        </div>

        <div className="space-y-3">
          {(doctor.appointments || []).length > 0 ? (
            (doctor.appointments || []).slice(0, 10).map((apt: any) => (
              <div
                key={apt.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{apt.patientName}</span>
                    <span className="text-slate-400 font-medium">
                      ({apt.patientAge || 25}y, {apt.patientGender || 'পুরুষ'})
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-mono font-bold">
                      {apt.appointmentCode || 'TELE-ACTIVE'}
                    </span>
                  </div>
                  <p className="text-slate-500 text-xs flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" /> {apt.patientPhone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" /> {apt.appointmentDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" /> {apt.timeSlot || 'সন্ধ্যা ৭:০০'}
                    </span>
                  </p>
                  {apt.visitReason && (
                    <p className="text-slate-700 text-xs bg-white px-2.5 py-1 rounded-lg border border-slate-200 inline-block">
                      সমস্যা: {apt.visitReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0">
                  <Link
                    href={`/telemedicine/room/${apt.appointmentCode || apt.id}`}
                    target="_blank"
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>ভিডিও কল শুরু</span>
                  </Link>

                  <Link
                    href={`/doctor/prescription?appointmentId=${apt.appointmentCode || apt.id}&patientName=${encodeURIComponent(apt.patientName || '')}&patientPhone=${encodeURIComponent(apt.patientPhone || '')}&patientAge=${apt.patientAge || ''}&patientGender=${encodeURIComponent(apt.patientGender || '')}&doctorId=${doctor.id}`}
                    target="_blank"
                    className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-sky-600" />
                    <span>প্রেসক্রিপশন দিন</span>
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="py-12 text-center space-y-2">
              <Video className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500 font-medium">
                বর্তমানে কোনো রোগী ভিডিও কনসালটেশনের জন্য অপেক্ষারত নেই।
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
