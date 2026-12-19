'use client';

import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Menu,
  Building2,
  Stethoscope,
  Users,
  Activity,
  Tv,
  ExternalLink,
  Save,
  CheckCircle2,
  AlertCircle,
  Megaphone,
  Upload,
  Phone,
  Mail,
  MapPin,
  Check,
  RotateCcw,
  Clock,
  X,
  Globe,
  Camera,
  Plus,
  Navigation,
  LogOut,
  Home,
} from 'lucide-react';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';

const HOSPITAL_TYPE_OPTIONS = [
  'Private Hospital',
  'General Hospital',
  'Specialized Hospital',
  'Medical College & Hospital',
  'Diagnostic & Consultation Center',
  'Clinic & Nursing Home',
  'Eye Hospital',
  'Dental Hospital'
];

const DEFAULT_FACILITIES = [
  '24/7 Emergency & Trauma Center',
  'ICU (Intensive Care Unit)',
  'CCU (Coronary Care Unit)',
  'NICU (Neonatal Care Unit)',
  'Dialysis Unit',
  'Digital X-Ray',
  'CT Scan & MRI',
  'High-Resolution 4D Ultrasonography',
  '24-Hour In-House Pharmacy',
  'Dedicated Ambulance Service',
  'Central Oxygen Supply',
  'Modern Operation Theatres (OT)',
  'Laparoscopic Surgery Unit',
  'Pathology & Diagnostic Laboratory',
  'Blood Bank & Transfusion Unit',
  'Executive AC Cabins & General Wards',
  'Generator & Power Backup',
  'Free Wi-Fi & Patient Waiting Lounge',
  'Cafeteria & Prayer Room'
];

function SettingsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialHospitalId = searchParams.get('hospitalId') || '';

  const [hospitalsList, setHospitalsList] = useState<any[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(initialHospitalId);
  const [hospitalData, setHospitalData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [showLogoUrlInput, setShowLogoUrlInput] = useState(false);
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false);
  const [customFacilityInput, setCustomFacilityInput] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Warn if navigating away or closing page with unsaved edits
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const optionsMenuRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.clear();
      } catch {}
    }
    router.push('/hospital/login');
    router.refresh();
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(event.target as Node)) {
        setShowOptionsMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Form State
  const [editForm, setEditForm] = useState<any>({
    name: '',
    hospitalType: 'Private Hospital',
    establishedYear: '',
    phone: '',
    emergencyPhone: '',
    email: '',
    address: '',
    website: '',
    googleMapUrl: '',
    latitude: '',
    longitude: '',
    description: '',
    licenseNumber: '',
    logoUrl: '',
    coverUrl: '',
    visitingHours: '',
    outdoorHours: '',
    noticeText: '',
    facilities: [] as string[],
  });

  // Capacity State
  const [capacity, setCapacity] = useState({
    totalBeds: 50,
    availableBeds: 15,
    hasICU: false,
    icuBeds: 5,
    availableIcuBeds: 2,
    hasCabin: false,
    totalCabins: 10,
    availableCabins: 4,
    hasCentralOxygen: false,
  });

  const loadData = async (hId?: string) => {
    setLoading(true);
    try {
      const targetId = hId || selectedHospitalId;
      const url = targetId ? `/api/hospital/dashboard?hospitalId=${targetId}` : '/api/hospital/dashboard';
      const res = await fetch(url);
      const data = await res.json();

      if (data.success) {
        const h = data.hospital;
        setHospitalData(h);
        setHospitalsList(data.hospitalsList || []);
        if (!selectedHospitalId && h?.id) {
          setSelectedHospitalId(h.id);
        }

        let vHours = h.visitingHours || '';
        let oHours = '';
        if (vHours.includes('||')) {
          const parts = vHours.split('||');
          vHours = parts[0]?.trim() || '';
          oHours = parts[1]?.trim() || '';
        }

        setEditForm({
          name: h.name || '',
          hospitalType: h.hospitalType || 'Private Hospital',
          establishedYear: h.establishedYear || '',
          phone: h.phone || '',
          emergencyPhone: h.emergencyPhone || '',
          email: h.email || '',
          address: h.address || '',
          website: h.website || '',
          googleMapUrl: h.googleMapUrl || '',
          latitude: h.latitude != null ? String(h.latitude) : '',
          longitude: h.longitude != null ? String(h.longitude) : '',
          description: h.description || '',
          licenseNumber: h.licenseNumber || '',
          logoUrl: h.logoUrl || '',
          coverUrl: h.coverUrl || '',
          visitingHours: vHours,
          outdoorHours: oHours,
          noticeText: h.noticeText || '',
          facilities: h.facilities?.map((f: any) => f.facilityName) || [],
        });

        let parsedBeds: any = {};
        if (h.bedStats) {
          try {
            parsedBeds = typeof h.bedStats === 'string' ? JSON.parse(h.bedStats) : h.bedStats;
          } catch (e) {
            parsedBeds = {};
          }
        }
        setCapacity({
          totalBeds: parsedBeds.totalBeds ?? parsedBeds.generalBedsTotal ?? 50,
          availableBeds: parsedBeds.availableBeds ?? parsedBeds.generalBedsAvailable ?? 15,
          hasICU: parsedBeds.hasICU ?? (Boolean(parsedBeds.icuTotal && parsedBeds.icuTotal > 0) || h.facilities?.some((f: any) => f.facilityName?.includes('ICU'))),
          icuBeds: parsedBeds.icuBeds ?? parsedBeds.icuTotal ?? 5,
          availableIcuBeds: parsedBeds.icuAvailable ?? 2,
          hasCabin: parsedBeds.hasCabin ?? (Boolean(parsedBeds.cabinTotal && parsedBeds.cabinTotal > 0) || h.facilities?.some((f: any) => f.facilityName?.includes('Cabin'))),
          totalCabins: parsedBeds.totalCabins ?? parsedBeds.cabinTotal ?? 10,
          availableCabins: parsedBeds.cabinAvailable ?? 4,
          hasCentralOxygen: parsedBeds.hasCentralOxygen ?? (parsedBeds.oxygenStatus?.includes('চালু') || parsedBeds.oxygenStatus?.includes('Active') || h.facilities?.some((f: any) => f.facilityName?.includes('Central Oxygen'))),
        });
        setHasUnsavedChanges(false);

        try {
          sessionStorage.setItem(`cd_hosp_${targetId}`, JSON.stringify(h));
        } catch {}
      }
    } catch (err) {
      console.error('Failed to load hospital settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Instant Cache Hydration: Render in 0ms without waiting
    if (typeof window !== 'undefined' && selectedHospitalId) {
      try {
        const cachedRaw = sessionStorage.getItem(`cd_hosp_${selectedHospitalId}`);
        if (cachedRaw) {
          const h = JSON.parse(cachedRaw);
          setHospitalData(h);
          let vHours = h.visitingHours || '';
          let oHours = '';
          if (vHours.includes('||')) {
            const parts = vHours.split('||');
            vHours = parts[0]?.trim() || '';
            oHours = parts[1]?.trim() || '';
          }
          setEditForm({
            name: h.name || '',
            hospitalType: h.hospitalType || 'Private Hospital',
            establishedYear: h.establishedYear || '',
            phone: h.phone || '',
            emergencyPhone: h.emergencyPhone || '',
            email: h.email || '',
            address: h.address || '',
            website: h.website || '',
            googleMapUrl: h.googleMapUrl || '',
            latitude: h.latitude != null ? String(h.latitude) : '',
            longitude: h.longitude != null ? String(h.longitude) : '',
            description: h.description || '',
            licenseNumber: h.licenseNumber || '',
            logoUrl: h.logoUrl || '',
            coverUrl: h.coverUrl || '',
            visitingHours: vHours,
            outdoorHours: oHours,
            noticeText: h.noticeText || '',
            facilities: h.facilities?.map((f: any) => f.facilityName) || [],
          });
          setLoading(false);
        }
      } catch {}
    }

    loadData();
  }, [selectedHospitalId]);

  const handleHospitalChange = (id: string) => {
    setSelectedHospitalId(id);
    router.push(`/hospital/dashboard/settings?hospitalId=${id}`);
  };

  const updateField = (field: string, value: any) => {
    setEditForm((prev: any) => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
  };

  const toggleFacility = (facilityName: string) => {
    const exists = editForm.facilities.includes(facilityName);
    if (exists) {
      updateField('facilities', editForm.facilities.filter((f: string) => f !== facilityName));
    } else {
      updateField('facilities', [...editForm.facilities, facilityName]);
    }
    setHasUnsavedChanges(true);
  };

  const handleAddCustomFacility = () => {
    if (!customFacilityInput.trim()) return;
    const trimmed = customFacilityInput.trim();
    if (!editForm.facilities.includes(trimmed)) {
      updateField('facilities', [...editForm.facilities, trimmed]);
      setHasUnsavedChanges(true);
    }
    setCustomFacilityInput('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'logoUrl' | 'coverUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = field === 'logoUrl' ? 400 : 1400;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          updateField(field, dataUrl);
        } else {
          updateField(field, event.target?.result as string);
        }
      };
      img.onerror = () => {
        updateField(field, event.target?.result as string);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDiscard = () => {
    if (hospitalData) {
      let vHours = hospitalData.visitingHours || '';
      let oHours = '';
      if (vHours.includes('||')) {
        const parts = vHours.split('||');
        vHours = parts[0]?.trim() || '';
        oHours = parts[1]?.trim() || '';
      }
      setEditForm({
        name: hospitalData.name || '',
        hospitalType: hospitalData.hospitalType || 'Private Hospital',
        establishedYear: hospitalData.establishedYear || '',
        phone: hospitalData.phone || '',
        emergencyPhone: hospitalData.emergencyPhone || '',
        email: hospitalData.email || '',
        address: hospitalData.address || '',
        website: hospitalData.website || '',
        googleMapUrl: hospitalData.googleMapUrl || '',
        latitude: hospitalData.latitude != null ? String(hospitalData.latitude) : '',
        longitude: hospitalData.longitude != null ? String(hospitalData.longitude) : '',
        description: hospitalData.description || '',
        licenseNumber: hospitalData.licenseNumber || '',
        logoUrl: hospitalData.logoUrl || '',
        coverUrl: hospitalData.coverUrl || '',
        visitingHours: vHours,
        outdoorHours: oHours,
        noticeText: hospitalData.noticeText || '',
        facilities: hospitalData.facilities?.map((f: any) => f.facilityName) || [],
      });

      let parsedBeds: any = {};
      if (hospitalData.bedStats) {
        try {
          parsedBeds = typeof hospitalData.bedStats === 'string' ? JSON.parse(hospitalData.bedStats) : hospitalData.bedStats;
        } catch (e) {
          parsedBeds = {};
        }
      }
      setCapacity({
        totalBeds: parsedBeds.totalBeds ?? parsedBeds.generalBedsTotal ?? 50,
        availableBeds: parsedBeds.availableBeds ?? parsedBeds.generalBedsAvailable ?? 15,
        hasICU: parsedBeds.hasICU ?? (Boolean(parsedBeds.icuTotal && parsedBeds.icuTotal > 0) || hospitalData.facilities?.some((f: any) => f.facilityName?.includes('ICU'))),
        icuBeds: parsedBeds.icuBeds ?? parsedBeds.icuTotal ?? 5,
        availableIcuBeds: parsedBeds.icuAvailable ?? 2,
        hasCabin: parsedBeds.hasCabin ?? (Boolean(parsedBeds.cabinTotal && parsedBeds.cabinTotal > 0) || hospitalData.facilities?.some((f: any) => f.facilityName?.includes('Cabin'))),
        totalCabins: parsedBeds.totalCabins ?? parsedBeds.cabinTotal ?? 10,
        availableCabins: parsedBeds.cabinAvailable ?? 4,
        hasCentralOxygen: parsedBeds.hasCentralOxygen ?? (parsedBeds.oxygenStatus?.includes('চালু') || parsedBeds.oxygenStatus?.includes('Active') || hospitalData.facilities?.some((f: any) => f.facilityName?.includes('Central Oxygen'))),
      });
      setHasUnsavedChanges(false);
    }
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setProfileSaving(true);
    setFeedbackMessage(null);
    try {
      const combinedVisitingHours = editForm.outdoorHours
        ? `${editForm.visitingHours || ''} || ${editForm.outdoorHours}`
        : editForm.visitingHours;

      const bedStatsObj = {
        generalBedsTotal: Number(capacity.totalBeds) || 0,
        generalBedsAvailable: Number(capacity.availableBeds) || 0,
        icuTotal: capacity.hasICU ? (Number(capacity.icuBeds) || 0) : 0,
        icuAvailable: capacity.hasICU ? (Number(capacity.availableIcuBeds) || 0) : 0,
        cabinTotal: capacity.hasCabin ? (Number(capacity.totalCabins) || 0) : 0,
        cabinAvailable: capacity.hasCabin ? (Number(capacity.availableCabins) || 0) : 0,
        hasCentralOxygen: Boolean(capacity.hasCentralOxygen),
        oxygenStatus: capacity.hasCentralOxygen ? 'Active 24/7 Supply' : 'Cylinder Backup',
        totalBeds: Number(capacity.totalBeds) || 0,
        hasICU: Boolean(capacity.hasICU),
        icuBeds: capacity.hasICU ? (Number(capacity.icuBeds) || 0) : 0,
        hasCabin: Boolean(capacity.hasCabin),
        totalCabins: capacity.hasCabin ? (Number(capacity.totalCabins) || 0) : 0,
      };

      const res = await fetch('/api/hospital/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId: selectedHospitalId,
          ...editForm,
          googleMapUrl: editForm.googleMapUrl?.trim() || null,
          visitingHours: combinedVisitingHours,
          latitude: editForm.latitude ? parseFloat(editForm.latitude) : null,
          longitude: editForm.longitude ? parseFloat(editForm.longitude) : null,
          bedStats: bedStatsObj,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFeedbackMessage({
          type: 'success',
          text: 'Hospital profile and settings saved successfully.',
        });
        setHasUnsavedChanges(false);
        loadData(selectedHospitalId);
      } else {
        setFeedbackMessage({ type: 'error', text: data.error || 'Failed to save settings.' });
      }
    } catch (err) {
      setFeedbackMessage({ type: 'error', text: 'Network connection issue while saving.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const allFacilitiesList = useMemo(() => {
    const set = new Set([...DEFAULT_FACILITIES, ...(editForm.facilities || [])]);
    return Array.from(set);
  }, [editForm.facilities]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-32 select-none text-slate-800 font-sans">
      
      {/* ========================================================================= */}
      {/* 1. NATIVE BLUE HEADER BAR (Matches Doctors Page)                          */}
      {/* ========================================================================= */}
      <div className="sticky top-0 z-50 select-none w-full bg-[#649DD3] rounded-b-[18px] sm:rounded-b-[20px] shadow-xs">
        <div className="max-w-4xl mx-auto pt-3 pb-3 px-4 sm:px-6">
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
                Hospital Profile & Settings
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

              {/* Navigation Dropdown */}
              {showOptionsMenu && (
                <div
                  className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Hospital Switcher inside Menu */}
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

                  {hospitalData?.slug && (
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <Link
                        href={`/hospitals/${hospitalData.slug}`}
                        target="_blank"
                        onClick={() => setShowOptionsMenu(false)}
                        className="w-full px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-50 flex items-center gap-2 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View Public Profile ↗</span>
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
                      <span>Sign Out (লগআউট)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN SETTINGS FORM CONTAINER                                           */}
      {/* ========================================================================= */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 space-y-4">
        
        {/* Feedback Alert Toast */}
        {feedbackMessage && (
          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 text-xs font-bold ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          
          {/* ========================================================================= */}
          {/* 🌟 1. BRANDING & MEDIA (Logo & Cover Banner)                               */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                1. Visual Branding (Logo & Cover Banner)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Official hospital logo and wide cover banner displayed on your public profile.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              
              {/* Logo / Profile Picture */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <span className="text-xs font-bold text-slate-700 block">
                  Hospital Logo (1:1 Ratio)
                </span>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {editForm.logoUrl ? (
                      <img
                        src={editForm.logoUrl}
                        alt="Logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Building2 className="w-6 h-6 text-slate-300" />
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs">
                        <Upload className="w-3.5 h-3.5 text-slate-500" />
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, 'logoUrl')}
                          className="hidden"
                        />
                      </label>

                      {editForm.logoUrl && (
                        <button
                          type="button"
                          onClick={() => updateField('logoUrl', '')}
                          className="px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowLogoUrlInput(!showLogoUrlInput)}
                      className="text-[11px] text-sky-600 hover:underline font-medium block"
                    >
                      {showLogoUrlInput ? 'Hide image URL input' : 'Or enter image URL'}
                    </button>
                  </div>
                </div>

                {showLogoUrlInput && (
                  <input
                    type="url"
                    value={editForm.logoUrl}
                    onChange={(e) => updateField('logoUrl', e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white outline-none focus:border-sky-500"
                  />
                )}
              </div>

              {/* Cover Banner */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 block">
                    Cover Banner Photo (16:9 Ratio)
                  </span>
                  {editForm.coverUrl && (
                    <button
                      type="button"
                      onClick={() => updateField('coverUrl', '')}
                      className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="relative aspect-[16/7] rounded-xl overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                  {editForm.coverUrl ? (
                    <img
                      src={editForm.coverUrl}
                      alt="Cover"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-3 text-slate-400">
                      <Camera className="w-5 h-5 mx-auto mb-1 opacity-60" />
                      <span className="text-xs">No cover image uploaded</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer shadow-2xs">
                    <Upload className="w-3.5 h-3.5 text-slate-500" />
                    <span>Upload Banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'coverUrl')}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowCoverUrlInput(!showCoverUrlInput)}
                    className="text-[11px] text-sky-600 hover:underline font-medium"
                  >
                    {showCoverUrlInput ? 'Hide URL input' : 'Or enter banner URL'}
                  </button>
                </div>

                {showCoverUrlInput && (
                  <input
                    type="url"
                    value={editForm.coverUrl}
                    onChange={(e) => updateField('coverUrl', e.target.value)}
                    placeholder="https://example.com/banner.jpg"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white outline-none focus:border-sky-500"
                  />
                )}
              </div>

            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 2. GENERAL INFO & ACCREDITATION                                        */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                2. General Information & Accreditation
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hospital title, establishment year, institution category, and DGHS registration.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Hospital Name *
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g. Chuadanga Medical Center"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Institution Type
                </label>
                <select
                  value={editForm.hospitalType}
                  onChange={(e) => updateField('hospitalType', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white cursor-pointer"
                >
                  {HOSPITAL_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  DGHS / BMDC License Number
                </label>
                <input
                  type="text"
                  value={editForm.licenseNumber}
                  onChange={(e) => updateField('licenseNumber', e.target.value)}
                  placeholder="e.g. DGHS-12345"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Established Year
                </label>
                <input
                  type="number"
                  min="1900"
                  max="2099"
                  value={editForm.establishedYear}
                  onChange={(e) => updateField('establishedYear', e.target.value)}
                  placeholder="e.g. 2014"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Public URL Slug (Permanent Handle)
                </label>
                <input
                  type="text"
                  value={hospitalData?.slug || ''}
                  disabled
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-400 bg-slate-50 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 3. ABOUT HOSPITAL PROFILE (PUBLIC TAB)                                 */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-3">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                3. About Hospital (Public Profile Bio)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Detailed description of medical expertise, patient services, and specialty care shown under the "About Hospital" tab.
              </p>
            </div>

            <textarea
              rows={4}
              value={editForm.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="e.g. Chuadanga Medical Center is a premier healthcare institution providing expert doctor consultations, 24-hour emergency trauma care, modern operation theatres, and diagnostic laboratory services..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-sky-500 bg-white leading-relaxed"
            />
          </div>

          {/* ========================================================================= */}
          {/* 🌟 4. CONTACT INFORMATION & EMERGENCY HOTLINE                             */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                4. Contact Information & Hotlines
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Direct phone numbers for emergency admission, central reception, email, and web.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div>
                <label className="text-xs font-bold text-rose-700 block mb-1">
                  24/7 Emergency Hotline *
                </label>
                <input
                  type="text"
                  value={editForm.emergencyPhone}
                  onChange={(e) => updateField('emergencyPhone', e.target.value)}
                  placeholder="e.g. 01700-000000"
                  className="w-full px-3.5 py-2 rounded-xl border border-rose-200 text-xs sm:text-sm font-bold text-rose-900 outline-none focus:border-rose-500 bg-rose-50/20"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Reception & Appointment Phone *
                </label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="e.g. 01700-111222"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="contact@hospital.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Official Website
                </label>
                <input
                  type="url"
                  value={editForm.website}
                  onChange={(e) => updateField('website', e.target.value)}
                  placeholder="https://www.hospital.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                />
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 5. LOCATION & GOOGLE MAPS (GET DIRECTIONS)                             */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                5. Location & Google Maps Navigation (Get Directions)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Physical street address and Google Maps location link powering the "Get Directions" button on your public website.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Full Physical Address *
                </label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="e.g. Court Road, Chuadanga Sadar, Chuadanga"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                  required
                />
              </div>

              {/* Google Maps Direction URL */}
              <div className="p-3.5 rounded-xl border border-sky-200 bg-sky-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-sky-600" />
                    <span>Google Maps Location URL (Get Directions Button)</span>
                  </label>
                  {editForm.googleMapUrl && (
                    <a
                      href={editForm.googleMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-sky-700 hover:underline flex items-center gap-1"
                    >
                      <span>Test Map Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <input
                  type="url"
                  value={editForm.googleMapUrl}
                  onChange={(e) => updateField('googleMapUrl', e.target.value)}
                  placeholder="e.g. https://maps.app.goo.gl/abcdefg123456"
                  className="w-full px-3 py-2 rounded-xl border border-sky-300 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                />
                <p className="text-[11px] text-slate-500 leading-tight">
                  Paste your Google Maps pin link or share link. Patients clicking "Get Directions" on your profile will open GPS navigation directly here.
                </p>
              </div>

              {/* Coordinates (Optional) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Latitude (Optional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editForm.latitude}
                    onChange={(e) => updateField('latitude', e.target.value)}
                    placeholder="e.g. 23.6425"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Longitude (Optional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editForm.longitude}
                    onChange={(e) => updateField('longitude', e.target.value)}
                    placeholder="e.g. 88.8521"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 6. OPERATING HOURS & VISITING SCHEDULE                                 */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                6. Operating Hours & Visiting Schedule
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Inpatient visiting hours and outpatient consultation timings.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Inpatient Visiting Hours
                </label>
                <input
                  type="text"
                  value={editForm.visitingHours}
                  onChange={(e) => updateField('visitingHours', e.target.value)}
                  placeholder="e.g. 04:30 PM - 07:30 PM (Daily)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Outdoor OPD Timings
                </label>
                <input
                  type="text"
                  value={editForm.outdoorHours}
                  onChange={(e) => updateField('outdoorHours', e.target.value)}
                  placeholder="e.g. 08:00 AM - 09:00 PM (Emergency 24/7)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 bg-white"
                />
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 7. LIVE BED & ICU CAPACITY                                             */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900">
                7. Live Bed & ICU Capacity (Real-Time Counter)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time bed availability shown under the "Live Bed Counter" widget on your profile.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
              
              {/* General Beds */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                <span className="text-xs font-bold text-slate-800 block">
                  General Inpatient Beds
                </span>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Total Beds:</span>
                  <input
                    type="number"
                    min="0"
                    value={capacity.totalBeds}
                    onChange={(e) => {
                      setCapacity({ ...capacity, totalBeds: Math.max(0, parseInt(e.target.value) || 0) });
                      setHasUnsavedChanges(true);
                    }}
                    className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 bg-white text-right"
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Available:</span>
                  <input
                    type="number"
                    min="0"
                    value={capacity.availableBeds}
                    onChange={(e) => {
                      setCapacity({ ...capacity, availableBeds: Math.max(0, parseInt(e.target.value) || 0) });
                      setHasUnsavedChanges(true);
                    }}
                    className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-emerald-700 bg-white text-right"
                  />
                </div>
              </div>

              {/* ICU */}
              <div className={`p-3.5 rounded-xl border transition-all space-y-2.5 ${
                capacity.hasICU ? 'border-sky-300 bg-sky-50/30' : 'border-slate-200 bg-slate-50/60'
              }`}>
                <div 
                  onClick={() => {
                    setCapacity({ ...capacity, hasICU: !capacity.hasICU });
                    setHasUnsavedChanges(true);
                  }}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <span className="text-xs font-bold text-slate-800">ICU Facility</span>
                  <div className={`w-8 h-4.5 rounded-full p-0.5 transition-colors ${capacity.hasICU ? 'bg-sky-600' : 'bg-slate-300'}`}>
                    <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${capacity.hasICU ? 'translate-x-3.5' : 'translate-x-0'}`} />
                  </div>
                </div>

                {capacity.hasICU ? (
                  <div className="space-y-1.5 pt-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Total ICU:</span>
                      <input
                        type="number"
                        min="0"
                        value={capacity.icuBeds}
                        onChange={(e) => {
                          setCapacity({ ...capacity, icuBeds: Math.max(0, parseInt(e.target.value) || 0) });
                          setHasUnsavedChanges(true);
                        }}
                        className="w-16 px-1.5 py-0.5 rounded border border-slate-300 text-xs font-bold text-right bg-white"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Vacant:</span>
                      <input
                        type="number"
                        min="0"
                        value={capacity.availableIcuBeds}
                        onChange={(e) => {
                          setCapacity({ ...capacity, availableIcuBeds: Math.max(0, parseInt(e.target.value) || 0) });
                          setHasUnsavedChanges(true);
                        }}
                        className="w-16 px-1.5 py-0.5 rounded border border-slate-300 text-xs font-bold text-rose-700 text-right bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">ICU currently not configured</p>
                )}
              </div>

              {/* Cabin Rooms */}
              <div className={`p-3.5 rounded-xl border transition-all space-y-2.5 ${
                capacity.hasCabin ? 'border-sky-300 bg-sky-50/30' : 'border-slate-200 bg-slate-50/60'
              }`}>
                <div 
                  onClick={() => {
                    setCapacity({ ...capacity, hasCabin: !capacity.hasCabin });
                    setHasUnsavedChanges(true);
                  }}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <span className="text-xs font-bold text-slate-800">Cabin Rooms</span>
                  <div className={`w-8 h-4.5 rounded-full p-0.5 transition-colors ${capacity.hasCabin ? 'bg-sky-600' : 'bg-slate-300'}`}>
                    <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${capacity.hasCabin ? 'translate-x-3.5' : 'translate-x-0'}`} />
                  </div>
                </div>

                {capacity.hasCabin ? (
                  <div className="space-y-1.5 pt-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Total Cabins:</span>
                      <input
                        type="number"
                        min="0"
                        value={capacity.totalCabins}
                        onChange={(e) => {
                          setCapacity({ ...capacity, totalCabins: Math.max(0, parseInt(e.target.value) || 0) });
                          setHasUnsavedChanges(true);
                        }}
                        className="w-16 px-1.5 py-0.5 rounded border border-slate-300 text-xs font-bold text-right bg-white"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Vacant:</span>
                      <input
                        type="number"
                        min="0"
                        value={capacity.availableCabins}
                        onChange={(e) => {
                          setCapacity({ ...capacity, availableCabins: Math.max(0, parseInt(e.target.value) || 0) });
                          setHasUnsavedChanges(true);
                        }}
                        className="w-16 px-1.5 py-0.5 rounded border border-slate-300 text-xs font-bold text-sky-700 text-right bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">Cabins not configured</p>
                )}
              </div>

              {/* Central Oxygen */}
              <div className={`p-3.5 rounded-xl border transition-all space-y-2.5 ${
                capacity.hasCentralOxygen ? 'border-teal-300 bg-teal-50/30' : 'border-slate-200 bg-slate-50/60'
              }`}>
                <div 
                  onClick={() => {
                    setCapacity({ ...capacity, hasCentralOxygen: !capacity.hasCentralOxygen });
                    setHasUnsavedChanges(true);
                  }}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <span className="text-xs font-bold text-slate-800">Central Oxygen</span>
                  <div className={`w-8 h-4.5 rounded-full p-0.5 transition-colors ${capacity.hasCentralOxygen ? 'bg-teal-600' : 'bg-slate-300'}`}>
                    <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${capacity.hasCentralOxygen ? 'translate-x-3.5' : 'translate-x-0'}`} />
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-tight">
                  {capacity.hasCentralOxygen ? 'Central manifold supply operational' : 'Cylinder oxygen supply'}
                </p>
              </div>

            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 8. FACILITIES & MEDICAL UNITS (PUBLIC TAB)                             */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  8. Medical Facilities & Units ({editForm.facilities?.length || 0})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select available amenities and clinical units shown under the "Facilities" tab.
                </p>
              </div>

              {/* Add Custom Facility Input */}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={customFacilityInput}
                  onChange={(e) => setCustomFacilityInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomFacility();
                    }
                  }}
                  placeholder="Add custom facility..."
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-sky-500 w-44"
                />
                <button
                  type="button"
                  onClick={handleAddCustomFacility}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 inline mr-1" />
                  Add
                </button>
              </div>
            </div>

            {/* Facilities Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {allFacilitiesList.map((facilityName) => {
                const isSelected = editForm.facilities.includes(facilityName);
                return (
                  <div
                    key={facilityName}
                    onClick={() => toggleFacility(facilityName)}
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                      isSelected
                        ? 'border-sky-400 bg-sky-50/70 text-sky-950 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate pr-2">{facilityName}</span>
                    <div
                      className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 9. DIAGNOSTIC TESTS & LAB PRICING (PUBLIC TAB)                         */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  9. Diagnostic & Pathology Tests Pricing
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure test prices (CBC, X-Ray, CT Scan, USG) shown under the "Tests & Pricing" tab.
                </p>
              </div>

              <Link
                href={`/hospital/dashboard/tests?hospitalId=${selectedHospitalId}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition shadow-xs cursor-pointer shrink-0"
              >
                <Activity className="w-3.5 h-3.5 text-sky-400" />
                <span>Manage Tests & Pricing ↗</span>
              </Link>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 🌟 10. PUBLIC NOTICE BOARD                                                */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  10. Emergency Notice Board (Public Announcement Banner)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Top flash notice banner displayed at the head of your public profile for announcements.
                </p>
              </div>
            </div>

            <textarea
              rows={2}
              value={editForm.noticeText}
              onChange={(e) => updateField('noticeText', e.target.value)}
              placeholder="e.g. Free Eye Screening & Diabetes Camp this Friday. Dedicated 24-hour cardiac ambulance is operational."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-sky-500 bg-white"
            />
          </div>

        </form>

      </main>

      {/* ========================================================================= */}
      {/* 🌟 3. PROFESSIONAL FLOATING BOTTOM SAVE BAR (APPEARS ON ANY FORM CHANGE)  */}
      {/* Portaled directly to document.body so it hovers right above bottom nav    */}
      {/* without requiring any page scroll, on both mobile and desktop.           */}
      {/* ========================================================================= */}
      {isMounted && hasUnsavedChanges && createPortal(
        <div className="fixed bottom-[76px] md:bottom-6 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-1.25rem)] sm:w-[calc(100%-2rem)] max-w-lg bg-slate-950/95 backdrop-blur-xl text-white rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.35)] border border-slate-700/80 px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3 animate-in slide-in-from-bottom-4 fade-in duration-200">
          
          {/* Status Indicator & Text */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0 shadow-[0_0_8px_rgba(251,191,36,0.7)]" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white tracking-wide truncate">
                Unsaved Changes
              </p>
              <p className="text-[10.5px] sm:text-[11px] text-slate-400 truncate">
                Save your changes to update public profile
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscard}
              disabled={profileSaving}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 active:scale-95 transition cursor-pointer disabled:opacity-50"
            >
              Discard
            </button>

            <button
              type="button"
              onClick={() => handleSaveProfile()}
              disabled={profileSaving}
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-95 text-white text-xs font-bold shadow-md shadow-sky-600/30 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {profileSaving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>

        </div>,
        document.body
      )}

    </div>
  );
}

export default function HospitalSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
          <div className="w-8 h-8 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <SettingsPageContent />
    </Suspense>
  );
}
