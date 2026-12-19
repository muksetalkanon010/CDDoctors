'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Stethoscope,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  Building2,
  Clock,
  Calendar,
  DollarSign
} from 'lucide-react';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';

interface AddDoctorModalProps {
  isOpen: boolean;
  onClose: () => void;
  hospitalId: string;
  hospitalName?: string;
  onDoctorAdded?: () => void;
  onSuccess?: () => void;
}

const DAYS = [
  { value: 0, label: 'রবিবার' },
  { value: 1, label: 'সোমবার' },
  { value: 2, label: 'মঙ্গলবার' },
  { value: 3, label: 'বুধবার' },
  { value: 4, label: 'বৃহস্পতিবার' },
  { value: 5, label: 'শুক্রবার' },
  { value: 6, label: 'শনিবার' },
];

export default function AddDoctorModal({
  isOpen,
  onClose,
  hospitalId,
  hospitalName = 'হাসপাতাল',
  onDoctorAdded,
  onSuccess,
}: AddDoctorModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [allDoctors, setAllDoctors] = useState<any[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any | null>(null);

  // Form State
  const [roomNumber, setRoomNumber] = useState('রুম ২০৪');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('20:00');
  const [consultationFee, setConsultationFee] = useState(500);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Load all doctors once on modal open
  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      setSelectedDoctor(null);
      setSearchTerm('');
      setLoadingSearch(true);
      fetch('/api/doctors?limit=50')
        .then((res) => res.json())
        .then((data) => {
          if (data.doctors) {
            setAllDoctors(data.doctors);
          }
        })
        .catch(console.error)
        .finally(() => setLoadingSearch(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredDoctors = allDoctors.filter((doc) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      doc.name?.toLowerCase().includes(term) ||
      doc.specialization?.toLowerCase().includes(term) ||
      doc.bmdcNumber?.toLowerCase().includes(term) ||
      doc.degrees?.toLowerCase().includes(term)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/hospital/affiliations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId,
          doctorId: selectedDoctor.id,
          roomNumber,
          dayOfWeek,
          startTime,
          endTime,
          consultationFee,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: 'success',
          message: `${selectedDoctor.name} সফলভাবে এই হাসপাতালের চেম্বার রোস্টারে যুক্ত হয়েছেন!`,
        });
        if (onDoctorAdded) onDoctorAdded();
        if (onSuccess) onSuccess();
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setFeedback({
          type: 'error',
          message: data.error || 'ডাক্তার যুক্ত করা সম্ভব হয়নি।',
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'নেটওয়ার্ক এরর হয়েছে।' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs font-bengali">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200/90 overflow-hidden animate-scaleUp">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                হাসপাতালে ডাক্তার যুক্ত করুন
              </h3>
              <p className="text-xs text-slate-400">
                {hospitalName} এর অফিসিয়াল চেম্বার রোস্টার
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          
          {feedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {!selectedDoctor ? (
            /* Step 1: Search and Select Doctor */
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ডাক্তারের নাম, বিএমডিসি নম্বর বা বিশেষজ্ঞতা দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  autoFocus
                />
              </div>

              <div className="text-[11px] font-bold text-slate-400 px-1">
                খুঁজে পাওয়া ডাক্তার ({filteredDoctors.length} জন)
              </div>

              {loadingSearch ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  ডাক্তার তালিকা লোড হচ্ছে...
                </div>
              ) : filteredDoctors.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                  কোনো ডাক্তার পাওয়া যায়নি। বানান চেক করুন।
                </div>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {filteredDoctors.map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDoctor(doc)}
                      className="p-3 rounded-2xl border border-slate-200/80 hover:border-sky-500 hover:bg-sky-50/40 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={doc.photoUrl || '/icons/official_verified_badge.png'}
                          alt={doc.name}
                          className="w-10 h-10 rounded-xl object-cover bg-slate-100 shrink-0 border border-slate-100"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-sky-700 transition-colors truncate">
                              {doc.name}
                            </h4>
                            <OfficialVerifiedBadge className="w-3.5 h-3.5 shrink-0" />
                          </div>
                          <p className="text-[11px] text-sky-700 font-bold truncate">
                            {doc.specialization}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            BMDC: {doc.bmdcNumber || 'N/A'} • {doc.degrees}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="py-1 px-3 rounded-lg bg-sky-600 text-white font-bold text-[11px] shrink-0 group-hover:bg-sky-700"
                      >
                        সিলেক্ট করুন
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Step 2: Configure Chamber Schedule */
            <form onSubmit={handleSubmit} className="space-y-3.5">
              
              {/* Selected Doctor Summary Card */}
              <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedDoctor.photoUrl || '/icons/official_verified_badge.png'}
                    alt={selectedDoctor.name}
                    className="w-10 h-10 rounded-xl object-cover bg-white shrink-0 border border-white"
                  />
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                      {selectedDoctor.name}
                    </h4>
                    <p className="text-[11px] text-sky-700 font-bold">
                      {selectedDoctor.specialization}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDoctor(null)}
                  className="text-xs text-sky-700 font-bold hover:underline cursor-pointer"
                >
                  পরিবর্তন করুন
                </button>
              </div>

              {/* Form Inputs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                    চেম্বার বার (Day)
                  </label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:border-sky-500"
                  >
                    {DAYS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                    চেম্বার রুম / স্যুট
                  </label>
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="যেমন: রুম ২০৪ (২য় তলা)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                    শুরুর সময় (Time)
                  </label>
                  <input
                    type="text"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="যেমন: 17:00 (বিকাল ৫টা)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                    শেষ সময়
                  </label>
                  <input
                    type="text"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    placeholder="যেমন: 20:00 (রাত ৮টা)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                    পরামর্শ ফি (৳ BDT)
                  </label>
                  <input
                    type="number"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedDoctor(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  ফিরে যান
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{submitting ? 'যুক্ত হচ্ছে...' : 'হাসপাতালে ডাক্তার যুক্ত করুন'}</span>
                </button>
              </div>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}
