'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Cast, RefreshCw, CheckCircle2 } from 'lucide-react';

const TOKEN_STORAGE_KEY = 'cd_tv_device_token';
const CODE_REFRESH_SECONDS = 30;

function formatCode(code: string): string {
  const digits = code.replace(/[^0-9]/g, '');
  if (digits.length === 6) {
    return `${digits.slice(0, 3)} - ${digits.slice(3)}`;
  }
  return code;
}

export default function TvPairingPage() {
  const router = useRouter();
  const [pairingCode, setPairingCode] = useState<string>('');
  const [deviceToken, setDeviceToken] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string>('Waiting for hospital connection...');
  const [pairedSuccess, setPairedSuccess] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(CODE_REFRESH_SECONDS);
  const [isRotating, setIsRotating] = useState<boolean>(false);
  const [codeAnimKey, setCodeAnimKey] = useState<number>(0);
  const [error, setError] = useState<string>('');
  const initCalledRef = useRef(false);
  const refreshingRef = useRef(false);

  const createNewPairingCode = useCallback(async () => {
    setLoading(true);
    setError('');
    setPairedSuccess(false);
    try {
      const res = await fetch('/api/tv/pair/init', { method: 'POST' });
      const data = await res.json();
      if (data.success && data.pairingCode && data.deviceToken) {
        setPairingCode(data.pairingCode);
        setDeviceToken(data.deviceToken);
        setCountdown(CODE_REFRESH_SECONDS);
        setStatusMessage('Waiting for hospital connection...');
        try {
          localStorage.setItem(TOKEN_STORAGE_KEY, data.deviceToken);
        } catch {}
      } else {
        setError(data.error || 'Could not generate pairing code.');
      }
    } catch {
      setError('Network error. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  // On mount: check existing token or generate a new 6-digit code
  useEffect(() => {
    if (initCalledRef.current) return;
    initCalledRef.current = true;

    let savedToken = '';
    try {
      savedToken = localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {}

    if (!savedToken) {
      createNewPairingCode();
      return;
    }

    fetch(`/api/tv/pair/status?deviceToken=${encodeURIComponent(savedToken)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.status === 'PAIRED') {
          setPairedSuccess(true);
          setStatusMessage('Connected! Opening TV display...');
          router.replace(`/hospital/tv-display?deviceToken=${encodeURIComponent(savedToken)}`);
        } else if (data.success && data.status === 'PENDING' && data.pairingCode) {
          setDeviceToken(savedToken);
          setPairingCode(data.pairingCode);
          setLoading(false);
        } else {
          try {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {}
          createNewPairingCode();
        }
      })
      .catch(() => {
        setDeviceToken(savedToken);
        createNewPairingCode();
      });
  }, [createNewPairingCode, router]);

  // Rotate 6-digit pairing code every 30 seconds (strictly unique per TV)
  const rotatePairingCode = useCallback(async () => {
    if (!deviceToken || pairedSuccess || refreshingRef.current) return;
    refreshingRef.current = true;
    setIsRotating(true);
    try {
      const [res] = await Promise.all([
        fetch('/api/tv/pair/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceToken }),
        }),
        new Promise((r) => setTimeout(r, 380)),
      ]);
      const data = await res.json();
      if (data.success && data.status === 'PAIRED') {
        setPairedSuccess(true);
        setStatusMessage('Connected! Opening TV display...');
        router.replace(`/hospital/tv-display?deviceToken=${encodeURIComponent(deviceToken)}`);
      } else if (data.success && data.status === 'REVOKED') {
        try {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        } catch {}
        createNewPairingCode();
      } else if (data.success && data.pairingCode) {
        setPairingCode(data.pairingCode);
        setCodeAnimKey((k) => k + 1);
        setCountdown(CODE_REFRESH_SECONDS);
      }
    } catch {
      setCountdown(CODE_REFRESH_SECONDS);
    } finally {
      setIsRotating(false);
      refreshingRef.current = false;
    }
  }, [deviceToken, pairedSuccess, router, createNewPairingCode]);

  useEffect(() => {
    if (!deviceToken || !pairingCode || loading || pairedSuccess) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          rotatePairingCode();
          return CODE_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [deviceToken, pairingCode, loading, pairedSuccess, rotatePairingCode]);

  // Poll every 3 seconds while waiting for pairing
  useEffect(() => {
    if (!deviceToken || pairedSuccess) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/tv/pair/status?deviceToken=${encodeURIComponent(deviceToken)}`);
        const data = await res.json();
        if (data.success && data.status === 'PAIRED') {
          setPairedSuccess(true);
          setStatusMessage('Connected! Opening TV display...');
          clearInterval(interval);
          setTimeout(() => {
            router.replace(`/hospital/tv-display?deviceToken=${encodeURIComponent(deviceToken)}`);
          }, 500);
        } else if (data.success && data.status === 'REVOKED') {
          try {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {}
          createNewPairingCode();
        }
      } catch {}
    }, 3000);

    return () => clearInterval(interval);
  }, [deviceToken, pairedSuccess, router, createNewPairingCode]);

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-slate-800 antialiased flex flex-col justify-between select-none">
      {/* Top Bar */}
      <header className="bg-[#649DD3] px-6 sm:px-8 py-3.5 flex items-center justify-between shrink-0">
        <span className="text-sm sm:text-base font-bold text-white/95">
          Smart TV Display
        </span>
        <div className="flex items-center gap-2.5">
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

      {/* Main Pairing View (Blended seamlessly with background) */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl text-center space-y-7">
          <div className="flex items-center justify-center mx-auto">
            {pairedSuccess ? (
              <CheckCircle2 className="w-12 h-12 text-emerald-500 stroke-[1.75]" />
            ) : (
              <Cast className="w-12 h-12 text-[#649DD3] stroke-[1.75]" />
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {pairedSuccess ? 'TV Connected!' : 'Connect This TV'}
            </h1>
            <p className="text-sm sm:text-base text-slate-500 font-medium max-w-md mx-auto">
              Open <span className="font-bold text-slate-700">Hospital Dashboard → TV Screens</span> on your phone or PC and enter this code.
            </p>
          </div>

          {/* 6 Separate Rounded Squarish Digit Boxes */}
          <div className="flex items-center justify-center py-2">
            {loading ? (
              <div className="h-20 flex items-center justify-center text-[#3B82C4] font-bold text-lg animate-pulse">
                Generating code...
              </div>
            ) : error ? (
              <div className="space-y-3 bg-white/80 rounded-2xl border border-rose-100 px-6 py-4">
                <p className="text-sm font-semibold text-rose-600">{error}</p>
                <button
                  type="button"
                  onClick={createNewPairingCode}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#649DD3] text-white text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Try Again</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2.5 sm:gap-3.5">
                <style jsx>{`
                  @keyframes tvDigitRollIn {
                    0% {
                      opacity: 0;
                      transform: translateY(20px) scale(0.9);
                      filter: blur(5px);
                    }
                    65% {
                      opacity: 1;
                      filter: blur(0px);
                    }
                    100% {
                      opacity: 1;
                      transform: translateY(0) scale(1);
                      filter: blur(0px);
                    }
                  }
                  @keyframes tvBoxSettle {
                    0% {
                      border-color: rgba(100, 157, 211, 0.65);
                      background-color: #f0f7ff;
                    }
                    100% {
                      border-color: rgba(186, 230, 253, 0.7);
                      background-color: #ffffff;
                    }
                  }
                  .tv-digit-roll {
                    animation: tvDigitRollIn 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
                  }
                  .tv-box-settle {
                    animation: tvBoxSettle 680ms ease-out both;
                  }
                `}</style>
                {pairingCode
                  .replace(/[^0-9]/g, '')
                  .slice(0, 6)
                  .split('')
                  .map((digit, idx) => (
                    <React.Fragment key={idx}>
                      {idx === 3 && (
                        <span className="text-2xl sm:text-3xl font-bold text-slate-300 px-0.5 sm:px-1 select-none">
                          –
                        </span>
                      )}
                      <div
                        key={`box-${codeAnimKey}-${idx}`}
                        style={{ animationDelay: `${idx * 65}ms` }}
                        className={`w-12 h-14 sm:w-16 sm:h-20 rounded-2xl bg-white border border-sky-200/70 flex items-center justify-center text-3xl sm:text-5xl font-black text-[#1E3A5F] font-mono overflow-hidden transition-all duration-300 ease-out ${
                          isRotating
                            ? 'opacity-45 scale-[0.94] bg-sky-50/60 border-sky-300/60'
                            : codeAnimKey > 0
                            ? 'tv-box-settle opacity-100 scale-100'
                            : 'opacity-100 scale-100'
                        }`}
                      >
                        <span
                          key={`${codeAnimKey}-${idx}-${digit}`}
                          className={`inline-block transition-all duration-300 ${
                            isRotating ? 'blur-[2px] -translate-y-2 opacity-40' : 'tv-digit-roll'
                          }`}
                          style={{ animationDelay: `${idx * 65}ms` }}
                        >
                          {digit}
                        </span>
                      </div>
                    </React.Fragment>
                  ))}
              </div>
            )}
          </div>

          {/* Status & 30s Auto-Refresh Countdown */}
          {!error && !loading && (
            <div className="space-y-2.5 flex flex-col items-center">
              <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-slate-500">
                {!pairedSuccess && (
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#649DD3] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#649DD3]" />
                  </span>
                )}
                <span>
                  {pairedSuccess
                    ? statusMessage
                    : `${statusMessage} • New code in ${countdown}s`}
                </span>
              </div>

              {!pairedSuccess && (
                <div className="w-56 h-1 bg-sky-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#649DD3] transition-all duration-1000 ease-linear rounded-full"
                    style={{ width: `${(countdown / CODE_REFRESH_SECONDS) * 100}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Manual Refresh Code Option */}
          {!loading && !pairedSuccess && (
            <div className="pt-1">
              <button
                type="button"
                onClick={rotatePairingCode}
                disabled={isRotating}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-[#3B82C4] transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 transition-transform duration-300 ${isRotating ? 'animate-spin text-[#3B82C4]' : ''}`} />
                <span>{isRotating ? 'Generating...' : 'Generate new code'}</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Bar */}
      <footer className="bg-[#649DD3] px-6 sm:px-8 py-2.5 text-center text-xs sm:text-sm font-semibold text-white/95 shrink-0">
        The Smartest Serial Management System
      </footer>
    </div>
  );
}
