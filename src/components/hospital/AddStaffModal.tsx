'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Lock,
  Phone,
  User,
  ChevronDown,
  Check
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
  hospitalName = 'Hospital',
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
  const [doctorDropdownOpen, setDoctorDropdownOpen] = useState(false);
  const doctorDropdownRef = useRef<HTMLDivElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 220);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (doctorDropdownRef.current && !doctorDropdownRef.current.contains(e.target as Node)) {
        setDoctorDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const selectedDoctor = doctorsList.find((d) => d.id === doctorId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'DOCTOR_ASSISTANT' && !doctorId) {
      setFeedback({ type: 'error', message: 'Please select a doctor.' });
      return;
    }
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
          message: `Staff "${name}" added successfully.`,
        });
        if (onStaffAdded) onStaffAdded();
        if (onSuccess) onSuccess();
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to add staff.',
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200 ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200/90 overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
        }`}
      >
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                Add New Staff
              </h3>
              <p className="text-xs text-slate-400">
                Reception & assistant access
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
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Role
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRole('CENTRAL_RECEPTIONIST');
                  setDoctorDropdownOpen(false);
                }}
                className={`p-3 rounded-2xl border text-left cursor-pointer transition-all duration-250 ease-out active:scale-[0.98] ${
                  role === 'CENTRAL_RECEPTIONIST'
                    ? 'border-sky-600 bg-sky-50/60 ring-2 ring-sky-600/15 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors duration-200 ${
                    role === 'CENTRAL_RECEPTIONIST' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full bg-white transition-transform duration-200 ${
                      role === 'CENTRAL_RECEPTIONIST' ? 'scale-100' : 'scale-0'
                    }`} />
                  </span>
                  <span className={`font-bold text-xs transition-colors duration-200 ${
                    role === 'CENTRAL_RECEPTIONIST' ? 'text-sky-950' : 'text-slate-900'
                  }`}>
                    Central Receptionist
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 pt-1 leading-snug">
                  Manages OPD counters & serials for all doctors.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('DOCTOR_ASSISTANT')}
                className={`p-3 rounded-2xl border text-left cursor-pointer transition-all duration-250 ease-out active:scale-[0.98] ${
                  role === 'DOCTOR_ASSISTANT'
                    ? 'border-sky-600 bg-sky-50/60 ring-2 ring-sky-600/15 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors duration-200 ${
                    role === 'DOCTOR_ASSISTANT' ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full bg-white transition-transform duration-200 ${
                      role === 'DOCTOR_ASSISTANT' ? 'scale-100' : 'scale-0'
                    }`} />
                  </span>
                  <span className={`font-bold text-xs transition-colors duration-200 ${
                    role === 'DOCTOR_ASSISTANT' ? 'text-sky-950' : 'text-slate-900'
                  }`}>
                    Doctor Assistant
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 pt-1 leading-snug">
                  Manages chambers & serials for one assigned doctor.
                </p>
              </button>
            </div>
          </div>

          {/* Smooth Animated Doctor Selector when Doctor Assistant is selected */}
          <div
            className={`grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              role === 'DOCTOR_ASSISTANT'
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0 pointer-events-none !mt-0'
            }`}
          >
            <div className={doctorDropdownOpen ? 'overflow-visible' : 'overflow-hidden'}>
              <div ref={doctorDropdownRef} className="relative pt-0.5">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Select Doctor
                </label>
                <button
                  type="button"
                  onClick={() => setDoctorDropdownOpen((prev) => !prev)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between transition-all cursor-pointer bg-white ${
                    doctorDropdownOpen ? 'border-sky-500 ring-2 ring-sky-500/15' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className={selectedDoctor ? 'text-slate-900' : 'text-slate-400 font-medium'}>
                    {selectedDoctor ? `${selectedDoctor.name} (${selectedDoctor.specialization})` : 'Choose a doctor...'}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${doctorDropdownOpen ? 'rotate-180 text-sky-600' : ''}`} />
                </button>

                <div
                  className={`grid transition-all duration-200 ease-out origin-top ${
                    doctorDropdownOpen ? 'grid-rows-[1fr] opacity-100 mt-1.5' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg py-1">
                      {doctorsList.length === 0 ? (
                        <div className="px-3.5 py-2.5 text-xs text-slate-400">No doctors available</div>
                      ) : (
                        doctorsList.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => {
                              setDoctorId(doc.id);
                              setDoctorDropdownOpen(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-sky-50 transition-colors cursor-pointer ${
                              doctorId === doc.id ? 'bg-sky-50/80 text-sky-700 font-bold' : 'text-slate-700 font-medium'
                            }`}
                          >
                            <span className="truncate">{doc.name} ({doc.specialization})</span>
                            {doctorId === doc.id && <Check className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Name & Phone Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Kamrul Hasan"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Phone Number (Login ID)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017xxxxxxxx"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Login Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
                required
              />
            </div>
            <p className="text-[11px] text-slate-400 pt-1">
              Staff can use this password to log in to the OPD desk.
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Counter or Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Counter 1 / Main Desk"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
            />
          </div>

          {/* Submit Action */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : 'Add Staff'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
