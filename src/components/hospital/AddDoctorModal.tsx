'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Stethoscope,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Check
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
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export default function AddDoctorModal({
  isOpen,
  onClose,
  hospitalId,
  hospitalName = 'Hospital',
  onDoctorAdded,
  onSuccess,
}: AddDoctorModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [allDoctors, setAllDoctors] = useState<any[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<any | null>(null);

  // Form State
  const [roomNumber, setRoomNumber] = useState('Room 204');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [isDayDropdownOpen, setIsDayDropdownOpen] = useState(false);
  const dayDropdownRef = useRef<HTMLDivElement>(null);
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('20:00');
  const [consultationFee, setConsultationFee] = useState(500);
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
      if (dayDropdownRef.current && !dayDropdownRef.current.contains(e.target as Node)) {
        setIsDayDropdownOpen(false);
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

  // Load all doctors once on modal open
  useEffect(() => {
    if (isOpen) {
      setFeedback(null);
      setSelectedDoctor(null);
      setSearchTerm('');
      setIsDayDropdownOpen(false);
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

  if (!shouldRender) return null;

  const selectedDayLabel = DAYS.find((d) => d.value === dayOfWeek)?.label || 'Monday';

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
          message: `${selectedDoctor.name} added to chamber roster.`,
        });
        if (onDoctorAdded) onDoctorAdded();
        if (onSuccess) onSuccess();
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setFeedback({
          type: 'error',
          message: data.error || 'Failed to add doctor.',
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
        className={`bg-white rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200/90 overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
        }`}
      >
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                Add Doctor
              </h3>
              <p className="text-xs text-slate-400">
                Chamber roster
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
                  placeholder="Search by name, BMDC, or specialty..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all"
                  autoFocus
                />
              </div>

              <div className="text-[11px] font-bold text-slate-400 px-1">
                Doctors Found ({filteredDoctors.length})
              </div>

              {loadingSearch ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Loading doctors...
                </div>
              ) : filteredDoctors.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                  No doctors found.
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
                        className="py-1.5 px-3 rounded-xl bg-sky-600 text-white font-bold text-[11px] shrink-0 group-hover:bg-sky-700 transition-colors cursor-pointer"
                      >
                        Select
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
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={selectedDoctor.photoUrl || '/icons/official_verified_badge.png'}
                    alt={selectedDoctor.name}
                    className="w-10 h-10 rounded-xl object-cover bg-white shrink-0 border border-white"
                  />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                      {selectedDoctor.name}
                    </h4>
                    <p className="text-[11px] text-sky-700 font-bold truncate">
                      {selectedDoctor.specialization}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDoctor(null)}
                  className="text-xs text-sky-700 font-bold hover:underline cursor-pointer shrink-0"
                >
                  Change
                </button>
              </div>

              {/* Form Inputs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div ref={dayDropdownRef} className="relative">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Chamber Day
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsDayDropdownOpen((prev) => !prev)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between transition-all cursor-pointer bg-white ${
                      isDayDropdownOpen ? 'border-sky-500 ring-2 ring-sky-500/15' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-slate-900">{selectedDayLabel}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isDayDropdownOpen ? 'rotate-180 text-sky-600' : ''}`} />
                  </button>

                  <div
                    className={`absolute left-0 right-0 top-full mt-1.5 z-50 grid transition-all duration-200 ease-out origin-top ${
                      isDayDropdownOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg py-1">
                        {DAYS.map((d) => (
                          <button
                            key={d.value}
                            type="button"
                            onClick={() => {
                              setDayOfWeek(d.value);
                              setIsDayDropdownOpen(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-sky-50 transition-colors cursor-pointer ${
                              dayOfWeek === d.value ? 'bg-sky-50/80 text-sky-700 font-bold' : 'text-slate-700 font-medium'
                            }`}
                          >
                            <span>{d.label}</span>
                            {dayOfWeek === d.value && <Check className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Room Number
                  </label>
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. Room 204"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Start Time
                  </label>
                  <input
                    type="text"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="e.g. 17:00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    End Time
                  </label>
                  <input
                    type="text"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    placeholder="e.g. 20:00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Consultation Fee (৳)
                  </label>
                  <input
                    type="number"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
                    required
                  />
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedDoctor(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{submitting ? 'Adding...' : 'Add Doctor'}</span>
                </button>
              </div>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}
