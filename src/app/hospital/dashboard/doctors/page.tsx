'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Search,
  SlidersHorizontal,
  ChevronDown,
  X,
  Send,
  CheckCircle2,
  Clock,
  Building2,
  AlertCircle,
  RotateCcw,
  Check,
  Menu,
  MapPin,
  Calendar,
  DollarSign,
  Stethoscope,
  Sparkles,
  UserCheck,
  Plus
} from 'lucide-react';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';
import DoctorCardItem from '@/components/DoctorCardItem';
import AddDoctorModal from '@/components/hospital/AddDoctorModal';
import { BD_DIVISIONS_MAP, ALL_BD_DISTRICTS, getDivisionByDistrict } from '@/components/CustomLocationSelector';
import { FALLBACK_DOCTORS } from '@/lib/staticHospitalData';

export interface SpecialtyCategory {
  id: string;
  labelBn: string;
  keywords: string[];
}

const SPECIALTY_CATEGORIES: SpecialtyCategory[] = [
  { id: 'all', labelBn: 'সকল বিশেষজ্ঞ', keywords: [] },
  { id: 'medicine', labelBn: 'মেডিসিন ও ডায়াবেটিস', keywords: ['medicine', 'diabet', 'মেডিসিন', 'ডায়াবেটিস', 'internal'] },
  { id: 'cardiology', labelBn: 'হৃদরোগ (কার্ডিওলজি)', keywords: ['cardio', 'heart', 'কার্ডিওলজি', 'হৃদরোগ'] },
  { id: 'gynecology', labelBn: 'স্ত্রী ও প্রসূতি রোগ', keywords: ['gynae', 'obs', 'স্ত্রী', 'প্রসূতি', 'women', 'maternal'] },
  { id: 'pediatrics', labelBn: 'শিশু রোগ ও নবজাতক', keywords: ['pediatric', 'paed', 'child', 'শিশু', 'neonat'] },
  { id: 'orthopedics', labelBn: 'অর্থোপেডিক্স ও হাড়জোড়', keywords: ['ortho', 'bone', 'অর্থোপেডিক্স', 'হাড়', 'trauma', 'spine'] },
  { id: 'neurology', labelBn: 'নিউরোমেডিসিন ও ব্রেইন', keywords: ['neuro', 'brain', 'নিউরো', 'স্ট্রোক', 'stroke'] },
  { id: 'dermatology', labelBn: 'চর্ম, এলার্জি ও যৌন', keywords: ['dermat', 'skin', 'চর্ম', 'এলার্জি', 'laser'] },
  { id: 'eye', labelBn: 'চক্ষু রোগ (Eye)', keywords: ['eye', 'ophthalm', 'চক্ষু', 'চোখ', 'phaco'] },
  { id: 'ent', labelBn: 'নাক, কান ও গলা (ENT)', keywords: ['ent', 'ear', 'nose', 'throat', 'নাক', 'কান', 'গলা'] },
  { id: 'surgery', labelBn: 'জেনারেল ও ল্যাপারোস্কোপিক সার্জারি', keywords: ['surgery', 'surgeon', 'সার্জারি', 'সার্জন', 'laparoscopic'] },
  { id: 'gastroenterology', labelBn: 'গ্যাস্ট্রোএন্টারোলজি ও লিভার', keywords: ['gastro', 'liver', 'লিভার', 'গ্যাস্ট্রো', 'endoscop'] },
  { id: 'chest', labelBn: 'বক্ষব্যাধি ও অ্যাজমা', keywords: ['chest', 'pulmon', 'asthma', 'বক্ষব্যাধি', 'অ্যাজমা', 'respiratory'] },
  { id: 'urology', labelBn: 'ইউরোলজি ও কিডনি সার্জারি', keywords: ['uro', 'kidney', 'ইউরোলজি', 'কিডনি', 'nephro'] },
  { id: 'dental', labelBn: 'ডেন্টাল ও মুখরোগ', keywords: ['dental', 'dent', 'দাঁত', 'ডেন্টাল', 'oral'] },
];

function toBanglaDigits(str: string | number): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(str).replace(/[0-9]/g, (d) => bnDigits[parseInt(d, 10)]);
}

interface CustomDropdownOption {
  value: string;
  label: string;
}

interface CustomSmoothDropdownProps {
  label: string;
  value: string;
  options: CustomDropdownOption[];
  onChange: (val: string) => void;
  alignRight?: boolean;
}

function CustomSmoothDropdown({
  label,
  value,
  options,
  onChange,
  alignRight = false,
}: CustomSmoothDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const selectedOption = options.find((o) => o.value === value) || options[0];
  const displayLabel = selectedOption?.label || value;

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="text-[11px] sm:text-xs font-bold text-slate-500 mb-1 block">
        {label}
      </label>

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-white border rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-slate-800 flex items-center justify-between cursor-pointer transition-all shadow-2xs text-left ${
          isOpen
            ? 'border-blue-500 ring-2 ring-blue-500/20'
            : 'border-slate-200/90 hover:border-slate-300'
        }`}
        title={displayLabel}
      >
        <span className="truncate pr-2">{displayLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-blue-600' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute top-[calc(100%+6px)] ${
            alignRight ? 'right-0' : 'left-0'
          } min-w-[240px] sm:min-w-[280px] max-w-[calc(100vw-36px)] bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-2 z-50 max-h-72 overflow-y-auto overscroll-contain animate-fadeIn`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={`${opt.value}-${idx}`}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 text-blue-600 font-bold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="truncate pr-2">{opt.label}</span>
                {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function extractHospitalDistrict(hospital: any): { district: string; division: string } | null {
  if (!hospital) return null;

  // 1. Check direct relation: hospital.district
  if (hospital.district?.nameBn) {
    const distNameBn = hospital.district.nameBn.trim();
    const divNameBn = hospital.district.division?.nameBn || getDivisionByDistrict(distNameBn);
    return {
      district: distNameBn,
      division: divNameBn || 'খুলনা',
    };
  }

  // 2. Scan hospital name, address, or slug against ALL_BD_DISTRICTS
  const fullText = `${hospital.name || ''} ${hospital.address || ''} ${hospital.slug || ''}`.toLowerCase();
  for (const dist of ALL_BD_DISTRICTS) {
    if (fullText.includes(dist.toLowerCase())) {
      return {
        district: dist,
        division: getDivisionByDistrict(dist),
      };
    }
  }

  // 3. Chuadanga alias check (common fallback)
  if (
    fullText.includes('chuadanga') ||
    fullText.includes('চুয়াডাঙ্গা') ||
    fullText.includes('চুয়াডাঙ্গা') ||
    fullText.includes('alamdanga') ||
    fullText.includes('আলমডাঙ্গা')
  ) {
    return {
      district: 'চুয়াডাঙ্গা',
      division: 'খুলনা',
    };
  }

  return {
    district: 'চুয়াডাঙ্গা',
    division: 'খুলনা',
  };
}

function HospitalDoctorsDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialHospitalId = searchParams.get('hospitalId') || '';

  // Main state
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(initialHospitalId);
  const [hospitalData, setHospitalData] = useState<any>(null);
  const [allDoctors, setAllDoctors] = useState<any[]>([]);
  const [hospitalAffiliations, setHospitalAffiliations] = useState<any[]>([]);
  const [sentDoctorIds, setSentDoctorIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(true);

  // Default Hospital Location (District & Division where hospital profile was created)
  const [defaultLoc, setDefaultLoc] = useState<{ district: string; division: string }>({
    district: 'চুয়াডাঙ্গা',
    division: 'খুলনা',
  });

  // Filters State - Defaults to the hospital's registered district & division
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedDivision, setSelectedDivision] = useState('খুলনা');
  const [selectedDistrict, setSelectedDistrict] = useState('চুয়াডাঙ্গা');
  const [selectedHospital, setSelectedHospital] = useState('সব হাসপাতাল');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');

  // Quick Send Request State & Minimal English Popup
  const [sendingDoctorId, setSendingDoctorId] = useState<string | null>(null);
  const [requestSentPopup, setRequestSentPopup] = useState<{
    isOpen: boolean;
    doctorName: string;
  } | null>(null);

  // Global Toast & Add Doctor Modal
  const [feedbackToast, setFeedbackToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);

  // 1. Ultra-Fast Parallel Data Loading & Cache Hydration
  const loadInitialData = async () => {
    try {
      const targetHId = selectedHospitalId;
      const hUrl = targetHId
        ? `/api/hospital/dashboard?hospitalId=${targetHId}`
        : '/api/hospital/dashboard';
      const affUrl = targetHId
        ? `/api/hospital/affiliations?hospitalId=${targetHId}&status=ALL`
        : null;
      const docUrl = '/api/doctors?limit=100';

      const [hData, affData, docData] = await Promise.all([
        fetch(hUrl).then((r) => r.json()).catch(() => null),
        affUrl ? fetch(affUrl).then((r) => r.json()).catch(() => null) : Promise.resolve(null),
        fetch(docUrl).then((r) => r.json()).catch(() => null),
      ]);

      if (hData?.success && hData?.hospital) {
        setHospitalData(hData.hospital);
        if (!selectedHospitalId) {
          setSelectedHospitalId(hData.hospital.id);
        }

        const loc = extractHospitalDistrict(hData.hospital);
        if (loc) {
          setDefaultLoc(loc);
          setSelectedDistrict(loc.district);
          setSelectedDivision(loc.division);
        }

        try {
          sessionStorage.setItem(`cd_hosp_${targetHId || hData.hospital.id}`, JSON.stringify(hData.hospital));
        } catch {}
      }

      if (affData?.success && Array.isArray(affData.affiliations)) {
        setHospitalAffiliations(affData.affiliations);
        try {
          sessionStorage.setItem(`cd_aff_${targetHId}`, JSON.stringify(affData.affiliations));
        } catch {}
      }

      if (docData?.success && Array.isArray(docData.doctors) && docData.doctors.length > 0) {
        setAllDoctors(docData.doctors);
        try {
          sessionStorage.setItem('cd_all_docs_100', JSON.stringify(docData.doctors));
        } catch {}
      } else if (!allDoctors.length) {
        setAllDoctors(FALLBACK_DOCTORS);
      }
    } catch (err) {
      console.error('Failed to load doctors directory:', err);
      if (!allDoctors.length) {
        setAllDoctors(FALLBACK_DOCTORS);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // ⚡ Instant Cache Hydration: Render in 0ms without waiting for network!
    if (typeof window !== 'undefined') {
      try {
        const cachedH = sessionStorage.getItem(`cd_hosp_${selectedHospitalId}`);
        const cachedDocs = sessionStorage.getItem('cd_all_docs_100');
        const cachedAff = sessionStorage.getItem(`cd_aff_${selectedHospitalId}`);
        let hasCachedData = false;

        if (cachedH) {
          const parsed = JSON.parse(cachedH);
          setHospitalData(parsed);
          const loc = extractHospitalDistrict(parsed);
          if (loc) {
            setDefaultLoc(loc);
            setSelectedDistrict(loc.district);
            setSelectedDivision(loc.division);
          }
          hasCachedData = true;
        }

        if (cachedDocs) {
          setAllDoctors(JSON.parse(cachedDocs));
          hasCachedData = true;
        }

        if (cachedAff) {
          setHospitalAffiliations(JSON.parse(cachedAff));
          hasCachedData = true;
        }

        if (hasCachedData) {
          setLoading(false); // Instantly display data!
        }
      } catch {}
    }

    // Quiet background live revalidation
    loadInitialData();
  }, [selectedHospitalId]);

  // Dynamic Dropdown Lists
  const hospitalNamesList = useMemo(() => {
    const set = new Set<string>();
    allDoctors.forEach((doc) => {
      if (doc.hospital?.name) set.add(doc.hospital.name);
      if (doc.schedules) {
        doc.schedules.forEach((s: any) => {
          if (s.chamberName && s.chamberName.trim()) set.add(s.chamberName.trim());
        });
      }
    });
    return Array.from(set).sort();
  }, [allDoctors]);

  const availableDistricts = useMemo(() => {
    if (selectedDivision === 'সব বিভাগ' || !BD_DIVISIONS_MAP[selectedDivision]) {
      const all: string[] = [];
      Object.values(BD_DIVISIONS_MAP).forEach((distList) => all.push(...distList));
      return Array.from(new Set(all)).sort();
    }
    return BD_DIVISIONS_MAP[selectedDivision] || [];
  }, [selectedDivision]);

  const divisionOptions = useMemo(() => [
    { value: 'সব বিভাগ', label: 'সব বিভাগ' },
    ...Object.keys(BD_DIVISIONS_MAP).map((divName) => ({ value: divName, label: divName })),
  ], []);

  const districtOptions = useMemo(() => [
    { value: 'সব শহর', label: 'সব শহর' },
    ...availableDistricts.map((distName) => ({ value: distName, label: distName })),
  ], [availableDistricts]);

  const hospitalOptions = useMemo(() => [
    { value: 'সব হাসপাতাল', label: 'সব হাসপাতাল' },
    ...hospitalNamesList.map((hosp) => ({ value: hosp, label: hosp })),
  ], [hospitalNamesList]);

  const specialtyOptions = useMemo(() => [
    { value: 'all', label: 'সব বিশেষজ্ঞ' },
    ...SPECIALTY_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => ({ value: cat.id, label: cat.labelBn })),
  ], []);

  // Filter doctors based on inputs
  const filteredDoctors = useMemo(() => {
    return allDoctors.filter((doc) => {
      const q = searchQuery.toLowerCase().trim();

      // Text match
      const matchesQuery =
        !q ||
        (doc.name && doc.name.toLowerCase().includes(q)) ||
        (doc.degrees && doc.degrees.toLowerCase().includes(q)) ||
        (doc.specialization && doc.specialization.toLowerCase().includes(q)) ||
        (doc.department?.nameEn && doc.department.nameEn.toLowerCase().includes(q)) ||
        (doc.department?.nameBn && doc.department.nameBn.toLowerCase().includes(q)) ||
        (doc.hospital?.name && doc.hospital.name.toLowerCase().includes(q)) ||
        (doc.bio && doc.bio.toLowerCase().includes(q));

      // Specialty Category match
      let matchesSpecialty = true;
      if (selectedSpecialty && selectedSpecialty !== 'all') {
        const cat = SPECIALTY_CATEGORIES.find((c) => c.id === selectedSpecialty);
        if (cat) {
          const docText = `
            ${doc.specialization || ''} 
            ${doc.department?.nameEn || ''} 
            ${doc.department?.nameBn || ''} 
            ${doc.degrees || ''} 
            ${doc.bio || ''}
          `.toLowerCase();
          matchesSpecialty = cat.keywords.some((kw) => docText.includes(kw.toLowerCase()));
        }
      }

      // Hospital match
      let matchesHospital = true;
      if (selectedHospital !== 'সব হাসপাতাল') {
        matchesHospital =
          doc.hospital?.name === selectedHospital ||
          doc.schedules?.some((s: any) => s.chamberName === selectedHospital);
      }

      // Division & District match
      let matchesLocation = true;
      if (selectedDivision !== 'সব বিভাগ' && selectedDivision !== 'সকল বিভাগ') {
        const divMatch =
          (doc.hospital?.district?.division?.nameBn && doc.hospital.district.division.nameBn.includes(selectedDivision)) ||
          (doc.hospital?.district?.division?.nameEn && doc.hospital.district.division.nameEn.toLowerCase().includes(selectedDivision.toLowerCase())) ||
          (typeof doc.hospital?.district?.division === 'string' && doc.hospital.district.division.includes(selectedDivision)) ||
          (doc.hospital?.district?.nameBn && getDivisionByDistrict(doc.hospital.district.nameBn) === selectedDivision) ||
          doc.schedules?.some((s: any) => s.division && s.division.includes(selectedDivision)) ||
          (selectedDivision === 'খুলনা' && (
            (doc.hospital?.address && (doc.hospital.address.toLowerCase().includes('chuadanga') || doc.hospital.address.includes('চুয়াডাঙ্গা') || doc.hospital.address.toLowerCase().includes('alamdanga') || doc.hospital.address.includes('আলমডাঙ্গা'))) ||
            (doc.hospital?.name && (doc.hospital.name.toLowerCase().includes('chuadanga') || doc.hospital.name.includes('চুয়াডাঙ্গা') || doc.hospital.name.toLowerCase().includes('alamdanga') || doc.hospital.name.includes('আলমডাঙ্গা'))) ||
            doc.schedules?.some((s: any) => s.district && (s.district.includes('চুয়াডাঙ্গা') || s.district.toLowerCase().includes('chuadanga')))
          ));
        if (!divMatch) matchesLocation = false;
      }

      if (matchesLocation && selectedDistrict !== 'সব শহর' && selectedDistrict !== 'সকল জেলা') {
        const cleanDist = selectedDistrict.replace(' জেলা', '').trim();
        const distMatch =
          (doc.hospital?.district?.nameBn && doc.hospital.district.nameBn.includes(cleanDist)) ||
          (doc.hospital?.district?.nameEn && doc.hospital.district.nameEn.toLowerCase().includes(cleanDist.toLowerCase())) ||
          (doc.hospital?.address && (doc.hospital.address.includes(cleanDist) || (cleanDist === 'চুয়াডাঙ্গা' && (doc.hospital.address.toLowerCase().includes('chuadanga') || doc.hospital.address.includes('আলমডাঙ্গা') || doc.hospital.address.toLowerCase().includes('alamdanga'))))) ||
          (doc.hospital?.name && (doc.hospital.name.includes(cleanDist) || (cleanDist === 'চুয়াডাঙ্গা' && (doc.hospital.name.toLowerCase().includes('chuadanga') || doc.hospital.name.includes('আলমডাঙ্গা'))))) ||
          doc.schedules?.some((s: any) => s.district && (s.district.includes(cleanDist) || (cleanDist === 'চুয়াডাঙ্গা' && (s.district.toLowerCase().includes('chuadanga') || s.district.includes('আলমডাঙ্গা'))))) ||
          (selectedHospitalId && (doc.hospitalId === selectedHospitalId || doc.hospital?.id === selectedHospitalId));
        if (!distMatch) matchesLocation = false;
      }

      return matchesQuery && matchesSpecialty && matchesHospital && matchesLocation;
    });
  }, [allDoctors, searchQuery, selectedSpecialty, selectedHospital, selectedDivision, selectedDistrict, selectedHospitalId]);

  const isFiltered =
    searchQuery.trim() !== '' ||
    selectedSpecialty !== 'all' ||
    selectedHospital !== 'সব হাসপাতাল' ||
    selectedDistrict !== defaultLoc.district ||
    selectedDivision !== defaultLoc.division;

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedDivision(defaultLoc.division);
    setSelectedDistrict(defaultLoc.district);
    setSelectedHospital('সব হাসপাতাল');
    setSelectedSpecialty('all');
  };

  // Memoized O(1) Instant Affiliation Map for Ultra-Smooth Rendering
  const affiliationMap = useMemo(() => {
    const map = new Map<string, 'APPROVED' | 'PENDING'>();

    if (Array.isArray(hospitalAffiliations)) {
      hospitalAffiliations.forEach((a: any) => {
        const dId = a.doctorId || a.doctor?.id;
        if (dId) {
          map.set(dId, a.approvalStatus === 'PENDING' ? 'PENDING' : 'APPROVED');
        }
      });
    }

    sentDoctorIds.forEach((id) => {
      map.set(id, 'PENDING');
    });

    return map;
  }, [hospitalAffiliations, sentDoctorIds]);

  const getDoctorAffiliationStatus = (doc: any): 'APPROVED' | 'PENDING' | 'NONE' => {
    if (affiliationMap.has(doc.id)) {
      return affiliationMap.get(doc.id)!;
    }

    if (doc.hospitalId === selectedHospitalId || doc.hospital?.id === selectedHospitalId) {
      return 'APPROVED';
    }

    if (doc.schedules && Array.isArray(doc.schedules)) {
      for (const s of doc.schedules) {
        if (
          s.hospitalId === selectedHospitalId ||
          (s.hospital && s.hospital.id === selectedHospitalId) ||
          (hospitalData?.name && s.chamberName && s.chamberName.includes(hospitalData.name))
        ) {
          return s.approvalStatus === 'PENDING' ? 'PENDING' : 'APPROVED';
        }
      }
    }

    return 'NONE';
  };

  // Quick One-Click Send Chamber Affiliation Request
  const handleQuickSendRequest = async (doc: any) => {
    const targetHId = selectedHospitalId || hospitalData?.id;
    if (!doc || !targetHId) return;

    setSendingDoctorId(doc.id);

    // 1. Instant Optimistic State: Mark as Pending immediately
    setSentDoctorIds((prev) => new Set(prev).add(doc.id));
    setHospitalAffiliations((prev) => [
      ...prev,
      {
        doctorId: doc.id,
        hospitalId: targetHId,
        approvalStatus: 'PENDING',
      },
    ]);

    // 2. Open clean, minimal English popup
    setRequestSentPopup({
      isOpen: true,
      doctorName: doc.name || 'Doctor',
    });

    try {
      const res = await fetch('/api/hospital/affiliations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId: targetHId,
          doctorId: doc.id,
          roomNumber: 'রুম ২০৪',
          consultationFee: doc.consultationFee || 500,
          status: 'PENDING',
          requestNote: `${hospitalData?.name || 'হাসপাতাল'} কর্তৃপক্ষ কর্তৃক চেম্বার খোলার আমন্ত্রণ ও রিকোয়েস্ট`,
        }),
      });

      const data = await res.json();
      if (data.success && data.schedule) {
        setHospitalAffiliations((prev) => [
          ...prev.filter((a) => (a.doctorId || a.doctor?.id) !== doc.id),
          {
            doctorId: doc.id,
            hospitalId: targetHId,
            approvalStatus: 'PENDING',
            ...data.schedule,
          },
        ]);
      }
    } catch (e) {
      console.error('Network error sending request:', e);
    } finally {
      setSendingDoctorId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] font-bengali pb-24 select-none">
      
      {/* ========================================================================= */}
      {/* 🌟 1. NATIVE BLUE HEADER BAR (Exact Match to User Website Mobile Header) */}
      {/* ========================================================================= */}
      <div className="sticky top-0 z-50 font-bengali select-none w-full bg-[#649DD3] rounded-b-[18px] sm:rounded-b-[20px] shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto pt-3 pb-3 px-4 sm:px-6">
          <div className="flex items-center justify-between">
            
            {/* Back Arrow Button with Direct Link to Hospital Dashboard */}
            <button
              type="button"
              onClick={() => router.push(`/hospital/dashboard?hospitalId=${selectedHospitalId}`)}
              className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white flex items-center justify-center backdrop-blur-md transition-all duration-200 active:scale-90 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
              aria-label="Go Back"
              title="ড্যাশবোর্ডে ফিরে যান"
            >
              <ChevronLeft className="w-4 h-4 text-white" />
            </button>

            {/* Centered Page Title */}
            <div className="text-center min-w-0 px-2 flex-1">
              <h1 className="text-[17px] sm:text-[18.5px] font-bold text-white tracking-wide truncate">
                বিশেষজ্ঞ ডাক্তার
              </h1>
            </div>

            {/* Options / Menu Button */}
            <button
              type="button"
              onClick={() => router.push(`/hospital/dashboard?hospitalId=${selectedHospitalId}`)}
              className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
              aria-label="Options"
              title="মেনু"
            >
              <Menu className="w-4 h-4 text-white" />
            </button>

          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🌟 2. MAIN CONTAINER & SEARCH/FILTER SECTION (Exact Match to User UI)   */}
      {/* ========================================================================= */}
      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-6 space-y-4 sm:space-y-6">
        
        {/* Global Toast Notification */}
        {feedbackToast && (
          <div
            className={`p-3.5 sm:p-4 rounded-2xl border flex items-start gap-3 text-xs sm:text-sm font-bold shadow-2xs animate-fadeIn ${
              feedbackToast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedbackToast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <div className="flex-1">{feedbackToast.text}</div>
            <button
              onClick={() => setFeedbackToast(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* 🌟 SEARCH & FILTER CARD (Custom Ultra-Smooth Popover Dropdowns) */}
        <div className="bg-white rounded-[28px] p-4 sm:p-6 shadow-xs border border-slate-200/80 space-y-4">
          
          {/* Top Row: Search Input + Blue Filter Button */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            
            {/* Search Input Box */}
            <div className="flex-1 relative flex items-center bg-[#F8FAFC] border border-slate-200/90 rounded-2xl px-3.5 sm:px-4 py-2.5 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all shadow-2xs">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-2 sm:mr-2.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ডাক্তারের নাম, হাসপাতাল বা বিশেষজ্ঞ খুঁজুন..."
                className="w-full bg-transparent text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none font-medium py-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer mr-0.5 shrink-0"
                  title="ক্লিয়ার করুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Button */}
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold text-xs sm:text-sm px-3.5 sm:px-5 py-3 rounded-2xl flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer shrink-0"
              title="Toggle filters"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">ফিল্টার</span>
            </button>

            {/* Add Doctor Button */}
            <button
              type="button"
              onClick={() => setShowAddDoctorModal(true)}
              className="bg-sky-600 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs sm:text-sm px-3.5 sm:px-5 py-3 rounded-2xl flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Doctor</span>
            </button>

          </div>

          {/* 2-Column Exact Filter Grid with Smooth Popover Dropdowns */}
          {isFilterOpen && (
            <div className="space-y-4 pt-1 animate-fadeIn">
              
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                
                {/* 🌐 ১. বিভাগ (Division) */}
                <CustomSmoothDropdown
                  label="বিভাগ"
                  value={selectedDivision}
                  options={divisionOptions}
                  onChange={(val) => {
                    setSelectedDivision(val);
                    if (val !== 'সব বিভাগ' && selectedDistrict !== 'সব শহর') {
                      const distsInDiv = BD_DIVISIONS_MAP[val] || [];
                      if (!distsInDiv.includes(selectedDistrict)) {
                        setSelectedDistrict('সব শহর');
                      }
                    }
                  }}
                />

                {/* 📍 ২. শহর (City / District) */}
                <CustomSmoothDropdown
                  label="শহর"
                  value={selectedDistrict}
                  options={districtOptions}
                  onChange={(val) => {
                    setSelectedDistrict(val);
                    if (val !== 'সব শহর') {
                      const div = getDivisionByDistrict(val);
                      if (div && selectedDivision !== div) {
                        setSelectedDivision(div);
                      }
                    }
                  }}
                  alignRight={true}
                />

                {/* 🏥 ৩. হাসপাতাল (Hospital) */}
                <CustomSmoothDropdown
                  label="হাসপাতাল"
                  value={selectedHospital}
                  options={hospitalOptions}
                  onChange={(val) => setSelectedHospital(val)}
                />

                {/* 🩺 ৪. বিশেষজ্ঞ (Specialty) */}
                <CustomSmoothDropdown
                  label="বিশেষজ্ঞ"
                  value={selectedSpecialty}
                  options={specialtyOptions}
                  onChange={(val) => setSelectedSpecialty(val)}
                  alignRight={true}
                />

              </div>

              {/* Bottom Row: Total Count + Reset / Close Action Link */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-500">
                  মোট প্রাপ্ত: <span className="text-sky-600 font-black">{toBanglaDigits(filteredDoctors.length)} জন</span> ডাক্তার
                </span>

                <div className="flex items-center gap-3">
                  {isFiltered && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                    >
                      ফিল্টার মুছুন
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsFilterOpen(false)}
                    className="text-xs font-bold text-sky-600 hover:underline cursor-pointer"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* ========================================================================= */}
        {/* 🌟 3. DOCTOR PROFILE CARDS LIST WITH "SEND REQUEST" BUTTON               */}
        {/* ========================================================================= */}
        {loading ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-9 h-9 border-3 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-black text-slate-500">বিশেষজ্ঞ ডাক্তার তালিকা লোড হচ্ছে...</p>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="bg-white rounded-[28px] p-8 sm:p-12 text-center border border-slate-200/80 shadow-xs space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
              <Stethoscope className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-black text-slate-800 text-base">কোনো ডাক্তার পাওয়া যায়নি</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                আপনার দেওয়া ফিল্টারের সাথে কোনো ডাক্তার মিলেনি। ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 py-2.5 px-5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs shadow-xs transition-all active:scale-95 inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ফিল্টার রিসেট করুন</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            
            {/* Top Bar Summary */}
            <div className="flex items-center justify-between px-1">
              <p className="text-xs sm:text-[13px] font-bold text-slate-500">
                নিবন্ধিত সকল ডাক্তার তালিকা ({toBanglaDigits(filteredDoctors.length)} জন)
              </p>
            </div>

            {/* Doctors Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 sm:gap-5">
              {filteredDoctors.map((doc) => {
                const status = getDoctorAffiliationStatus(doc);

                // Custom Left Button Logic
                let customButton: React.ReactNode;

                if (status === 'APPROVED') {
                  customButton = (
                    <div
                      className="w-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-black text-xs sm:text-[13px] px-3 py-2.5 rounded-2xl flex items-center justify-center gap-1.5 shadow-2xs select-none"
                      title="এই ডাক্তার বর্তমানে আপনার হাসপাতালে চেম্বার করছেন"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">কর্মরত আছেন</span>
                    </div>
                  );
                } else if (status === 'PENDING') {
                  customButton = (
                    <div
                      className="w-full bg-amber-50 text-amber-800 border border-amber-200/80 font-black text-xs sm:text-[13px] px-3 py-2.5 rounded-2xl flex items-center justify-center gap-1.5 shadow-2xs select-none"
                      title="ডাক্তারের অনুমোদনের অপেক্ষায় রয়েছে (Request is pending doctor approval)"
                    >
                      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="truncate">রিকোয়েস্ট পেন্ডিং</span>
                    </div>
                  );
                } else {
                  const isSending = sendingDoctorId === doc.id;
                  customButton = (
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={() => handleQuickSendRequest(doc)}
                      className="w-full bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-black text-xs sm:text-[13px] px-3 py-2.5 rounded-2xl flex items-center justify-center gap-1.5 transition-all duration-200 shadow-xs cursor-pointer active:scale-95 group/btn"
                      title="এই ডাক্তারকে হাসপাতালে চেম্বারের রিকোয়েস্ট পাঠান"
                    >
                      {isSending ? (
                        <span className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Sending...</span>
                        </span>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5 text-white shrink-0 group-hover/btn:translate-x-0.5 transition-transform" />
                          <span className="truncate">সেন্ড রিকোয়েস্ট</span>
                        </>
                      )}
                    </button>
                  );
                }

                return (
                  <DoctorCardItem
                    key={doc.id}
                    doc={{
                      ...doc,
                      hospital: hospitalData,
                    }}
                    customLeftButton={customButton}
                  />
                );
              })}
            </div>

          </div>
        )}

      </main>

      {/* ========================================================================= */}
      {/* 🌟 4. CLEAN & MINIMAL "REQUEST SENT" POPUP (ENGLISH)                      */}
      {/* ========================================================================= */}
      {requestSentPopup?.isOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fadeIn"
          onClick={() => setRequestSentPopup(null)}
        >
          <div
            className="relative w-full max-w-[340px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center space-y-4 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setRequestSentPopup(null)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Glowing Icon Badge */}
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 ring-4 ring-emerald-50">
              <Check className="w-7 h-7 stroke-[3]" />
            </div>

            {/* Title & Description in Clean English */}
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Request Sent
              </h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Chamber invitation has been successfully sent to{' '}
                <span className="font-bold text-slate-800">{requestSentPopup.doctorName}</span>.
              </p>
              <div className="pt-1">
                <span className="inline-block text-[11px] text-sky-700 font-semibold bg-sky-50 px-3 py-1 rounded-xl border border-sky-100">
                  🔔 Doctor received a notification in portal
                </span>
              </div>
            </div>

            {/* Action OK Button */}
            <button
              type="button"
              onClick={() => setRequestSentPopup(null)}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              OK, Got it
            </button>
          </div>
        </div>
      )}

      {/* Add Doctor Modal */}
      <AddDoctorModal
        isOpen={showAddDoctorModal}
        onClose={() => setShowAddDoctorModal(false)}
        hospitalId={selectedHospitalId}
        hospitalName={hospitalData?.name || 'Hospital'}
        onDoctorAdded={() => loadInitialData()}
      />

    </div>
  );
}

export default function HospitalDoctorsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center font-bengali">
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-xs">
            <div className="w-9 h-9 border-3 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-black text-slate-600">বিশেষজ্ঞ ডাক্তার তালিকা লোড হচ্ছে...</p>
          </div>
        </div>
      }
    >
      <HospitalDoctorsDirectoryContent />
    </Suspense>
  );
}
