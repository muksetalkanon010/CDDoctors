'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { MapPin, Plus, Building2, Search, X, ChevronDown } from 'lucide-react';
import AdminDropdown from '@/components/admin/AdminDropdown';
import { BD_DIVISIONS_MAP, getDivisionByDistrict } from '@/components/CustomLocationSelector';
import { getAdminCache, setAdminCache } from '@/lib/adminCache';

interface HospitalItem {
  id: string;
  name: string;
  hospitalType: string;
  status: string;
  address: string;
  district?: {
    id: string;
    nameBn: string;
    nameEn: string;
    division?: {
      nameBn: string;
      nameEn: string;
    } | null;
  } | null;
}

const DIVISION_NAMES = Object.keys(BD_DIVISIONS_MAP).filter((d) => d !== 'সকল বিভাগ');

const DIVISION_EN_MAP: Record<string, string> = {
  'খুলনা': 'Khulna',
  'ঢাকা': 'Dhaka',
  'চট্টগ্রাম': 'Chattogram',
  'রাজশাহী': 'Rajshahi',
  'বরিশাল': 'Barishal',
  'সিলেট': 'Sylhet',
  'রংপুর': 'Rangpur',
  'ময়মনসিংহ': 'Mymensingh',
};

export default function SuperAdminLocationsPage() {
  const [divisions, setDivisions] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<HospitalItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedDivision, setSelectedDivision] = useState<string>('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyWithHospitals, setOnlyWithHospitals] = useState(false);

  // Collapsible divisions (all open by default when filtered, or toggleable)
  const [collapsedDivisions, setCollapsedDivisions] = useState<Record<string, boolean>>({});

  // Add Location Modal
  const [showModal, setShowModal] = useState(false);
  const [locType, setLocType] = useState<'DIVISION' | 'DISTRICT'>('DISTRICT');
  const [selectedDivId, setSelectedDivId] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');

  const fetchLocations = async () => {
    const cached = getAdminCache('/api/admin/locations');
    if (cached?.divisions) {
      setDivisions(cached.divisions);
      if (cached.divisions.length > 0 && !selectedDivId) {
        setSelectedDivId(cached.divisions[0].id);
      }
      if (Array.isArray(cached.hospitals)) {
        setHospitals(cached.hospitals);
      }
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const res = await fetch('/api/admin/locations');
      const data = await res.json();
      if (data.divisions) {
        setDivisions(data.divisions);
        if (data.divisions.length > 0 && !selectedDivId) {
          setSelectedDivId(data.divisions[0].id);
        }
      }
      if (Array.isArray(data.hospitals)) {
        setHospitals(data.hospitals);
      }
      if (data && !data.error) {
        setAdminCache('/api/admin/locations', data);
      }
    } catch (err) {
      console.error('Failed to load locations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: locType,
        divisionId: locType === 'DISTRICT' ? selectedDivId : undefined,
        nameEn,
        nameBn,
      }),
    });
    if (res.ok) {
      setShowModal(false);
      setNameEn('');
      setNameBn('');
      fetchLocations();
    }
  };

  // Group hospitals by division -> district
  const hierarchy = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return DIVISION_NAMES.map((divName) => {
      const districtsInDiv = BD_DIVISIONS_MAP[divName] || [];

      const districtRows = districtsInDiv
        .map((distName) => {
          const distHospitals = hospitals.filter((h) => {
            const hDistBn = h.district?.nameBn?.trim() || '';
            const hDistEn = h.district?.nameEn?.trim() || '';
            const matchesDist =
              hDistBn === distName ||
              hDistEn.toLowerCase() === distName.toLowerCase() ||
              (!hDistBn && divName === 'খুলনা' && distName === 'চুয়াডাঙ্গা');
            if (!matchesDist) return false;

            if (!q) return true;
            return (
              h.name.toLowerCase().includes(q) ||
              distName.toLowerCase().includes(q) ||
              divName.toLowerCase().includes(q) ||
              (h.hospitalType || '').toLowerCase().includes(q)
            );
          });

          return {
            name: distName,
            hospitals: distHospitals,
          };
        })
        .filter((d) => {
          if (selectedDistrict !== 'ALL' && d.name !== selectedDistrict) return false;
          if (onlyWithHospitals && d.hospitals.length === 0) return false;
          if (q && d.hospitals.length === 0 && !d.name.toLowerCase().includes(q) && !divName.toLowerCase().includes(q)) {
            return false;
          }
          return true;
        });

      const totalHospitals = districtRows.reduce((sum, d) => sum + d.hospitals.length, 0);

      return {
        name: divName,
        nameEn: DIVISION_EN_MAP[divName] || divName,
        districts: districtRows,
        totalDistricts: districtsInDiv.length,
        totalHospitals,
      };
    }).filter((div) => {
      if (selectedDivision !== 'ALL' && div.name !== selectedDivision) return false;
      if ((onlyWithHospitals || selectedDistrict !== 'ALL' || q) && div.districts.length === 0) return false;
      return true;
    });
  }, [hospitals, selectedDivision, selectedDistrict, searchQuery, onlyWithHospitals]);

  const districtFilterOptions = useMemo(() => {
    const list =
      selectedDivision === 'ALL'
        ? DIVISION_NAMES.flatMap((d) => BD_DIVISIONS_MAP[d] || [])
        : BD_DIVISIONS_MAP[selectedDivision] || [];

    return [
      { value: 'ALL', label: 'All Districts (64)' },
      ...list.map((d) => ({ value: d, label: d })),
    ];
  }, [selectedDivision]);

  const divisionFilterOptions = useMemo(() => {
    return [
      { value: 'ALL', label: 'All Divisions (8)' },
      ...DIVISION_NAMES.map((d) => {
        const count = hospitals.filter((h) => getDivisionByDistrict(h.district) === d).length;
        return {
          value: d,
          label: `${d} (${DIVISION_EN_MAP[d] || d}) — ${count}`,
        };
      }),
    ];
  }, [hospitals]);

  const toggleDivision = (divName: string) => {
    setCollapsedDivisions((prev) => ({ ...prev, [divName]: !prev[divName] }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-nuvicaNavy-950 tracking-tight">
            Locations &amp; Hospitals
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-0.5">
            8 Divisions &bull; 64 Districts &bull; {hospitals.length} Registered Hospitals
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.97] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Location</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
        <AdminDropdown
          className="sm:col-span-4 min-w-0"
          value={selectedDivision}
          onChange={(val) => {
            setSelectedDivision(val);
            setSelectedDistrict('ALL');
          }}
          options={divisionFilterOptions}
        />

        <AdminDropdown
          className="sm:col-span-3 min-w-0"
          value={selectedDistrict}
          onChange={(val) => setSelectedDistrict(val)}
          searchable
          options={districtFilterOptions}
        />

        <div className="sm:col-span-5 flex items-center gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hospital or district..."
              className="w-full min-w-0 bg-slate-50 border border-slate-200/80 rounded-xl pl-8 pr-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-sky-500 focus:bg-white transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyWithHospitals((p) => !p)}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
              onlyWithHospitals
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            Active Only
          </button>
        </div>
      </div>

      {/* Division -> District -> Hospitals List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-5 animate-pulse space-y-3">
              <div className="h-4 w-48 bg-slate-100 rounded" />
              <div className="h-10 w-full bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : hierarchy.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-xs font-medium text-slate-400">
          No divisions, districts, or hospitals match your filter.
        </div>
      ) : (
        <div className="space-y-4">
          {hierarchy.map((div) => {
            const isCollapsed = !!collapsedDivisions[div.name];
            return (
              <div
                key={div.name}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden"
              >
                {/* Division Header */}
                <button
                  type="button"
                  onClick={() => toggleDivision(div.name)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                    <span className="font-black text-sm text-nuvicaNavy-950 truncate">
                      {div.name} বিভাগ
                    </span>
                    <span className="text-xs font-medium text-slate-400 hidden sm:inline">
                      ({div.nameEn})
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {div.districts.length} Districts
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        div.totalHospitals > 0
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {div.totalHospitals} {div.totalHospitals === 1 ? 'Hospital' : 'Hospitals'}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${
                        isCollapsed ? '-rotate-90' : 'rotate-0'
                      }`}
                    />
                  </div>
                </button>

                {/* District Rows */}
                <div
                  className={`grid transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="divide-y divide-slate-100 border-t border-slate-100">
                      {div.districts.map((dist) => (
                        <div
                          key={dist.name}
                          className="px-5 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 hover:bg-slate-50/40 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 sm:w-52 shrink-0 pt-0.5">
                            <span className="text-xs font-bold text-slate-800">{dist.name}</span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                dist.hospitals.length > 0
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {dist.hospitals.length}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            {dist.hospitals.length === 0 ? (
                              <span className="text-xs text-slate-300 font-medium">
                                No hospitals registered
                              </span>
                            ) : (
                              <ul className="space-y-1.5">
                                {dist.hospitals.map((h) => (
                                  <li
                                    key={h.id}
                                    className="flex items-center justify-between gap-3 text-xs"
                                  >
                                    <Link
                                      href={`/admin/hospitals/${h.id}/edit`}
                                      className="inline-flex items-center gap-2 min-w-0 font-semibold text-slate-700 hover:text-sky-700 transition-colors"
                                    >
                                      <Building2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                      <span className="truncate">{h.name}</span>
                                    </Link>
                                    <span className="text-[11px] font-medium text-slate-400 shrink-0">
                                      {h.hospitalType}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Location Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-sm text-nuvicaNavy-950">Add Division or District</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddLocation} className="space-y-3.5 text-xs">
              <AdminDropdown
                label="Type *"
                value={locType}
                onChange={(val) => setLocType(val as 'DIVISION' | 'DISTRICT')}
                options={[
                  { value: 'DISTRICT', label: 'District (জেলা)' },
                  { value: 'DIVISION', label: 'Division (বিভাগ)' },
                ]}
              />

              {locType === 'DISTRICT' && (
                <AdminDropdown
                  label="Under Division *"
                  value={selectedDivId}
                  onChange={(val) => setSelectedDivId(val)}
                  options={divisions.map((div) => ({
                    value: div.id,
                    label: `${div.nameEn} (${div.nameBn})`,
                  }))}
                />
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Chuadanga"
                  className="w-full border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-medium outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Name (Bangla) *
                </label>
                <input
                  type="text"
                  required
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  placeholder="e.g. চুয়াডাঙ্গা"
                  className="w-full border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-medium outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer transition-colors"
                >
                  Save Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
