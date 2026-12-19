'use client';

import React, { useState } from 'react';
import {
  Users,
  X,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Lock,
  Phone,
  User,
  Stethoscope,
  Shield
} from 'lucide-react';

interface AddStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  hospitalId: string;
  hospitalName?: string;
  doctorsList?: any[];
  onStaffAdded?: () => void;
  onSuccess?: () => void;
}

export default function AddStaffModal({
  isOpen,
  onClose,
  hospitalId,
  hospitalName = 'হাসপাতাল',
  doctorsList = [],
  onStaffAdded,
  onSuccess,
}: AddStaffModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('123456');
  const [role, setRole] = useState<'CENTRAL_RECEPTIONIST' | 'DOCTOR_ASSISTANT'>('CENTRAL_RECEPTIONIST');
  const [doctorId, setDoctorId] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/hospital/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId,
          name,
          phone,
          password,
          role,
          doctorId: role === 'DOCTOR_ASSISTANT' ? doctorId : null,
          notes,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFeedback({
          type: 'success',
          message: `স্টাফ "${name}" সফলভাবে নিয়োগ করা হয়েছে! তিনি এখন লগইন করতে পারবেন।`,
        });
        if (onStaffAdded) onStaffAdded();
        if (onSuccess) onSuccess();
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setFeedback({
          type: 'error',
          message: data.error || 'স্টাফ যুক্ত করা সম্ভব হয়নি।',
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
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200/90 overflow-hidden animate-scaleUp">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                নতুন রিসেপশনিস্ট / স্টাফ নিয়োগ
              </h3>
              <p className="text-xs text-slate-400">
                {hospitalName} এর রিসেপশন ও সহকারী ম্যানেজমেন্ট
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

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          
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

          {/* Role Picker */}
          <div>
            <label className="text-[11.5px] font-bold text-slate-700 block mb-1.5">
              স্টাফের পদবী ও কাজের পরিধি (Role)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                onClick={() => setRole('CENTRAL_RECEPTIONIST')}
                className={`p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                  role === 'CENTRAL_RECEPTIONIST'
                    ? 'border-sky-600 bg-sky-50/50 shadow-2xs'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={role === 'CENTRAL_RECEPTIONIST'}
                    onChange={() => setRole('CENTRAL_RECEPTIONIST')}
                    className="text-sky-600"
                  />
                  <span className="font-bold text-xs text-slate-900">
                    সেন্ট্রাল রিসেপশনিস্ট
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-500 pt-1 leading-snug">
                  পুরো হাসপাতালের সব ডাক্তারের সিরিয়াল ও কাউন্টার দেখতে পাবে।
                </p>
              </div>

              <div
                onClick={() => setRole('DOCTOR_ASSISTANT')}
                className={`p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                  role === 'DOCTOR_ASSISTANT'
                    ? 'border-sky-600 bg-sky-50/50 shadow-2xs'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={role === 'DOCTOR_ASSISTANT'}
                    onChange={() => setRole('DOCTOR_ASSISTANT')}
                    className="text-sky-600"
                  />
                  <span className="font-bold text-xs text-slate-900">
                    ডাক্তারের ব্যক্তিগত সহকারী
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-500 pt-1 leading-snug">
                  শুধুমাত্র নির্ধারিত নির্দিষ্ট ডাক্তারের চেম্বার ও রোগী কন্ট্রোল করতে পারবে।
                </p>
              </div>
            </div>
          </div>

          {/* If Doctor Assistant: Select Doctor */}
          {role === 'DOCTOR_ASSISTANT' && (
            <div>
              <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                কোন ডাক্তারের সহকারী হিসেবে নিয়োগ দিচ্ছেন?
              </label>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:border-sky-500"
                required={role === 'DOCTOR_ASSISTANT'}
              >
                <option value="">ডাক্তার নির্বাচন করুন...</option>
                {doctorsList.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.specialization})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Name & Phone Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                স্টাফের পূর্ণ নাম
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: মো. কামরুল হাসান"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
                মোবাইল নম্বর (লগইন আইডি)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017xxxxxxxx"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
              লগইন পাসওয়ার্ড (প্রাথমিক)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="পাসওয়ার্ড লিখুন"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                required
              />
            </div>
            <p className="text-[10px] text-slate-400 pt-1">
              স্টাফ তার মোবাইলে এই পাসওয়ার্ড দিয়ে ওপিডি ডেস্কে লগইন করতে পারবে।
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="text-[11.5px] font-bold text-slate-700 block mb-1">
              কাউন্টার নম্বর বা নোট (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="যেমন: কাউন্টার ১ / মেইন গেট ডেস্ক"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
            />
          </div>

          {/* Submit Action */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4 text-sky-400" />
              <span>{submitting ? 'সংরক্ষণ হচ্ছে...' : 'স্টাফ নিয়োগ সম্পন্ন করুন'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
