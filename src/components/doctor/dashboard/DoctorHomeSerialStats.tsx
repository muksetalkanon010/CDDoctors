'use client';

import React, { useEffect, useState } from 'react';

interface DoctorHomeSerialStatsProps {
  doctorId: string;
  onOpenSerials?: () => void;
}

export default function DoctorHomeSerialStats({ doctorId, onOpenSerials }: DoctorHomeSerialStatsProps) {
  const [stats, setStats] = useState({ total: 0, waiting: 0, completed: 0 });
  const [currentActive, setCurrentActive] = useState<any>(null);

  useEffect(() => {
    if (!doctorId) return;
    let active = true;

    const loadStats = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const res = await fetch(`/api/doctor/appointments/list?doctorId=${doctorId}&date=${today}`);
        const data = await res.json();
        if (active && res.ok && data.success) {
          setStats({
            total: data.stats?.total || 0,
            waiting: data.stats?.waiting || 0,
            completed: data.stats?.completed || 0,
          });
          setCurrentActive(data.currentActive || null);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    loadStats();
    const timer = setInterval(loadStats, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [doctorId]);

  return (
    <div className="lg:hidden px-3.5 sm:px-5 pt-2 pb-28">
      <div
        onClick={onOpenSerials}
        className="grid grid-cols-2 gap-2.5 cursor-pointer"
      >
        {/* Total Serials */}
        <div className="bg-white py-4 px-3 rounded-2xl border border-slate-200/80 shadow-2xs text-center space-y-1 active:scale-[0.98] transition-transform">
          <p className="text-2xl font-black text-nuvicaNavy-950 leading-none">{stats.total}</p>
          <span className="text-[11px] font-semibold text-slate-500 block">Total Serials</span>
        </div>

        {/* Current Serial */}
        <div className="bg-white py-4 px-3 rounded-2xl border border-sky-200/90 shadow-2xs text-center space-y-1 active:scale-[0.98] transition-transform">
          <p className="text-2xl font-black text-sky-700 leading-none">
            {currentActive ? `#${currentActive.serialNumber}` : '—'}
          </p>
          <span className="text-[11px] font-semibold text-sky-700 block">Current Serial</span>
        </div>

        {/* Waiting */}
        <div className="bg-white py-4 px-3 rounded-2xl border border-slate-200/80 shadow-2xs text-center space-y-1 active:scale-[0.98] transition-transform">
          <p className="text-2xl font-black text-nuvicaNavy-950 leading-none">{stats.waiting}</p>
          <span className="text-[11px] font-semibold text-slate-500 block">Waiting</span>
        </div>

        {/* Completed */}
        <div className="bg-white py-4 px-3 rounded-2xl border border-slate-200/80 shadow-2xs text-center space-y-1 active:scale-[0.98] transition-transform">
          <p className="text-2xl font-black text-nuvicaNavy-950 leading-none">{stats.completed}</p>
          <span className="text-[11px] font-semibold text-slate-500 block">Completed</span>
        </div>
      </div>
    </div>
  );
}
