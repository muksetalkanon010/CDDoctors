'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Building2,
  Stethoscope,
  Bed,
  Settings,
  Plus,
  UserPlus,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  PhoneCall,
  MapPin,
  ShieldCheck,
  Search,
  SlidersHorizontal,
  X,
  Save,
  Check,
  Minus,
  ChevronRight
} from 'lucide-react';
import HospitalPortalNavbar from '@/components/hospital/HospitalPortalNavbar';
import AddDoctorModal from '@/components/hospital/AddDoctorModal';
import AddStaffModal from '@/components/hospital/AddStaffModal';
import DoctorCardItem from '@/components/DoctorCardItem';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';

function HospitalDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialHospitalId = searchParams.get('hospitalId') || '';

  const [hospitalsList, setHospitalsList] = useState<any[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(initialHospitalId);
  const [hospitalData, setHospitalData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [stats, setStats] = useState<any>({
    totalDoctors: 0,
    pendingRequestsCount: 0,
    todayAppointmentsCount: 0,
    facilitiesCount: 0,
  });

  const [pendingAffiliations, setPendingAffiliations] = useState<any[]>([]);
  const [approvedDoctors, setApprovedDoctors] = useState<any[]>([]);
  const [staffCount, setStaffCount] = useState<number>(0);
  const [doctorSearch, setDoctorSearch] = useState<string>('');
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Capacity state
  const [capacity, setCapacity] = useState<any>(null);

  // Modals state
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Load Dashboard Data
  const loadData = async (hId?: string) => {
    setLoading(true);
    setFeedbackMessage(null);
    try {
      const targetId = hId || selectedHospitalId;
      const url = targetId ? `/api/hospital/dashboard?hospitalId=${targetId}` : '/api/hospital/dashboard';
      const res = await fetch(url);
      const data = await res.json();

      if (data.success) {
        setHospitalData(data.hospital);
        setHospitalsList(data.hospitalsList || []);
        if (!selectedHospitalId && data.hospital?.id) {
          setSelectedHospitalId(data.hospital.id);
        }
        setStats(data.stats || {});
        setPendingAffiliations(data.pendingAffiliations || []);
        setApprovedDoctors(data.approvedDoctors || []);

        // Parse hospital capacity
        if (data.hospital?.bedStats) {
          try {
            const parsed = typeof data.hospital.bedStats === 'string'
              ? JSON.parse(data.hospital.bedStats)
              : data.hospital.bedStats;
            setCapacity({
              totalBeds: parsed.totalBeds ?? parsed.generalBedsTotal ?? 0,
              hasICU: parsed.hasICU ?? (Boolean(parsed.icuTotal && parsed.icuTotal > 0)),
              icuBeds: parsed.icuBeds ?? parsed.icuTotal ?? 0,
              hasCabin: parsed.hasCabin ?? (Boolean(parsed.cabinTotal && parsed.cabinTotal > 0)),
              totalCabins: parsed.totalCabins ?? parsed.cabinTotal ?? 0,
              hasCentralOxygen: parsed.hasCentralOxygen ?? (parsed.oxygenStatus?.includes('চালু')),
            });
          } catch (e) {
            console.error('Error parsing capacity:', e);
          }
        }

        try {
          sessionStorage.setItem(`cd_dash_${targetId}`, JSON.stringify(data));
          if (data.hospital) {
            sessionStorage.setItem(`cd_hosp_${targetId}`, JSON.stringify(data.hospital));
          }
        } catch {}
      }

      // Load staff count
      if (targetId) {
        const staffRes = await fetch(`/api/hospital/staff?hospitalId=${targetId}`);
        const staffData = await staffRes.json();
        if (staffData.success) {
          setStaffCount(staffData.staff?.length || 0);
        }
      }
    } catch (err) {
      console.error('Failed to load hospital dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // ⚡ Instant Cache Hydration: Render in 0ms if visited recently
    if (typeof window !== 'undefined') {
      try {
        const cachedRaw = sessionStorage.getItem(`cd_dash_${selectedHospitalId}`);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached.hospital) setHospitalData(cached.hospital);
          if (cached.hospitalsList) setHospitalsList(cached.hospitalsList);
          if (cached.stats) setStats(cached.stats);
          if (cached.pendingAffiliations) setPendingAffiliations(cached.pendingAffiliations);
          if (cached.approvedDoctors) setApprovedDoctors(cached.approvedDoctors);
          setLoading(false);
        }
      } catch {}
    }

    loadData();
  }, [selectedHospitalId]);

  const handleHospitalChange = (id: string) => {
    setSelectedHospitalId(id);
    router.push(`/hospital/dashboard?hospitalId=${id}`);
  };

  // Quick Action to Approve / Reject Affiliation
  const handleAffiliationAction = async (scheduleId: string, action: 'APPROVE' | 'REJECT') => {
    setActionLoadingId(scheduleId);
    setFeedbackMessage(null);
    try {
      const res = await fetch('/api/hospital/affiliations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduleId, action }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMessage({
          type: 'success',
          text: action === 'APPROVE' ? 'Doctor chamber request approved successfully.' : 'Chamber request declined.'
        });
        loadData(selectedHospitalId);
      } else {
        setFeedbackMessage({ type: 'error', text: data.error || 'Action failed.' });
      }
    } catch (e) {
      setFeedbackMessage({ type: 'error', text: 'Network error performing action.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filter approved doctors by search query
  const filteredDoctors = useMemo(() => {
    if (!doctorSearch.trim()) return approvedDoctors;
    const q = doctorSearch.toLowerCase();
    return approvedDoctors.filter(
      (doc) =>
        (doc.name && doc.name.toLowerCase().includes(q)) ||
        (doc.specialization && doc.specialization.toLowerCase().includes(q)) ||
        (doc.bmdcNumber && doc.bmdcNumber.toLowerCase().includes(q)) ||
        (doc.degrees && doc.degrees.toLowerCase().includes(q))
    );
  }, [approvedDoctors, doctorSearch]);

  const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const getDayNameEn = (day: any) => {
    const idx = typeof day === 'number' ? day : parseInt(day, 10);
    return DAYS_EN[idx] || (typeof day === 'string' && day ? day : 'Saturday');
  };

  return (
    <div className="min-h-screen bg-slate-50 font-bengali pb-20 select-none">
      
      {/* 🌟 Top Navigation Bar with Panoramic Scenic Artwork & Curved Seam */}
      <HospitalPortalNavbar
        hospital={hospitalData}
        hospitalsList={hospitalsList}
        onHospitalChange={handleHospitalChange}
        onOpenAddDoctor={() => setShowAddDoctorModal(true)}
        onOpenAddStaff={() => setShowAddStaffModal(true)}
        pendingRequestsCount={pendingAffiliations.length}
      />

      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-5 sm:pt-6 space-y-5 sm:space-y-6">
        
        {/* Global Feedback Banner */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm font-bold shadow-2xs animate-fadeIn ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <div className="flex-1">{feedbackMessage.text}</div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}





        {/* ========================================================================= */}
        {/* 🌟 4. PENDING DOCTOR AFFILIATIONS (Clean, Minimal, English)              */}
        {/* ========================================================================= */}
        {pendingAffiliations.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  Pending Chamber Requests
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  {pendingAffiliations.length}
                </span>
              </div>
              <Link
                href={`/hospital/dashboard/doctors?hospitalId=${selectedHospitalId}`}
                className="text-xs font-semibold text-slate-500 hover:text-sky-600 transition flex items-center gap-1"
              >
                <span>View All Requests</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {pendingAffiliations.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-50/70 hover:bg-slate-50/90 rounded-xl border border-slate-200/80 p-3.5 space-y-2.5 transition flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    {/* Doctor Info */}
                    <div className="flex items-start gap-2.5">
                      <img
                        src={item.doctor?.photoUrl || '/icons/official_verified_badge.png'}
                        alt={item.doctor?.name}
                        className="w-11 h-11 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1.5">
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                            {item.doctor?.name}
                          </h4>
                          <OfficialVerifiedBadge className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        </div>
                        <p className="text-xs font-semibold text-sky-700 truncate">
                          {item.doctor?.specialization}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {item.doctor?.degrees}
                        </p>
                      </div>
                    </div>

                    {/* Schedule & Room Details */}
                    <div className="grid grid-cols-2 gap-2 text-xs py-2 px-2.5 rounded-lg bg-white border border-slate-200/80">
                      <div>
                        <span className="text-[10px] text-slate-400 font-medium block">Schedule</span>
                        <span className="font-semibold text-slate-800 text-[11.5px] block truncate">
                          {getDayNameEn(item.dayOfWeek)}, {item.startTime} - {item.endTime}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-medium block">Room & Fee</span>
                        <span className="font-semibold text-slate-800 text-[11.5px] block truncate">
                          {item.roomNumber ? `Room ${item.roomNumber}` : 'Unassigned'} • <span className="text-emerald-700 font-bold">৳{item.consultationFee || 500}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={actionLoadingId === item.id}
                      onClick={() => handleAffiliationAction(item.id, 'APPROVE')}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold text-xs transition cursor-pointer shadow-2xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>{actionLoadingId === item.id ? 'Approving...' : 'Approve'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoadingId === item.id}
                      onClick={() => handleAffiliationAction(item.id, 'REJECT')}
                      className="py-1.5 px-3 rounded-lg bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-semibold text-xs border border-slate-200/80 transition cursor-pointer disabled:opacity-50"
                    >
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 🌟 5. ACTIVE DOCTORS ROSTER (Clean English)                               */}
        {/* ========================================================================= */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-nuvicaNavy-950">
                  Specialist Doctors Directory ({filteredDoctors.length})
                </h2>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Active doctor profiles and chamber schedules at this hospital.
              </p>
            </div>

            {/* Doctor Search Filter & Quick Add */}
            <div className="flex items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={doctorSearch}
                  onChange={(e) => setDoctorSearch(e.target.value)}
                  placeholder="Search by doctor name or specialty..."
                  className="w-full pl-9 pr-3 py-2 rounded-2xl border border-slate-200/80 bg-white text-xs font-bold text-slate-800 outline-none focus:border-sky-500 shadow-2xs"
                />
                {doctorSearch && (
                  <button
                    onClick={() => setDoctorSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowAddDoctorModal(true)}
                className="py-2 px-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-all shadow-xs flex items-center gap-1.5 shrink-0 active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Doctor</span>
              </button>
            </div>
          </div>

          {/* Doctor Cards Grid */}
          {filteredDoctors.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
                <Stethoscope className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-bold text-base text-slate-900">No Doctors Found</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  {doctorSearch ? 'No doctors match your search query.' : 'Click the button below to add doctors to this hospital.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddDoctorModal(true)}
                className="py-2.5 px-5 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 text-white font-bold text-xs shadow-xs hover:from-sky-700 hover:to-sky-800 transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Doctor</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
              {filteredDoctors.map((doc) => (
                <DoctorCardItem
                  key={doc.id}
                  doc={{
                    ...doc,
                    hospital: hospitalData,
                  }}
                />
              ))}
            </div>
          )}
        </div>

      </main>





      {/* Doctor Search & Add Modal */}
      <AddDoctorModal
        isOpen={showAddDoctorModal}
        onClose={() => setShowAddDoctorModal(false)}
        hospitalId={selectedHospitalId}
        onSuccess={() => {
          setFeedbackMessage({ type: 'success', text: 'ডাক্তার সফলভাবে হাসপাতালে যুক্ত হয়েছেন।' });
          loadData(selectedHospitalId);
        }}
      />

      {/* Staff Add Modal */}
      <AddStaffModal
        isOpen={showAddStaffModal}
        onClose={() => setShowAddStaffModal(false)}
        hospitalId={selectedHospitalId}
        doctorsList={approvedDoctors}
        onSuccess={() => {
          setFeedbackMessage({ type: 'success', text: 'স্টাফ অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে।' });
          loadData(selectedHospitalId);
        }}
      />

    </div>
  );
}

export default function HospitalDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center font-bengali">
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-sm">
            <div className="w-10 h-10 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-black text-slate-600">হাসপাতাল ড্যাশবোর্ড লোড হচ্ছে...</p>
          </div>
        </div>
      }
    >
      <HospitalDashboardContent />
    </Suspense>
  );
}
