'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Users,
  UserPlus,
  Search,
  KeyRound,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Shield,
  Phone,
  UserCheck,
  Stethoscope,
  Building2,
  RotateCcw
} from 'lucide-react';
import HospitalPortalNavbar from '@/components/hospital/HospitalPortalNavbar';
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
  const [staffActionId, setStaffActionId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);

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
    <div className="min-h-screen bg-slate-50 font-bengali pb-16">
      
      {/* Top Navbar */}
      <HospitalPortalNavbar
        hospital={hospitalData}
        hospitalsList={hospitalsList}
        onHospitalChange={handleHospitalChange}
        onOpenAddDoctor={() => setShowAddDoctorModal(true)}
        onOpenAddStaff={() => setShowAddStaffModal(true)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        
        {/* Title & Action Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800">
                স্টাফ ও একাউন্ট কন্ট্রোল
              </span>
              <span className="text-xs font-bold text-slate-400">
                মোট কর্মকর্তা: {staffList.length} জন
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              রিসেপশনিস্ট ও সহকারী স্টাফ ম্যানেজমেন্ট
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddStaffModal(true)}
              className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow-xs flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-sky-400" />
              <span>নতুন স্টাফ নিয়োগ করুন</span>
            </button>
            <button
              type="button"
              onClick={() => loadData()}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="রিফ্রেশ"
            >
              <RotateCcw className="w-3.5 h-3.5" />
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

        {/* Informational Dual-Role Helper Banner */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-100 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 text-xs font-black">
              ১
            </div>
            <div>
              <h3 className="font-bold text-xs text-sky-950">সেন্ট্রাল রিসেপশনিস্ট পদবী:</h3>
              <p className="text-[11.5px] text-slate-600 pt-0.5 leading-relaxed">
                এই স্টাফ পুরো হাসপাতালের সকল ডাক্তারের ওপিডি কাউন্টার পরিচালনা করতে পারবে এবং সাধারণ রোগীদের টোকেন ও সিরিয়াল দিতে পারবে।
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 text-xs font-black">
              ২
            </div>
            <div>
              <h3 className="font-bold text-xs text-indigo-950">ডাক্তারের ব্যক্তিগত সহকারী পদবী:</h3>
              <p className="text-[11.5px] text-slate-600 pt-0.5 leading-relaxed">
                এই স্টাফকে যে ডাক্তারের সাথে ট্যাগ করা হবে, সে শুধুমাত্র সেই নির্দিষ্ট ডাক্তারের চেম্বার ও সিরিয়াল ডাকতে পারবে; অন্য কোনো ডাক্তারের তথ্য পাবে না।
              </p>
            </div>
          </div>
        </div>

        {/* Staff Table / Cards */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-black text-slate-900">
              নিযুক্ত সকল স্টাফ তালিকা ({staffList.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddStaffModal(true)}
              className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
            >
              + নতুন স্টাফ
            </button>
          </div>

          {staffList.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold">এখনো কোনো স্টাফ বা রিসেপশনিস্ট অ্যাকাউন্ট তৈরি করা হয়নি।</p>
              <button
                type="button"
                onClick={() => setShowAddStaffModal(true)}
                className="mt-3 py-2 px-4 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800"
              >
                + প্রথম স্টাফ নিয়োগ দিন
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
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-black text-sm">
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
                      {staff.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </span>
                  </div>

                  {/* Role Details */}
                  <div className="bg-slate-50 p-2.5 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">পদবী:</span>
                      <span className="font-bold text-slate-900">
                        {staff.role === 'CENTRAL_RECEPTIONIST' ? 'সেন্ট্রাল রিসেপশনিস্ট' : 'ডাক্তারের সহকারী'}
                      </span>
                    </div>
                    {staff.doctor && (
                      <div className="flex items-center justify-between text-indigo-700 font-bold">
                        <span>ডাক্তার:</span>
                        <span className="truncate max-w-[160px]">{staff.doctor.name}</span>
                      </div>
                    )}
                    {staff.notes && (
                      <div className="text-[11px] text-slate-400 truncate">
                        নোট: {staff.notes}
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
                        title="পাসওয়ার্ড রিসেট"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>পাসওয়ার্ড</span>
                      </button>

                      <button
                        type="button"
                        disabled={staffActionId === staff.id}
                        onClick={() => handleToggleStaffStatus(staff.id, staff.isActive)}
                        className="py-1 px-2.5 rounded-lg text-[11px] font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        {staff.isActive ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={staffActionId === staff.id}
                      onClick={() => handleDeleteStaff(staff.id, staff.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="মুছে ফেলুন"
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
        hospitalName={hospitalData?.name || 'হাসপাতাল'}
        doctorsList={approvedDoctors}
        onStaffAdded={() => loadData(selectedHospitalId)}
      />

      {/* Add Doctor Modal */}
      <AddDoctorModal
        isOpen={showAddDoctorModal}
        onClose={() => setShowAddDoctorModal(false)}
        hospitalId={selectedHospitalId}
        hospitalName={hospitalData?.name || 'হাসপাতাল'}
        onDoctorAdded={() => loadData(selectedHospitalId)}
      />

    </div>
  );
}

export default function StaffPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">লোড হচ্ছে...</div>}>
      <StaffPageContent />
    </Suspense>
  );
}
