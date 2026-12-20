'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  KeyRound,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Phone,
  Stethoscope,
  Building2,
  RefreshCw,
  ChevronLeft,
  Menu,
  Activity,
  Tv,
  Settings,
  ExternalLink,
  Home,
  LogOut
} from 'lucide-react';
import AddStaffModal from '@/components/hospital/AddStaffModal';
import AddDoctorModal from '@/components/hospital/AddDoctorModal';

function StaffPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialHospitalId = searchParams.get('hospitalId') || '';

  const [hospitalsList, setHospitalsList] = useState<any[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(initialHospitalId);
  const [hospitalData, setHospitalData] = useState<any>(null);
  const [approvedDoctors, setApprovedDoctors] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [staffActionId, setStaffActionId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals & Navigation Menu
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const optionsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(e.target as Node)) {
        setShowOptionsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    router.push('/login');
  };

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
        setApprovedDoctors(data.approvedDoctors || []);
      }

      // Load staff list
      if (targetId) {
        const staffRes = await fetch(`/api/hospital/staff?hospitalId=${targetId}`);
        const staffData = await staffRes.json();
        if (staffData.success) {
          setStaffList(staffData.staff || []);
        }
      }
    } catch (err) {
      console.error('Failed to load staff list:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    const minSpin = new Promise((r) => setTimeout(r, 500));
    await Promise.all([loadData(selectedHospitalId), minSpin]);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, [selectedHospitalId]);

  const handleHospitalChange = (id: string) => {
    setSelectedHospitalId(id);
    router.push(`/hospital/dashboard/staff?hospitalId=${id}`);
  };

  // Toggle Staff Active Status
  const handleToggleStaffStatus = async (staffId: string, currentStatus: boolean) => {
    setStaffActionId(staffId);
    try {
      const res = await fetch('/api/hospital/staff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffId,
          isActive: !currentStatus,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMessage({
          type: 'success',
          text: !currentStatus ? 'স্টাফ অ্যাকাউন্ট সক্রিয় করা হয়েছে।' : 'স্টাফ অ্যাকাউন্ট নিষ্ক্রিয় করা হয়েছে।',
        });
        loadData(selectedHospitalId);
      }
    } catch (e) {
      setFeedbackMessage({ type: 'error', text: 'নেটওয়ার্ক এরর।' });
    } finally {
      setStaffActionId(null);
    }
  };

  // Reset Staff Password
  const handleResetPassword = async (staffId: string, staffName: string) => {
    const newPass = window.prompt(`"${staffName}"-এর জন্য নতুন পাসওয়ার্ড দিন:`);
    if (!newPass || !newPass.trim()) return;
    setStaffActionId(staffId);
    try {
      const res = await fetch('/api/hospital/staff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staffId,
          password: newPass.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMessage({ type: 'success', text: `"${staffName}"-এর পাসওয়ার্ড সফলভাবে আপডেট হয়েছে।` });
      }
    } catch (e) {
      setFeedbackMessage({ type: 'error', text: 'পাসওয়ার্ড আপডেট ব্যর্থ হয়েছে।' });
    } finally {
      setStaffActionId(null);
    }
  };

  // Delete Staff
  const handleDeleteStaff = async (staffId: string, staffName: string) => {
    if (!window.confirm(`আপনি কি নিশ্চিত যে "${staffName}"-কে মুছে ফেলতে চান?`)) return;
    setStaffActionId(staffId);
    try {
      const res = await fetch(`/api/hospital/staff?staffId=${staffId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMessage({ type: 'success', text: `স্টাফ সফলভাবে মুছে ফেলা হয়েছে।` });
        loadData(selectedHospitalId);
      }
    } catch (e) {
      setFeedbackMessage({ type: 'error', text: 'মুছে ফেলা সম্ভব হয়নি।' });
    } finally {
      setStaffActionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 text-slate-800 font-sans">
      
      {/* Compact Blue Header Bar (Matches OPD Desk & Settings) */}
      <div className="sticky top-0 z-50 select-none w-full bg-[#649DD3] rounded-b-[18px] sm:rounded-b-[20px] shadow-xs">
        <div className="max-w-7xl mx-auto pt-3 pb-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            
            {/* Back Button */}
            <button
              type="button"
              onClick={() => router.push(`/hospital/dashboard?hospitalId=${selectedHospitalId}`)}
              className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0"
              aria-label="Back"
              title="Back to Dashboard"
            >
              <ChevronLeft className="w-4 h-4 text-white" />
            </button>

            {/* Centered Page Title */}
            <div className="text-center min-w-0 px-2 flex-1">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-wide truncate">
                Staff Management
              </h1>
            </div>

            {/* Options Menu Button */}
            <div className="relative" ref={optionsMenuRef}>
              <button
                type="button"
                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0"
                aria-label="Menu"
                title="Navigation Menu"
              >
                <Menu className="w-4 h-4 text-white" />
              </button>

              {showOptionsMenu && (
                <div
                  className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  {hospitalsList.length > 1 && (
                    <div className="px-3.5 py-2 border-b border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Switch Hospital
                      </span>
                      <select
                        value={selectedHospitalId}
                        onChange={(e) => handleHospitalChange(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 outline-none cursor-pointer truncate"
                      >
                        {hospitalsList.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="px-3.5 py-1.5 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Quick Navigation
                  </div>

                  <Link
                    href={`/hospital/dashboard?hospitalId=${selectedHospitalId}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors"
                  >
                    <Building2 className="w-4 h-4 text-sky-600" />
                    <span>Overview Dashboard</span>
                  </Link>

                  <Link
                    href={`/hospital/dashboard/doctors?hospitalId=${selectedHospitalId}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors"
                  >
                    <Stethoscope className="w-4 h-4 text-emerald-600" />
                    <span>Specialist Doctors</span>
                  </Link>

                  <Link
                    href={`/hospital/reception?hospitalId=${selectedHospitalId}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors"
                  >
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>Reception & OPD Queue</span>
                  </Link>

                  <Link
                    href={`/hospital/dashboard/tests?hospitalId=${selectedHospitalId}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors"
                  >
                    <Activity className="w-4 h-4 text-purple-600" />
                    <span>Diagnostic & Lab Tests</span>
                  </Link>

                  <Link
                    href={`/hospital/tv-display?hospitalId=${selectedHospitalId}`}
                    target="_blank"
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800 flex items-center gap-2.5 transition-colors"
                  >
                    <Tv className="w-4 h-4 text-amber-500" />
                    <span>Waiting Lounge TV Display</span>
                  </Link>

                  <Link
                    href={`/hospital/dashboard/settings?hospitalId=${selectedHospitalId}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-slate-500" />
                    <span>Hospital Settings</span>
                  </Link>

                  {hospitalData?.slug && (
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <Link
                        href={`/hospitals/${hospitalData.slug}`}
                        target="_blank"
                        onClick={() => setShowOptionsMenu(false)}
                        className="w-full px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-50 flex items-center gap-2 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View Public Profile</span>
                      </Link>
                    </div>
                  )}

                  <div className="border-t border-slate-100 mt-1 pt-1 space-y-0.5">
                    <Link
                      href="/"
                      onClick={() => setShowOptionsMenu(false)}
                      className="w-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                    >
                      <Home className="w-3.5 h-3.5 text-slate-400" />
                      <span>Return to Website</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setShowOptionsMenu(false);
                        handleLogout();
                      }}
                      className="w-full px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-600" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
        
        {/* Title & Action Strip */}
        <div className="flex items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-2xs">
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-black text-slate-900 truncate">
              Staff Management
            </h1>
            <p className="text-xs font-medium text-slate-400 mt-0.5">
              Total Staff: {staffList.length}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddStaffModal(true)}
              className="py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Staff</span>
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className={`p-2 sm:p-2.5 rounded-xl text-xs font-bold flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-90 ${
                refreshing
                  ? 'bg-sky-50 text-sky-600 ring-2 ring-sky-500/20'
                  : 'bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-600'
              }`}
              title="Refresh"
              aria-label="Refresh staff list"
            >
              <RefreshCw className={`w-4 h-4 transition-transform duration-300 ${refreshing ? 'animate-spin text-sky-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Global Feedback Banner */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm font-bold shadow-2xs ${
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


        {/* Staff Table / Cards */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              Staff List ({staffList.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddStaffModal(true)}
              className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline cursor-pointer"
            >
              + Add Staff
            </button>
          </div>

          {staffList.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-500">No staff accounts added yet.</p>
              <button
                type="button"
                onClick={() => setShowAddStaffModal(true)}
                className="mt-3 py-2 px-4 rounded-xl bg-sky-600 text-white font-bold text-xs hover:bg-sky-700 transition-colors cursor-pointer"
              >
                + Add First Staff
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {staffList.map((staff) => (
                <div
                  key={staff.id}
                  className="p-4 rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:shadow-xs transition-all space-y-3 bg-white"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-black text-sm">
                        {staff.name?.[0] || 'S'}
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">
                          {staff.name}
                        </h3>
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{staff.phone}</span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md ${
                        staff.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {staff.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Role Details */}
                  <div className="bg-slate-50 p-2.5 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Role:</span>
                      <span className="font-bold text-slate-900">
                        {staff.role === 'CENTRAL_RECEPTIONIST' ? 'Central Receptionist' : 'Doctor Assistant'}
                      </span>
                    </div>
                    {staff.doctor && (
                      <div className="flex items-center justify-between text-sky-700 font-bold">
                        <span>Doctor:</span>
                        <span className="truncate max-w-[160px]">{staff.doctor.name}</span>
                      </div>
                    )}
                    {staff.notes && (
                      <div className="text-[11px] text-slate-400 truncate">
                        Note: {staff.notes}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleResetPassword(staff.id, staff.name)}
                        className="py-1 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Reset Password"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Password</span>
                      </button>

                      <button
                        type="button"
                        disabled={staffActionId === staff.id}
                        onClick={() => handleToggleStaffStatus(staff.id, staff.isActive)}
                        className="py-1 px-2.5 rounded-lg text-[11px] font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        {staff.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={staffActionId === staff.id}
                      onClick={() => handleDeleteStaff(staff.id, staff.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

      </main>

      {/* Add Staff Modal */}
      <AddStaffModal
        isOpen={showAddStaffModal}
        onClose={() => setShowAddStaffModal(false)}
        hospitalId={selectedHospitalId}
        hospitalName={hospitalData?.name || 'Hospital'}
        doctorsList={approvedDoctors}
        onStaffAdded={() => loadData(selectedHospitalId)}
      />

      {/* Add Doctor Modal */}
      <AddDoctorModal
        isOpen={showAddDoctorModal}
        onClose={() => setShowAddDoctorModal(false)}
        hospitalId={selectedHospitalId}
        hospitalName={hospitalData?.name || 'Hospital'}
        onDoctorAdded={() => loadData(selectedHospitalId)}
      />

    </div>
  );
}

export default function StaffPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">Loading...</div>}>
      <StaffPageContent />
    </Suspense>
  );
}
