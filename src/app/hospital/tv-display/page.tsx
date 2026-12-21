'use client';

import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  Building2, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2, 
  Clock, 
  Stethoscope, 
  Users, 
  CheckCircle2, 
  Activity,
  AlertCircle
} from 'lucide-react';

function toBanglaDigits(str: string | number | null | undefined): string {
  if (!str && str !== 0) return '';
  return str.toString().replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[parseInt(d, 10)]);
}

function formatSerialBangla(serial: number | string | null | undefined): string {
  if (!serial && serial !== 0) return '০১';
  const num = parseInt(serial.toString().replace(/[^0-9]/g, ''), 10);
  if (isNaN(num)) return toBanglaDigits(serial);
  const padded = num < 10 ? `0${num}` : `${num}`;
  return toBanglaDigits(padded);
}

interface QueueSlotItem {
  appt: any;
  role: 'active' | 'next' | 'after';
}

function AnimatedQueueSlots({
  activeAppt,
  waitingAppts,
  isCalling,
  isFocused = false,
}: {
  activeAppt: any;
  waitingAppts: any[];
  isCalling: boolean;
  isFocused?: boolean;
}) {
  const maxTotal = isFocused ? 8 : 3;
  const slots: QueueSlotItem[] = [];
  if (activeAppt) slots.push({ appt: activeAppt, role: 'active' });
  const remainingSlots = maxTotal - slots.length;
  waitingAppts.slice(0, remainingSlots).forEach((appt, idx) => {
    slots.push({
      appt,
      role: idx === 0 ? 'next' : 'after',
    });
  });

  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const isFirstRenderRef = useRef(true);

  const slotSignature = slots.map((s) => `${s.appt.id}:${s.role}`).join('|');

  useLayoutEffect(() => {
    const nextRects = new Map<string, DOMRect>();
    rowRefs.current.forEach((el, id) => {
      nextRects.set(id, el.getBoundingClientRect());
    });

    if (!isFirstRenderRef.current) {
      rowRefs.current.forEach((el, id) => {
        const newRect = nextRects.get(id);
        const prevRect = prevRectsRef.current.get(id);
        if (!newRect) return;

        if (prevRect) {
          const dy = prevRect.top - newRect.top;
          if (Math.abs(dy) > 1) {
            el.style.transition = 'none';
            el.style.transform = `translateY(${dy}px)`;
            el.getBoundingClientRect();
            requestAnimationFrame(() => {
              el.style.transition =
                'transform 950ms cubic-bezier(0.16, 1, 0.3, 1), background-color 750ms ease, border-color 750ms ease';
              el.style.transform = 'translateY(0)';
            });
          }
        } else {
          el.style.transition = 'none';
          el.style.opacity = '0';
          el.style.transform = 'translateY(18px) scale(0.98)';
          el.getBoundingClientRect();
          requestAnimationFrame(() => {
            el.style.transition =
              'transform 950ms cubic-bezier(0.16, 1, 0.3, 1), opacity 850ms ease-out, background-color 750ms ease, border-color 750ms ease';
            el.style.opacity = '1';
            el.style.transform = 'translateY(0) scale(1)';
          });
        }
      });
    }

    isFirstRenderRef.current = false;
    prevRectsRef.current = nextRects;
  }, [slotSignature]);

  if (slots.length === 0) {
    return (
      <div className={`p-3 sm:p-4 flex-1 grid ${isFocused ? 'grid-rows-8' : 'grid-rows-3'} gap-2.5 min-h-0 bg-white`}>
        <div className={`${isFocused ? 'row-span-8' : 'row-span-3'} flex items-center justify-center text-slate-400 font-semibold text-base sm:text-lg`}>
          চেম্বার অপেক্ষমাণ
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${
        isFocused ? 'p-4 sm:p-5 grid-rows-8 gap-2' : 'p-3 sm:p-4 grid-rows-3 gap-2.5'
      } flex-1 grid min-h-0 bg-white overflow-hidden`}
    >
      {slots.map(({ appt, role }) => {
        const isActive = role === 'active';
        const isNext = role === 'next';

        return (
          <div
            key={appt.id}
            ref={(el) => {
              if (el) rowRefs.current.set(appt.id, el);
              else rowRefs.current.delete(appt.id);
            }}
            className={`h-full flex items-center justify-between gap-3 ${
              isFocused ? 'px-4 sm:px-5 rounded-2xl' : 'px-3.5 sm:px-4 rounded-2xl'
            } border transition-colors duration-700 will-change-transform ${
              isActive
                ? isCalling
                  ? 'bg-[#F0F7FF] border-sky-100/50'
                  : 'bg-sky-50/60 border-sky-100/40'
                : isNext
                ? 'bg-slate-50/80 border-slate-200/70'
                : 'bg-slate-50/50 border-slate-100'
            }`}
          >
            <div className={`flex items-center ${isFocused ? 'gap-4' : 'gap-3.5'} min-w-0`}>
              <span
                className={`text-center shrink-0 transition-colors duration-300 ${
                  isFocused
                    ? isActive
                      ? isCalling
                        ? 'min-w-[60px] sm:min-w-[68px] text-2xl sm:text-3xl font-black px-3.5 py-1 rounded-xl bg-[#649DD3] text-white'
                        : 'min-w-[60px] sm:min-w-[68px] text-2xl sm:text-3xl font-black px-3.5 py-1 rounded-xl bg-white text-slate-900 border border-sky-200'
                      : isNext
                      ? 'min-w-[60px] sm:min-w-[68px] text-xl sm:text-2xl font-extrabold px-3.5 py-1 rounded-xl bg-white border border-sky-200 text-[#2B6CB0]'
                      : 'min-w-[60px] sm:min-w-[68px] text-xl sm:text-2xl font-bold px-3.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-600'
                    : isActive
                    ? isCalling
                      ? 'min-w-[54px] sm:min-w-[60px] text-2xl sm:text-3xl font-black px-3 py-1.5 rounded-xl bg-[#649DD3] text-white'
                      : 'min-w-[54px] sm:min-w-[60px] text-2xl sm:text-3xl font-black px-3 py-1.5 rounded-xl bg-white text-slate-900 border border-sky-200'
                    : isNext
                    ? 'min-w-[54px] sm:min-w-[60px] text-xl sm:text-2xl font-extrabold px-3 py-1 rounded-xl bg-white border border-sky-200 text-[#2B6CB0]'
                    : 'min-w-[54px] sm:min-w-[60px] text-xl sm:text-2xl font-bold px-3 py-1 rounded-xl bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {formatSerialBangla(appt.serialNumber)}
              </span>
              <span
                className={`truncate transition-colors duration-300 ${
                  isFocused
                    ? isActive
                      ? 'text-lg sm:text-xl xl:text-2xl font-extrabold text-slate-900'
                      : isNext
                      ? 'text-base sm:text-lg xl:text-xl font-bold text-slate-800'
                      : 'text-base sm:text-lg xl:text-xl font-semibold text-slate-700'
                    : isActive
                    ? 'text-base sm:text-lg xl:text-xl font-extrabold text-slate-900'
                    : isNext
                    ? 'text-base sm:text-lg font-bold text-slate-800'
                    : 'text-base sm:text-lg font-semibold text-slate-700'
                }`}
              >
                {appt.patientName || 'রোগী'}
              </span>
            </div>

            {isActive ? (
              <span className={`relative flex shrink-0 ${isFocused ? 'h-3.5 w-3.5' : 'h-3 w-3'}`}>
                {isCalling && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#649DD3] opacity-75" />
                )}
                <span className={`relative inline-flex rounded-full bg-[#649DD3] ${isFocused ? 'h-3.5 w-3.5' : 'h-3 w-3'}`} />
              </span>
            ) : isNext ? (
              <span className="w-[68px] text-left text-xs font-bold text-[#3B82C4] bg-sky-50 px-2.5 py-1 rounded-lg shrink-0">
                পরবর্তী
              </span>
            ) : (
              <span className="w-[68px] text-left text-xs font-semibold text-slate-400 px-2.5 py-1 shrink-0">
                এরপর
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Web Audio Calling Chime
function playHospitalChime() {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    gain1.gain.setValueAtTime(0.4, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.6);

    setTimeout(() => {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(523.25, ctx.currentTime);
      gain2.gain.setValueAtTime(0.45, ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(ctx.currentTime);
      osc2.stop(ctx.currentTime + 0.9);
    }, 180);
  } catch (e) {
    // Audio not supported
  }
}

function HospitalTvDisplayContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hospitalId = searchParams.get('hospitalId') || '';
  const hospitalSlug = searchParams.get('hospitalSlug') || searchParams.get('slug') || '';
  const urlDeviceToken = searchParams.get('deviceToken') || '';
  const urlDoctorId = searchParams.get('doctorId') || '';

  const [hospital, setHospital] = useState<any>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [focusedDoctorId, setFocusedDoctorId] = useState<string | null>(urlDoctorId || null);
  const [lockedByPairing, setLockedByPairing] = useState<boolean>(false);
  const [customTickerText, setCustomTickerText] = useState<string>('');
  const [brandTickers, setBrandTickers] = useState<string[]>([]);
  const [tickerDurationSec, setTickerDurationSec] = useState<number>(34);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const prevCallingIdsRef = useRef<Set<string>>(new Set());
  const tickerSegmentRef = useRef<HTMLDivElement>(null);

  const hospitalDescription = (hospital?.description || '')
    .replace(/\s+/g, ' ')
    .trim();
  const hospitalTickerPart =
    customTickerText.trim() ||
    hospital?.noticeText?.trim() ||
    hospitalDescription ||
    `${hospital?.name || 'হাসপাতাল'} আপনাকে স্বাগতম`;
  const combinedTickerText = [hospitalTickerPart, ...brandTickers.filter(Boolean)].join('   •   ');

  // Keep constant pixel-per-second reading speed regardless of text length
  useEffect(() => {
    const TICKER_SPEED_PX_PER_SEC = 65;
    const measure = () => {
      const width = tickerSegmentRef.current?.scrollWidth || 0;
      if (width > 0) {
        const duration = Math.max(18, Math.round((width / TICKER_SPEED_PX_PER_SEC) * 10) / 10);
        setTickerDurationSec(duration);
      } else {
        // Fallback estimate based on character length
        const approxDuration = Math.max(20, Math.round(combinedTickerText.length * 0.14));
        setTickerDurationSec(approxDuration);
      }
    };

    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [combinedTickerText]);

  // Clock in Bangla
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes();
      const seconds = now.getSeconds();
      const isPm = hours >= 12;
      hours = hours % 12;
      if (hours === 0) hours = 12;

      const timeStr = `${toBanglaDigits(hours.toString().padStart(2, '0'))}:${toBanglaDigits(minutes.toString().padStart(2, '0'))}:${toBanglaDigits(seconds.toString().padStart(2, '0'))} ${isPm ? 'PM' : 'AM'}`;
      setCurrentTime(timeStr);

      const daysBn = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
      const monthsBn = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
      const dateStr = `${daysBn[now.getDay()]}, ${toBanglaDigits(now.getDate())} ${monthsBn[now.getMonth()]}, ${toBanglaDigits(now.getFullYear())}`;
      setCurrentDate(dateStr);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Live Queue Data (Strictly bound to paired deviceToken, hospitalId, or hospitalSlug)
  const fetchTvQueue = useCallback(async () => {
    try {
      let activeDeviceToken = urlDeviceToken;
      if (!activeDeviceToken && !hospitalId && !hospitalSlug && typeof window !== 'undefined') {
        try {
          activeDeviceToken = localStorage.getItem('cd_tv_device_token') || '';
        } catch {}
      }

      // Zero-mismatch guard: never fall back to a random hospital
      if (!activeDeviceToken && !hospitalId && !hospitalSlug) {
        router.replace('/tv');
        return;
      }

      let url = '/api/hospital/reception/queue?strict=1';
      if (activeDeviceToken) {
        url += `&deviceToken=${encodeURIComponent(activeDeviceToken)}`;
      } else if (hospitalId) {
        url += `&hospitalId=${encodeURIComponent(hospitalId)}`;
      } else if (hospitalSlug) {
        url += `&hospitalSlug=${encodeURIComponent(hospitalSlug)}`;
      }

      const res = await fetch(url);
      const data = await res.json();

      if (res.status === 403 && data.code === 'UNPAIRED') {
        try {
          localStorage.removeItem('cd_tv_device_token');
        } catch {}
        router.replace('/tv');
        return;
      }

      if (data.success) {
        let nextDoctors: any[] = data.doctors || [];
        if (data.tvScreen) {
          const remoteSingleDoctorId = data.tvScreen.doctorId || null;
          if (remoteSingleDoctorId) {
            setLockedByPairing(true);
            setFocusedDoctorId(remoteSingleDoctorId);
          } else {
            setLockedByPairing((prevLocked) => {
              if (prevLocked) {
                setFocusedDoctorId(null);
              }
              return false;
            });
          }
          setCustomTickerText(data.tvScreen.tickerText || '');

          if (!remoteSingleDoctorId && Array.isArray(data.tvScreen.visibleDoctorIds) && data.tvScreen.visibleDoctorIds.length > 0) {
            const docMap = new Map(nextDoctors.map((d: any) => [d.id, d]));
            const filtered = data.tvScreen.visibleDoctorIds
              .map((id: string) => docMap.get(id))
              .filter(Boolean);
            if (filtered.length > 0) {
              nextDoctors = filtered;
            }
          }
        }
        setHospital(data.hospital);
        setDoctors(nextDoctors);
        setBrandTickers(Array.isArray(data.brandTickers) ? data.brandTickers : []);

        const currentCallingIds = new Set<string>();
        (data.doctors || []).forEach((d: any) => {
          (d.appointments || []).forEach((a: any) => {
            if (a.queueStatus === 'CALLING') {
              currentCallingIds.add(a.id);
            }
          });
        });

        let hasNewCall = false;
        currentCallingIds.forEach((id) => {
          if (!prevCallingIdsRef.current.has(id)) {
            hasNewCall = true;
          }
        });

        if (hasNewCall && soundEnabled) {
          playHospitalChime();
        }

        prevCallingIdsRef.current = currentCallingIds;
      }
    } catch (e) {
      console.error('TV queue fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [hospitalId, hospitalSlug, urlDeviceToken, soundEnabled, router]);

  useEffect(() => {
    fetchTvQueue();
    // Poll every 5 seconds for live hospital TV sync
    const interval = setInterval(fetchTvQueue, 5000);
    return () => clearInterval(interval);
  }, [fetchTvQueue]);

  // Keyboard shortcuts: Escape exits single-doctor mode; Enter/OK or F toggles fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusedDoctorId && !lockedByPairing) {
        setFocusedDoctorId(null);
      } else if (e.key === 'Enter' || e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [focusedDoctorId, lockedByPairing]);

  // Fullscreen Toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Tap/click on any empty area enters fullscreen without exiting it accidentally
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, [data-tv-card="true"]')) return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const isSingleModeActive = Boolean(
    focusedDoctorId && doctors.some((d) => d.id === focusedDoctorId)
  );

  return (
    <div
      onClick={handleCanvasClick}
      className={`min-h-screen ${isSingleModeActive ? 'bg-white' : 'bg-[#F4F8FC]'} text-slate-800 antialiased flex flex-col justify-between select-none overflow-hidden`}
    >
      {/* Top TV Branding & Clock Bar (Sky-Blue #649DD3) */}
      <header className="bg-[#649DD3] px-6 py-3 flex items-center justify-between gap-4 shadow-xs shrink-0">
        {/* Left: Hospital Logo (Circle) & Name */}
        <div className="flex items-center gap-3 min-w-0">
          {hospital?.logoUrl || hospital?.id ? (
            <img
              src={hospital.logoUrl || `/api/media/image?type=hospital-logo&id=${encodeURIComponent(hospital.id)}`}
              alt={hospital.name || 'Hospital Logo'}
              className="w-11 h-11 rounded-full object-cover border-2 border-white/70 bg-white shadow-xs shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-white/20 border border-white/40 flex items-center justify-center font-black text-white shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
          )}
          <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight truncate">
            {hospital?.name || 'হাসপাতাল সেন্ট্রাল চেম্বার'}
          </h1>
        </div>

        {/* Right: CD Doctors Logo & Brand Name */}
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="/logo.png"
            alt="CD Doctors"
            className="w-9 h-9 rounded-full object-cover bg-white border border-white/60 shrink-0"
          />
          <span className="text-base sm:text-lg font-extrabold text-white tracking-tight">
            CD Doctors
          </span>
        </div>
      </header>

      {/* Main TV Screen */}
      <main className={`flex-1 ${isSingleModeActive ? 'p-0' : 'p-3.5 sm:p-5'} overflow-y-auto flex flex-col min-h-0`}>
        {loading ? (
          <div className="h-full flex items-center justify-center text-slate-400 font-semibold text-lg animate-pulse">
            লাইভ ডিসপ্লে সিঙ্ক হচ্ছে...
          </div>
        ) : doctors.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 font-semibold text-base">
            বর্তমানে কোনো অ্যাক্টিভ চেম্বার পাওয়া যায়নি।
          </div>
        ) : (
          (() => {
            const visibleDoctors = focusedDoctorId
              ? doctors.filter((d) => d.id === focusedDoctorId)
              : doctors;
            const isSingleMode = Boolean(focusedDoctorId && visibleDoctors.length === 1);

            return (
              <div
                className={`flex-1 min-h-0 ${
                  isSingleMode
                    ? 'flex flex-col animate-in fade-in zoom-in-95 duration-300'
                    : `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${
                        visibleDoctors.length <= 6 ? 'lg:grid-rows-2' : 'auto-rows-fr'
                      }`
                }`}
              >
                {visibleDoctors.map((doc) => {
                  const activeAppt = doc.activeAppointment;
                  const isCalling = activeAppt?.queueStatus === 'CALLING';

                  const waitingAppts = (doc.appointments || []).filter(
                    (a: any) => a.queueStatus === 'WAITING'
                  );
                  const maxSlots = isSingleMode ? 8 : 3;
                  const shownWaitingCount = activeAppt
                    ? Math.min(waitingAppts.length, maxSlots - 1)
                    : Math.min(waitingAppts.length, maxSlots);
                  const remainingCount = Math.max(0, waitingAppts.length - shownWaitingCount);

                  if (isSingleMode) {
                    return (
                      <div
                        key={doc.id}
                        className="bg-white flex-1 h-full grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-0"
                      >
                        {/* Left Side: 8 Patients' Serials */}
                        <div className="lg:col-span-8 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-slate-100">
                          <AnimatedQueueSlots
                            activeAppt={activeAppt}
                            waitingAppts={waitingAppts}
                            isCalling={isCalling}
                            isFocused={true}
                          />

                          {/* Bottom Summary Bar */}
                          <div className="px-5 sm:px-6 py-2.5 bg-white border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-500 shrink-0">
                            <span className="text-slate-500">
                              {remainingCount > 0 ? `আরও ${toBanglaDigits(remainingCount)}` : 'আরও নেই'}
                            </span>
                            <span className="text-slate-500 shrink-0">
                              অপেক্ষমাণ {toBanglaDigits(doc.stats?.waiting || 0)}
                            </span>
                          </div>
                        </div>

                        {/* Right Side: Doctor Photo, Name, Specialization & Degrees */}
                        <div className="lg:col-span-4 bg-[#F8FBFF] p-6 sm:p-8 flex flex-col items-center justify-between text-center relative min-h-0">
                          <div className="w-full flex items-center justify-end gap-2 shrink-0">
                            {!lockedByPairing && (
                              <button
                                type="button"
                                onClick={() => setFocusedDoctorId(null)}
                                className="text-xs font-semibold text-slate-500 hover:text-slate-800 bg-white border border-slate-200/80 px-3.5 py-1.5 rounded-xl transition-colors cursor-pointer"
                              >
                                সব ডাক্তার
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={toggleFullscreen}
                              className="p-2 rounded-xl bg-white border border-slate-200/80 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                              title="ফুলস্ক্রিন (F11)"
                            >
                              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                            </button>
                          </div>

                          <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md py-2">
                            <div className="aspect-square w-72 sm:w-80 xl:w-[340px] 2xl:w-[400px] rounded-[40px] sm:rounded-[48px] overflow-hidden bg-white shrink-0">
                              {doc.photoUrl ? (
                                <img
                                  src={doc.photoUrl}
                                  alt={doc.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-sky-50 text-sky-600">
                                  <Stethoscope className="w-20 h-20" />
                                </div>
                              )}
                            </div>

                            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug mt-5">
                              {doc.name}
                            </h2>

                            <span className="inline-block text-sm sm:text-base font-bold text-[#2B6CB0] bg-sky-100/70 px-4 py-1 rounded-full mt-2.5">
                              {doc.specialization}
                            </span>

                            {doc.degrees && (
                              <p className="text-xs sm:text-sm xl:text-[15px] text-slate-600 font-medium mt-3 leading-relaxed line-clamp-3 max-w-sm">
                                {doc.degrees}
                              </p>
                            )}
                          </div>

                          <div className="h-4 shrink-0" />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={doc.id}
                      data-tv-card="true"
                      onClick={() => setFocusedDoctorId(doc.id)}
                      title="ফুল স্ক্রিনে দেখতে ক্লিক করুন"
                      className={`rounded-3xl bg-white transition-all duration-300 flex flex-col justify-between overflow-hidden min-h-0 cursor-pointer ${
                        isCalling
                          ? 'border border-sky-200/85'
                          : 'border border-slate-200/80'
                      }`}
                    >
                      
                      {/* Doctor Info Header */}
                      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-[#F8FBFF] shrink-0">
                        <div className="min-w-0">
                          <h2 className="text-lg sm:text-xl xl:text-2xl font-extrabold text-slate-900 leading-snug truncate">
                            {doc.name}
                          </h2>
                          <p className="text-xs sm:text-sm font-semibold text-[#3B82C4] truncate mt-0.5">
                            {doc.specialization}
                          </p>
                        </div>
                      </div>

                      {/* 3-Patient Queue Display (Symmetrical 3-Row Smooth FLIP Animated Grid) */}
                      <AnimatedQueueSlots
                        activeAppt={activeAppt}
                        waitingAppts={waitingAppts}
                        isCalling={isCalling}
                        isFocused={false}
                      />

                      {/* Upcoming Queue Bottom Bar */}
                      <div className="px-4 sm:px-5 py-2 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500 shrink-0">
                        <span className="text-slate-500">
                          {remainingCount > 0 ? `আরও ${toBanglaDigits(remainingCount)}` : 'আরও নেই'}
                        </span>

                        <span className="text-slate-500 shrink-0">
                          অপেক্ষমাণ {toBanglaDigits(doc.stats?.waiting || 0)}
                        </span>
                      </div>

                    </div>
                  );
                })}
              </div>
            );
          })()
        )}
      </main>

      {/* Bottom Sky-Blue Ad / Notice Ticker Bar + Clock on Right */}
      <footer className="bg-[#649DD3] text-white py-2 px-5 sm:px-6 flex items-center justify-between gap-4 shrink-0 border-t border-white/15">
        <style jsx>{`
          @keyframes tvTickerLoop {
            0% {
              transform: translateX(0%);
            }
            100% {
              transform: translateX(-50%);
            }
          }
          .tv-ticker-track {
            display: flex;
            width: max-content;
            animation-name: tvTickerLoop;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
          }
        `}</style>

        {/* Left: Continuous Scrolling Ticker (Constant Reading Speed) */}
        <div className="flex-1 min-w-0 overflow-hidden">
          <div
            className="tv-ticker-track items-center"
            style={{ animationDuration: `${tickerDurationSec}s` }}
          >
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                ref={dupIdx === 0 ? tickerSegmentRef : undefined}
                className="flex items-center whitespace-nowrap text-sm sm:text-base font-bold tracking-wide px-6"
              >
                <span>{combinedTickerText}</span>
                <span className="mx-8 text-white/60">•</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Time & Date */}
        <div className="text-right shrink-0 pl-4 border-l border-white/20">
          <div className="text-base sm:text-lg font-black text-white font-mono tracking-wider leading-tight">
            {currentTime}
          </div>
          <div className="text-[11px] text-white/85 font-semibold">
            {currentDate}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function HospitalTvDisplayPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 font-bold">টিভি ডিসপ্লে লোড হচ্ছে...</div>}>
      <HospitalTvDisplayContent />
    </Suspense>
  );
}
