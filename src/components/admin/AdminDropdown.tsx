'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';

export interface AdminDropdownOption {
  value: string;
  label: string;
}

interface AdminDropdownProps {
  label?: string;
  value: string;
  options: AdminDropdownOption[];
  onChange: (val: string) => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  emptyText?: string;
}

export default function AdminDropdown({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select...',
  searchable,
  disabled = false,
  className = '',
  buttonClassName = '',
  emptyText = 'No match found',
}: AdminDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const isSearchable = searchable ?? options.length > 8;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selected = options.find((o) => o.value === value);
  const filtered =
    isSearchable && query.trim()
      ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
      : options;

  return (
    <div ref={ref} className={`relative ${className}`}>
      {label && (
        <label className="text-xs font-semibold text-slate-600 block mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((p) => !p);
          setQuery('');
        }}
        className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-all duration-200 ${
          disabled
            ? 'bg-slate-100 border-slate-200/80 text-slate-400 cursor-not-allowed'
            : open
            ? 'bg-white border-sky-500 ring-2 ring-sky-500/15 text-slate-900 cursor-pointer'
            : 'bg-white border-slate-200/80 hover:border-slate-300 text-slate-800 cursor-pointer'
        } ${buttonClassName}`}
      >
        <span className={selected ? 'truncate' : 'text-slate-400 font-medium truncate'}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            open ? 'rotate-180 text-sky-600' : 'text-slate-400'
          }`}
        />
      </button>

      <div
        className={`absolute left-0 right-0 top-full mt-1.5 z-[60] grid transition-all duration-[280ms] ease-[cubic-bezier(0.16,1,0.3,1)] origin-top ${
          open
            ? 'grid-rows-[1fr] opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'grid-rows-[0fr] opacity-0 -translate-y-2 scale-[0.98] pointer-events-none'
        }`}
      >
        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-xl">
          {isSearchable && (
            <div className="p-2 border-b border-slate-100">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-800 outline-none focus:border-sky-500 focus:bg-white transition-colors"
                />
              </div>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs text-slate-400">{emptyText}</div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-white" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
