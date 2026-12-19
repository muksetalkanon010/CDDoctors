'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Menu,
  Search,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Building2,
  Activity,
  Tv,
  Users,
  Stethoscope,
  X,
  ExternalLink,
  Plus,
  Trash2,
  Sparkles,
  LogOut,
  Home,
} from 'lucide-react';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';

interface DiagnosticTestItem {
  id: string;
  testId: string;
  hospitalId: string;
  price: number;
  availabilityStatus: 'AVAILABLE' | 'UNAVAILABLE';
  lastVerifiedAt?: string | null;
  test?: {
    id: string;
    name: string;
    nameBn?: string | null;
    slug?: string | null;
    category?: string | null;
    aliases?: string | null;
  };
}

function TestsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialHospitalId = searchParams.get('hospitalId') || '';

  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(initialHospitalId);
  const [hospitalData, setHospitalData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);
  const [testAvailabilities, setTestAvailabilities] = useState<DiagnosticTestItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // New Test Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTestName, setNewTestName] = useState('');
  const [newTestPrice, setNewTestPrice] = useState<string>('');
  const [newTestCategory, setNewTestCategory] = useState('Pathology');
  const [isAddingTest, setIsAddingTest] = useState(false);
  const [deletingTestId, setDeletingTestId] = useState<string | null>(null);

  const optionsMenuRef = useRef<HTMLDivElement>(null);
  const newTestInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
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

  // Cache key helper for instant zero-lag rendering
  const getCacheKey = (hId?: string) => `cddoctors_tests_${hId || 'default'}`;

  // Instant SWR cache initialization on mount
  useEffect(() => {
    try {
      const cached = sessionStorage.getItem(getCacheKey(selectedHospitalId));
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.tests && parsed.tests.length > 0) {
          setHospitalData(parsed.hospital);
          setTestAvailabilities(parsed.tests);
          setLoading(false);
        }
      }
    } catch {}
  }, []);

  // Fetch hospital data and tests with high-speed dedicated endpoint
  const loadData = async (hId?: string, silent = false) => {
    if (!silent && testAvailabilities.length === 0) setLoading(true);
    setFeedbackMessage(null);
    try {
      const targetId = hId || selectedHospitalId;
      const url = targetId ? `/api/hospital/tests?hospitalId=${targetId}` : '/api/hospital/tests';
      const res = await fetch(url);
      const data = await res.json();

      if (data.success && data.hospital) {
        setHospitalData(data.hospital);
        if (!selectedHospitalId && data.hospital?.id) {
          setSelectedHospitalId(data.hospital.id);
        }

        const rawTests: DiagnosticTestItem[] = data.tests || [];
        setTestAvailabilities(rawTests);
        setHasUnsavedChanges(false);

        // Update instant cache for next visit
        try {
          sessionStorage.setItem(
            getCacheKey(targetId || data.hospital.id),
            JSON.stringify({ hospital: data.hospital, tests: rawTests })
          );
        } catch {}
      }
    } catch (err) {
      console.error('Failed to load tests data:', err);
      if (testAvailabilities.length === 0) {
        setFeedbackMessage({ type: 'error', text: 'Failed to load tests. Please refresh.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Revalidate in background if cache already loaded, or fetch immediately
    loadData(selectedHospitalId, testAvailabilities.length > 0);
  }, [selectedHospitalId]);

  // Update a single test price
  const updatePrice = (testId: string, price: number) => {
    setHasUnsavedChanges(true);
    setTestAvailabilities((prev) =>
      prev.map((ta) => (ta.testId === testId ? { ...ta, price: Math.max(0, price) } : ta))
    );
  };

  // Save all prices
  const handleSaveTests = async () => {
    const targetHId = selectedHospitalId || hospitalData?.id;
    if (!targetHId) return;

    setSaving(true);
    setFeedbackMessage(null);
    try {
      const testPricesPayload = testAvailabilities.map((ta) => ({
        testId: ta.testId,
        price: ta.price,
        availabilityStatus: ta.availabilityStatus || 'AVAILABLE',
      }));

      const res = await fetch('/api/hospital/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId: targetHId,
          testPrices: testPricesPayload,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setHasUnsavedChanges(false);
        try {
          sessionStorage.setItem(
            getCacheKey(targetHId),
            JSON.stringify({ hospital: hospitalData, tests: testAvailabilities })
          );
        } catch {}
        setFeedbackMessage({
          type: 'success',
          text: 'Test prices saved successfully!',
        });
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        setFeedbackMessage({ type: 'error', text: data.error || 'Failed to save test prices.' });
      }
    } catch (e) {
      setFeedbackMessage({ type: 'error', text: 'Network error occurred while saving.' });
    } finally {
      setSaving(false);
    }
  };

  // Add a new custom test
  const handleAddNewTest = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetHId = selectedHospitalId || hospitalData?.id;
    if (!targetHId || !newTestName.trim()) return;

    setIsAddingTest(true);
    try {
      const res = await fetch('/api/hospital/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalId: targetHId,
          name: newTestName.trim(),
          price: newTestPrice ? parseInt(newTestPrice, 10) : 500,
          category: newTestCategory || 'General Pathology',
        }),
      });

      const data = await res.json();
      if (data.success && data.availability) {
        setTestAvailabilities((prev) => {
          const exists = prev.some((t) => t.testId === data.availability.testId);
          const updated = exists
            ? prev.map((t) => (t.testId === data.availability.testId ? data.availability : t))
            : [data.availability, ...prev];
          try {
            sessionStorage.setItem(
              getCacheKey(targetHId),
              JSON.stringify({ hospital: hospitalData, tests: updated })
            );
          } catch {}
          return updated;
        });

        setNewTestName('');
        setNewTestPrice('');
        setShowAddForm(false);
        setFeedbackMessage({
          type: 'success',
          text: `"${newTestName.trim()}" added to test list!`,
        });
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        setFeedbackMessage({ type: 'error', text: data.error || 'Failed to add test.' });
      }
    } catch (err) {
      setFeedbackMessage({ type: 'error', text: 'Network error while adding test.' });
    } finally {
      setIsAddingTest(false);
    }
  };

  // Remove / delete a test from list
  const handleDeleteTest = async (testId: string, testName?: string) => {
    const targetHId = selectedHospitalId || hospitalData?.id;
    if (!targetHId || !testId) return;

    const confirmed = window.confirm(`Remove "${testName || 'this test'}" from your hospital list?`);
    if (!confirmed) return;

    setDeletingTestId(testId);
    try {
      const res = await fetch(`/api/hospital/tests?hospitalId=${targetHId}&testId=${testId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setTestAvailabilities((prev) => {
          const updated = prev.filter((t) => t.testId !== testId);
          try {
            sessionStorage.setItem(
              getCacheKey(targetHId),
              JSON.stringify({ hospital: hospitalData, tests: updated })
            );
          } catch {}
          return updated;
        });
        setFeedbackMessage({
          type: 'success',
          text: `Test removed successfully.`,
        });
        setTimeout(() => setFeedbackMessage(null), 3500);
      } else {
        setFeedbackMessage({ type: 'error', text: data.error || 'Failed to remove test.' });
      }
    } catch (err) {
      setFeedbackMessage({ type: 'error', text: 'Network error while removing test.' });
    } finally {
      setDeletingTestId(null);
    }
  };

  // Filter tests by search query
  const filteredTests = useMemo(() => {
    if (!searchQuery.trim()) return testAvailabilities;
    const term = searchQuery.toLowerCase().trim();
    return testAvailabilities.filter((ta) => {
      return (
        ta.test?.name?.toLowerCase().includes(term) ||
        ta.test?.nameBn?.toLowerCase().includes(term) ||
        ta.test?.category?.toLowerCase().includes(term)
      );
    });
  }, [testAvailabilities, searchQuery]);

  return (
    <div className="min-h-screen bg-[#F4F5F7] font-bengali pb-28 sm:pb-20 select-none">
      
      {/* ========================================================================= */}
      {/* 🌟 1. NATIVE BLUE HEADER BAR (Exact Match to User Mobile Header Standard) */}
      {/* ========================================================================= */}
      <div className="sticky top-0 z-50 font-bengali select-none w-full bg-[#649DD3] rounded-b-[18px] sm:rounded-b-[20px] shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto pt-3 pb-3 px-4 sm:px-6">
          <div className="flex items-center justify-between">
            
            {/* Back Button */}
            <button
              type="button"
              onClick={() => router.push(`/hospital/dashboard?hospitalId=${selectedHospitalId || hospitalData?.id}`)}
              className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white flex items-center justify-center backdrop-blur-md transition-all duration-200 active:scale-90 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
              aria-label="Go Back"
              title="Back to Dashboard"
            >
              <ChevronLeft className="w-4 h-4 text-white" />
            </button>

            {/* Page Title */}
            <div className="text-center min-w-0 px-2 flex-1">
              <h1 className="text-[17px] sm:text-[18.5px] font-bold text-white tracking-wide truncate">
                Diagnostic & Lab Tests
              </h1>
            </div>

            {/* Options Menu Button */}
            <div className="relative" ref={optionsMenuRef}>
              <button
                type="button"
                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-md transition-all active:scale-95 border border-white/25 cursor-pointer shrink-0 shadow-2xs"
                aria-label="Options"
                title="Portal Menu"
              >
                <Menu className="w-4 h-4 text-white" />
              </button>

              {/* Navigation Dropdown */}
              {showOptionsMenu && (
                <div
                  className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-3.5 py-1.5 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Hospital Navigation
                  </div>

                  <Link
                    href={`/hospital/dashboard?hospitalId=${selectedHospitalId || hospitalData?.id}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Building2 className="w-4 h-4 text-sky-600" />
                    <span>Overview Dashboard</span>
                  </Link>

                  <Link
                    href={`/hospital/dashboard/doctors?hospitalId=${selectedHospitalId || hospitalData?.id}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Stethoscope className="w-4 h-4 text-emerald-600" />
                    <span>Doctors & Specialists</span>
                  </Link>

                  <Link
                    href={`/hospital/reception?hospitalId=${selectedHospitalId || hospitalData?.id}`}
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-indigo-600" />
                    <span>OPD Reception Desk</span>
                  </Link>

                  <Link
                    href={`/hospital/tv-display?hospitalId=${selectedHospitalId || hospitalData?.id}`}
                    target="_blank"
                    onClick={() => setShowOptionsMenu(false)}
                    className="w-full px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Tv className="w-4 h-4 text-amber-500" />
                    <span>Lobby TV Display</span>
                  </Link>

                  {hospitalData?.slug && (
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <Link
                        href={`/hospitals/${hospitalData.slug}`}
                        target="_blank"
                        onClick={() => setShowOptionsMenu(false)}
                        className="w-full px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Public Hospital View</span>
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
      {/* 🌟 2. MAIN CONTAINER & CONTROLS STRIP                                     */}
      {/* ========================================================================= */}
      <main className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-5 space-y-3.5 sm:space-y-4">
        
        {/* ========================================================================= */}
        {/* 🌟 3. TOP CONTROL CARD (Simplified: Hospital Name, Add Test, Save, Search) */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3.5">
          
          {/* Row 1: Hospital Name + Primary Actions (+ Add Test & Save Pricing) */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-black text-slate-900 truncate">
                  {hospitalData?.name || 'Chuadanga Medical Center'}
                </h2>
                <OfficialVerifiedBadge size={15} />
              </div>
              <p className="text-[11px] font-medium text-slate-400 truncate mt-0.5">
                {testAvailabilities.length} Tests in Price List
              </p>
            </div>

            {/* Action Buttons: + Add Test & Save Pricing */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(!showAddForm);
                  if (!showAddForm) {
                    setTimeout(() => newTestInputRef.current?.focus(), 150);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold border border-sky-200/80 shadow-xs transition active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Test</span>
              </button>

              <button
                type="button"
                onClick={handleSaveTests}
                disabled={saving}
                className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50 ${
                  hasUnsavedChanges
                    ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 ring-2 ring-emerald-300/60'
                    : 'bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700'
                }`}
              >
                <Save className={`w-3.5 h-3.5 stroke-[2.5] ${saving ? 'animate-spin' : ''}`} />
                <span>{saving ? 'Saving...' : hasUnsavedChanges ? 'Save *' : 'Save'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Search Input + Refresh */}
          <div className="flex items-center gap-2 pt-0.5">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200/90 bg-slate-50 flex-1 text-xs shadow-2xs focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-100 transition-all">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search test name (e.g. CBC, USG, X-Ray, ECG)..."
                className="bg-transparent border-none text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => loadData()}
              disabled={loading}
              title="Refresh Tests"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-all cursor-pointer shadow-2xs shrink-0"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-sky-600' : ''}`} />
            </button>
          </div>

        </div>

        {/* Global Feedback Banner */}
        {feedbackMessage && (
          <div
            className={`p-3 sm:p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-bold shadow-2xs animate-in fade-in duration-200 ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {feedbackMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="truncate">{feedbackMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 🌟 4. INLINE ADD NEW TEST CARD (When hospital owner wants to add a test)   */}
        {/* ========================================================================= */}
        {showAddForm && (
          <form
            onSubmit={handleAddNewTest}
            className="bg-white p-4 sm:p-5 rounded-3xl border-2 border-sky-500/40 shadow-md space-y-3.5 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-600" />
                <h3 className="text-xs sm:text-sm font-black text-slate-900">
                  Add New Diagnostic Test
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              {/* Test Name Input */}
              <div className="sm:col-span-8">
                <input
                  ref={newTestInputRef}
                  type="text"
                  required
                  value={newTestName}
                  onChange={(e) => setNewTestName(e.target.value)}
                  placeholder="Test name (e.g. Thyroid Profile, Serum Calcium, Vitamin D)"
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 placeholder-slate-400 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none transition-all"
                />
              </div>

              {/* Price Input */}
              <div className="sm:col-span-4 flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-100 transition-all">
                <span className="text-xs font-bold text-slate-500">৳</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  required
                  value={newTestPrice}
                  onChange={(e) => setNewTestPrice(e.target.value)}
                  placeholder="Price (BDT)"
                  className="w-full bg-transparent text-right font-black text-sm text-slate-900 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isAddingTest || !newTestName.trim()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 text-white text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{isAddingTest ? 'Adding...' : 'Add to List'}</span>
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* 🌟 5. SIMPLIFIED TEST ITEMS LIST (Just Test Name & Price Input)            */}
        {/* ========================================================================= */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
              Test Price List ({filteredTests.length})
            </h3>
            <span className="text-[11px] font-bold text-slate-400">
              Type price to change
            </span>
          </div>

          {loading && testAvailabilities.length === 0 ? (
            <div className="space-y-2 animate-pulse">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-white px-3.5 py-3 sm:px-4 sm:py-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between"
                >
                  <div className="h-4 bg-slate-200/80 rounded-md w-44 sm:w-64" />
                  <div className="h-8 bg-slate-100 rounded-xl w-20" />
                </div>
              ))}
            </div>
          ) : filteredTests.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 font-bold text-xs space-y-2">
              <p>No tests found.</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-sky-600 hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTests.map((ta) => {
                const isDeleting = deletingTestId === ta.testId;

                return (
                  <div
                    key={ta.testId}
                    className="bg-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all flex items-center justify-between gap-3"
                  >
                    {/* Left: Test Name Only */}
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-xs sm:text-sm text-nuvicaNavy-950 leading-snug truncate">
                        {ta.test?.name || 'Diagnostic Test'}
                      </h4>
                    </div>

                    {/* Right: Price Input Box & Quick Delete Button */}
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-xl px-2.5 py-1.5 focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-100 transition-all shadow-2xs">
                        <span className="text-xs font-bold text-slate-400">৳</span>
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={ta.price ?? ''}
                          onChange={(e) => updatePrice(ta.testId, Number(e.target.value))}
                          className="w-16 sm:w-20 text-right font-black text-xs sm:text-sm text-slate-900 bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          placeholder="0"
                        />
                      </div>

                      {/* Remove Test Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteTest(ta.testId, ta.test?.name)}
                        disabled={isDeleting}
                        title="Remove test"
                        className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Save Reminder */}
          {filteredTests.length > 0 && hasUnsavedChanges && (
            <div className="pt-2 flex items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border-2 border-emerald-500/40 shadow-xs animate-in fade-in duration-150">
              <span className="text-xs font-bold text-slate-700">
                You have unsaved price changes
              </span>
              <button
                type="button"
                onClick={handleSaveTests}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 transition-all"
              >
                <Save className={`w-3.5 h-3.5 stroke-[2.5] ${saving ? 'animate-spin' : ''}`} />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          )}
        </section>

      </main>

    </div>
  );
}

export default function TestsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400 text-xs font-bold">Loading diagnostic tests...</div>}>
      <TestsPageContent />
    </Suspense>
  );
}
