'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { MapPin, Search, ChevronDown, Check, X } from 'lucide-react';

import { DistrictInfo, ALL_64_DISTRICTS } from '@/lib/districtUtils';
export type { DistrictInfo };
export { ALL_64_DISTRICTS };


// 🔍 Phonetic & Vowel-Agnostic Normalizer for English / Banglish transliteration search
function toBanglishPhonetic(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/['`\.\-_,\s]/g, '')
    .replace(/ph/g, 'f')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/bh/g, 'b')
    .replace(/v/g, 'b')
    .replace(/z/g, 'j')
    .replace(/w/g, 'o')
    .replace(/y/g, 'i')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/o/g, 'a') // o and a interchange (e.g. rongpur vs rangpur, bogra vs bagra, borisal vs barisal)
    .replace(/u/g, 'a') // u and a interchange (e.g. bogura vs bogra)
    .replace(/e/g, 'i'); // e and i interchange (e.g. jessore vs jashore)
}

// 📏 Levenshtein Distance for fuzzy typo tolerance
function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

// 🎯 Robust matcher matching direct substring, phonetic variation, or fuzzy similarity
function isDistrictMatch(district: DistrictInfo, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  // 1. Direct Bengali substring
  if (district.nameBn.includes(q)) return true;

  // 2. Direct English name or Alias substring match
  if (district.nameEn.toLowerCase().includes(q)) return true;
  for (const alias of district.aliases) {
    if (alias.toLowerCase().includes(q)) return true;
  }

  // 3. Phonetic normalizer match (e.g. "rongpur" matches "rangpur", "borisal" matches "barisal")
  const normQ = toBanglishPhonetic(q);
  if (normQ.length >= 2) {
    const normEn = toBanglishPhonetic(district.nameEn);
    if (normEn.includes(normQ) || normQ.includes(normEn)) return true;
    for (const alias of district.aliases) {
      const normAlias = toBanglishPhonetic(alias);
      if (normAlias.includes(normQ) || normQ.includes(normAlias)) return true;
    }
  }

  // 4. Fuzzy edit distance match for typos
  if (q.length >= 3) {
    const en = district.nameEn.toLowerCase();
    if (levenshteinDistance(q, en) <= 2) return true;
    for (const alias of district.aliases) {
      if (levenshteinDistance(q, alias.toLowerCase()) <= (q.length <= 4 ? 1 : 2)) return true;
    }
  }

  return false;
}

interface DistrictSelectDropdownProps {
  value: string;
  onChange: (district: string) => void;
  label?: string;
  className?: string;
  openDirection?: 'down' | 'up';
  accent?: 'sky' | 'rose';
}

export default function DistrictSelectDropdown({
  value,
  onChange,
  label = 'আপনার জেলা',
  className = '',
  openDirection = 'down',
  accent = 'sky',
}: DistrictSelectDropdownProps) {
  const isRose = accent === 'rose';
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      setSearch('');
    }
  }, [isOpen]);

  // Current selected district name in Bengali
  const selectedDistrictName = useMemo(() => {
    if (!value || value === 'সকল জেলা' || value === 'All') return 'সকল জেলা';
    const found = ALL_64_DISTRICTS.find(
      (d) => d.nameBn === value || d.nameEn.toLowerCase() === (value || '').toLowerCase()
    );
    if (found) return found.nameBn;
    return value || 'সকল জেলা';
  }, [value]);

  // Filtered districts using robust fuzzy/phonetic search
  const filteredDistricts = useMemo(() => {
    return ALL_64_DISTRICTS.filter((d) => isDistrictMatch(d, search));
  }, [search]);

  return (
    <div className={`space-y-1.5 relative select-none font-bengali ${className}`} ref={dropdownRef}>
      {label && (
        <label className="text-xs font-bold text-slate-700 block">
          {label}
        </label>
      )}

      {/* Simple Clean Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between rounded-2xl bg-slate-50/90 hover:bg-white border transition-all duration-200 px-3.5 py-3 shadow-2xs group cursor-pointer text-left ${
          isOpen
            ? isRose
              ? 'border-rose-500 bg-white ring-4 ring-rose-500/10'
              : 'border-sky-500 bg-white ring-4 ring-sky-500/10'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <MapPin
            className={`w-4 h-4 text-slate-400 transition-colors shrink-0 ${
              isRose ? 'group-hover:text-rose-600' : 'group-hover:text-sky-600'
            }`}
          />
          <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
            {selectedDistrictName}
          </span>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
            isOpen ? (isRose ? 'rotate-180 text-rose-600' : 'rotate-180 text-sky-600') : ''
          }`}
        />
      </button>

      {/* Simple Clean Dropdown Popover */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 z-[9999] bg-white rounded-2xl border border-slate-200/90 shadow-[0_14px_40px_-10px_rgba(15,23,42,0.16)] p-2 space-y-1.5 animate-in fade-in zoom-in-95 duration-150 ${
            openDirection === 'up' ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-1.5 origin-top'
          }`}
        >
          
          {/* Simple Search Input */}
          <div
            className={`relative flex items-center rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 focus-within:bg-white transition-all ${
              isRose ? 'focus-within:border-rose-500' : 'focus-within:border-sky-500'
            }`}
          >
            <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="জেলা খুঁজুন (যেমন: rongpur, dhaka, bogra)..."
              className="w-full bg-transparent text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* 64 District List in Bengali Alphabetical Order */}
          <div className="max-h-52 overflow-y-auto space-y-0.5 overscroll-contain pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
            {(!search || 'সকল জেলা সমগ্র বাংলাদেশ all'.includes(search.toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  onChange('সকল জেলা');
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                  selectedDistrictName === 'সকল জেলা'
                    ? isRose
                      ? 'bg-rose-50 text-rose-700 font-bold'
                      : 'bg-sky-50 text-sky-700 font-bold'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>সকল জেলা (সমগ্র বাংলাদেশ)</span>
                {selectedDistrictName === 'সকল জেলা' && (
                  <Check className={`w-3.5 h-3.5 shrink-0 ${isRose ? 'text-rose-600' : 'text-sky-600'}`} />
                )}
              </button>
            )}
            {filteredDistricts.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400 font-medium">
                কোনো জেলা পাওয়া যায়নি
              </div>
            ) : (
              filteredDistricts.map((item) => {
                const isSelected = selectedDistrictName === item.nameBn;
                return (
                  <button
                    key={item.nameBn}
                    type="button"
                    onClick={() => {
                      onChange(item.nameBn);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? isRose
                          ? 'bg-rose-50 text-rose-700 font-bold'
                          : 'bg-sky-50 text-sky-700 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span>{item.nameBn}</span>
                    {isSelected && (
                      <Check className={`w-3.5 h-3.5 shrink-0 ${isRose ? 'text-rose-600' : 'text-sky-600'}`} />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
