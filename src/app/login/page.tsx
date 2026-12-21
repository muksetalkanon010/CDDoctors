'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Building2, 
  Lock, 
  User, 
  Phone, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  RotateCcw, 
  ShieldCheck, 
  Sparkles,
  KeyRound,
  Eye,
  EyeOff,
  ChevronLeft,
  MapPin,
  UserPlus
} from 'lucide-react';
import DistrictSelectDropdown from '@/components/DistrictSelectDropdown';

export default function LoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'LOGIN' | 'REGISTER' | 'FORGOT_PASSWORD'>('LOGIN');
  const formContentRef = useRef<HTMLDivElement | null>(null);
  const [formHeight, setFormHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    const el = formContentRef.current;
    if (!el) return;
    const updateHeight = () => setFormHeight(el.offsetHeight);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab]);

  // Login form state
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state (Direct, 0-cost, no OTP)
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDistrict, setRegDistrict] = useState('চুয়াডাঙ্গা');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot password state
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotOtpDigits, setForgotOtpDigits] = useState(['', '', '', '']);
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [forgotStep, setForgotStep] = useState<'PHONE' | 'RESET'>('PHONE');
  const [forgotCountdown, setForgotCountdown] = useState(60);
  const [forgotCanResend, setForgotCanResend] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const forgotOtpInputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  // Countdown timer for forgot password OTP
  useEffect(() => {
    let timer: any;
    if (forgotStep === 'RESET' && forgotCountdown > 0) {
      timer = setInterval(() => setForgotCountdown((c) => c - 1), 1000);
    } else if (forgotCountdown === 0) {
      setForgotCanResend(true);
    }
    return () => clearInterval(timer);
  }, [forgotStep, forgotCountdown]);

  const clearMessages = () => {
    setErrorMessage('');
    setSuccessMessage('');
  };

  // 1. Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);

    if (!loginPhone.trim() || !loginPassword.trim()) {
      setErrorMessage('মোবাইল নম্বর এবং পাসওয়ার্ড প্রদান করুন।');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone.trim(), password: loginPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'লগইন ব্যর্থ হয়েছে।');
        setLoading(false);
        return;
      }

      setSuccessMessage('লগইন সফল হয়েছে! প্রবেশ করা হচ্ছে...');
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const redirect = params.get('redirect');
          if (redirect) {
            router.push(redirect);
          } else if (data.user?.role === 'SUPER_ADMIN') {
            router.push('/admin');
          } else {
            router.push('/');
          }
          router.refresh();
        }
      }, 700);
    } catch (err) {
      setErrorMessage('সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি।');
      setLoading(false);
    }
  };

  // 2. Handle Direct Registration (Instant, 0-cost, No OTP Required)
  const handleDirectRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    const cleanPhone = regPhone.trim();
    if (!regName.trim() || !cleanPhone || !regPassword.trim()) {
      setErrorMessage('অনুগ্রহ করে নাম, মোবাইল নম্বর এবং পাসওয়ার্ড পূরণ করুন।');
      return;
    }

    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      setErrorMessage('অনুগ্রহ করে সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর প্রদান করুন (যেমন: 017XXXXXXXX)।');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage('পাসওয়ার্ড ন্যূনতম ৬ অক্ষরের হতে হবে।');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          phone: cleanPhone,
          password: regPassword,
          district: regDistrict,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'রেজিস্ট্রেশন সম্পন্ন করা সম্ভব হয়নি।');
        setLoading(false);
        return;
      }

      setSuccessMessage('রেজিস্ট্রেশন সফল হয়েছে! প্রবেশ করা হচ্ছে...');
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const redirect = params.get('redirect');
          if (redirect) {
            router.push(redirect);
          } else {
            router.push('/');
          }
          router.refresh();
        }
      }, 700);
    } catch (err: any) {
      setErrorMessage(err.message || 'নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন।');
      setLoading(false);
    }
  };

  // 3. Handle Send OTP for Forgot Password
  const handleSendForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);

    const cleanPhone = forgotPhone.trim();
    if (!cleanPhone || cleanPhone.length < 10) {
      setErrorMessage('অনুগ্রহ করে সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/forgot-password/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'ওটিপি পাঠাতে সমস্যা হয়েছে।');
        setLoading(false);
        return;
      }

      setForgotStep('RESET');
      setForgotCountdown(60);
      setForgotCanResend(false);
      setForgotOtpDigits(['', '', '', '']);
      setSuccessMessage(data.message || 'পাসওয়ার্ড রিসেটের জন্য ওটিপি কোড পাঠানো হয়েছে।');
      setLoading(false);

      setTimeout(() => forgotOtpInputRefs[0].current?.focus(), 100);
    } catch (err) {
      setErrorMessage('সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি।');
      setLoading(false);
    }
  };

  // 4. Handle Reset Password with OTP
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);

    const otpCode = forgotOtpDigits.join('');
    if (otpCode.length < 4) {
      setErrorMessage('৪ ডিজিটের সম্পূর্ণ ওটিপি কোড প্রদান করুন।');
      setLoading(false);
      return;
    }

    if (forgotNewPassword.length < 6) {
      setErrorMessage('নতুন পাসওয়ার্ড ন্যূনতম ৬ অক্ষরের হতে হবে।');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/forgot-password/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: forgotPhone.trim(),
          otpCode,
          newPassword: forgotNewPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।');
        setLoading(false);
        return;
      }

      setSuccessMessage(data.message || 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!');
      setTimeout(() => {
        setActiveTab('LOGIN');
        setLoginPhone(forgotPhone);
        setForgotStep('PHONE');
        clearMessages();
      }, 1500);
    } catch (err) {
      setErrorMessage('সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি।');
      setLoading(false);
    }
  };

  // Helper for OTP Digit Inputs
  const handleOtpBoxChange = (
    index: number,
    value: string,
    digitsArr: string[],
    setDigits: React.Dispatch<React.SetStateAction<string[]>>,
    refs: React.RefObject<HTMLInputElement>[]
  ) => {
    const cleanVal = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...digitsArr];
    newDigits[index] = cleanVal;
    setDigits(newDigits);

    if (cleanVal && index < 3) {
      refs[index + 1].current?.focus();
    }
  };

  return (
    <div className="min-h-[85vh] flex items-start justify-center pt-10 sm:pt-16 pb-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-sky-50/50 via-white to-slate-50">
      <div className="max-w-md w-full space-y-8">
        
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex items-center justify-center gap-3 group">
            <img
              src="/logo.png"
              alt="CD Doctors Logo"
              width="48"
              height="48"
              className="w-12 h-12 rounded-full object-cover shadow-md group-hover:scale-105 transition-transform duration-300 shrink-0 border border-white"
            />
            <div className="text-left">
              <div className="font-black text-2xl sm:text-[26px] text-nuvicaNavy-900 tracking-tight leading-none">
                CD <span className="text-nuvicaNavy-800">Doctors</span>
                <span className="inline-block w-2 h-2 rounded-full bg-sky-500 ml-1"></span>
              </div>
              <div className="text-[10px] font-extrabold text-sky-700 tracking-wider uppercase mt-1">
                Your Smartest Health Partner
              </div>
            </div>
          </Link>
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-nuvicaNavy-900 tracking-tight">
              {activeTab === 'LOGIN' ? 'Sign In to Your Account' : activeTab === 'REGISTER' ? 'Create Your Account' : 'Reset Password'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              বাংলাদেশের অন্যতম আধুনিক ও নির্ভরযোগ্য হেলথ-টেক প্ল্যাটফর্ম
            </p>
          </div>
        </div>

        {/* Main Card Container */}
        <div className="bg-white/95 backdrop-blur-xl p-7 sm:p-9 rounded-[32px] border border-slate-200/90 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08)] hover:shadow-[0_25px_70px_-15px_rgba(15,23,42,0.12)] transition-all duration-500 space-y-6">
          
          {/* Top Switcher Tabs (Login vs Register) with Smooth Sliding Pill */}
          {activeTab !== 'FORGOT_PASSWORD' && (
            <div className="relative p-1.5 bg-slate-100/90 backdrop-blur-md rounded-2xl border border-slate-200/70 shadow-inner grid grid-cols-2">
              <div
                aria-hidden="true"
                className={`absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-xl bg-white shadow-sm border border-slate-100 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  activeTab === 'REGISTER' ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  setActiveTab('LOGIN');
                  clearMessages();
                }}
                className={`relative z-10 py-2.5 rounded-xl font-black text-xs transition-colors duration-200 flex items-center justify-center cursor-pointer ${
                  activeTab === 'LOGIN' ? 'text-sky-700' : 'text-slate-500 hover:text-nuvicaNavy-900'
                }`}
              >
                <span>লগইন</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('REGISTER');
                  clearMessages();
                }}
                className={`relative z-10 py-2.5 rounded-xl font-black text-xs transition-colors duration-200 flex items-center justify-center cursor-pointer ${
                  activeTab === 'REGISTER' ? 'text-sky-700' : 'text-slate-500 hover:text-nuvicaNavy-900'
                }`}
              >
                <span>সাইন-আপ</span>
              </button>
            </div>
          )}

          {/* Error Message Box */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5 animate-fadeIn shadow-2xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Success Message Box */}
          {successMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-start gap-2.5 animate-fadeIn shadow-2xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Smooth 500ms Height-Morphing Form Area */}
          <div
            style={{ height: formHeight ? `${formHeight}px` : 'auto' }}
            className="overflow-hidden transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <div ref={formContentRef} className="pt-0.5 pb-2">
          {/* ========================================================
              TAB 1: LOGIN FORM
              ======================================================== */}
          {activeTab === 'LOGIN' && (
            <form key="login-form" onSubmit={handleLoginSubmit} className="space-y-4 animate-auth-crossfade">
              {/* Phone Input with +88 fixed badge */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">মোবাইল নম্বর</label>
                <div className="flex items-center rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10 focus-within:shadow-md shadow-2xs transition-all duration-300 overflow-hidden group">
                  <div className="flex items-center gap-1 px-3.5 py-3 bg-slate-100/70 border-r border-slate-200/90 select-none shrink-0 group-hover:bg-slate-100 transition-colors">
                    <span className="text-xs font-black text-slate-600 tracking-wide">+88</span>
                  </div>
                  <input
                    type="tel"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="01XXXXXXXXX"
                    required
                    className="w-full px-3.5 py-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700">পাসওয়ার্ড</label>
                </div>
                <div className="flex items-center rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10 focus-within:shadow-md shadow-2xs transition-all duration-300 overflow-hidden group">
                  <div className="pl-3.5 pr-2 py-3 text-slate-400 group-focus-within:text-sky-600 transition-colors shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="আপনার পাসওয়ার্ড দিন"
                    required
                    className="w-full pr-2 py-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="pr-3.5 pl-2 text-slate-400 hover:text-sky-600 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button with Refined Gradient & Sleek Arrow Badge */}
              <button
                type="submit"
                disabled={loading}
                className="group/btn relative w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-black text-xs sm:text-sm shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-300 ease-out flex items-center justify-center gap-2.5 overflow-hidden disabled:opacity-50 cursor-pointer"
              >
                <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-in-out pointer-events-none" />
                {loading ? (
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 animate-spin" /> লগইন হচ্ছে...
                  </span>
                ) : (
                  <>
                    <span className="relative z-10 tracking-wide">লগইন করুন</span>
                    <span className="relative z-10 w-6 h-6 rounded-full bg-white/15 flex items-center justify-center group-hover/btn:translate-x-1 transition-transform duration-300">
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* ========================================================
              TAB 2: REGISTER FORM (DIRECT 1-STEP, NO OTP REQUIRED)
              ======================================================== */}
          {activeTab === 'REGISTER' && (
            <form key="register-form" onSubmit={handleDirectRegister} className="space-y-4 animate-auth-crossfade">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">পুরো নাম</label>
                <div className="flex items-center rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10 focus-within:shadow-md shadow-2xs transition-all duration-300 overflow-hidden group">
                  <div className="pl-3.5 pr-2 py-3 text-slate-400 group-focus-within:text-sky-600 transition-colors shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="আপনার পুরো নাম লিখুন"
                    required
                    className="w-full pr-4 py-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Integrated Phone Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">মোবাইল নম্বর</label>
                <div className="flex items-center rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10 focus-within:shadow-md shadow-2xs transition-all duration-300 overflow-hidden group">
                  <div className="flex items-center gap-1 px-3.5 py-3 bg-slate-100/70 border-r border-slate-200/90 select-none shrink-0 group-hover:bg-slate-100 transition-colors">
                    <span className="text-xs font-black text-slate-600 tracking-wide">+88</span>
                  </div>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="01XXXXXXXXX"
                    required
                    className="w-full px-3.5 py-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Integrated Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">পাসওয়ার্ড</label>
                <div className="flex items-center rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10 focus-within:shadow-md shadow-2xs transition-all duration-300 overflow-hidden group">
                  <div className="pl-3.5 pr-2 py-3 text-slate-400 group-focus-within:text-sky-600 transition-colors shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="ন্যূনতম ৬ অক্ষরের পাসওয়ার্ড দিন"
                    required
                    minLength={6}
                    className="w-full pr-2 py-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="pr-3.5 pl-2 text-slate-400 hover:text-sky-600 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Location / District Selection (Custom Sleek Dropdown) */}
              <DistrictSelectDropdown
                value={regDistrict}
                onChange={setRegDistrict}
                label="আপনার জেলা"
                openDirection="up"
              />

              {/* Instant Register Button */}
              <button
                type="submit"
                disabled={loading}
                className="group/btn relative w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-black text-xs sm:text-sm shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-300 ease-out flex items-center justify-center gap-2.5 overflow-hidden disabled:opacity-50 cursor-pointer"
              >
                <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-in-out pointer-events-none" />
                {loading ? (
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 animate-spin" /> অ্যাকাউন্ট তৈরি হচ্ছে...
                  </span>
                ) : (
                  <>
                    <UserPlus className="relative z-10 w-4 h-4 group-hover/btn:scale-110 transition-transform duration-300" />
                    <span className="relative z-10 tracking-wide">অ্যাকাউন্ট তৈরি করুন</span>
                    <span className="relative z-10 w-6 h-6 rounded-full bg-white/15 flex items-center justify-center group-hover/btn:translate-x-1 transition-transform duration-300">
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* ========================================================
              TAB 3: FORGOT PASSWORD (STEP 1: PHONE)
              ======================================================== */}
          {activeTab === 'FORGOT_PASSWORD' && forgotStep === 'PHONE' && (
            <form onSubmit={handleSendForgotOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">নিবন্ধিত মোবাইল নম্বর</label>
                <div className="flex items-center rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10 focus-within:shadow-md shadow-2xs transition-all duration-300 overflow-hidden group">
                  <div className="flex items-center gap-1 px-3.5 py-3 bg-slate-100/70 border-r border-slate-200/90 select-none shrink-0 group-hover:bg-slate-100 transition-colors">
                    <span className="text-xs font-black text-slate-600 tracking-wide">+88</span>
                  </div>
                  <input
                    type="tel"
                    value={forgotPhone}
                    onChange={(e) => setForgotPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="01XXXXXXXXX"
                    required
                    className="w-full px-3.5 py-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('LOGIN');
                    clearMessages();
                  }}
                  className="text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>লগইন পেজে ফিরুন</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group/btn relative w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-black text-xs sm:text-sm shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-300 ease-out flex items-center justify-center gap-2.5 overflow-hidden disabled:opacity-50 cursor-pointer"
              >
                <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-in-out pointer-events-none" />
                {loading ? (
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 animate-spin" /> কোড পাঠানো হচ্ছে...
                  </span>
                ) : (
                  <>
                    <Phone className="relative z-10 w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                    <span className="relative z-10">রিসেট ওটিপি কোড পাঠান</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* ========================================================
              TAB 3: FORGOT PASSWORD (STEP 2: OTP & NEW PASSWORD)
              ======================================================== */}
          {activeTab === 'FORGOT_PASSWORD' && forgotStep === 'RESET' && (
            <form onSubmit={handleResetPassword} className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-xs text-slate-600 font-medium">
                  <span className="font-bold text-nuvicaNavy-900">+88{forgotPhone}</span> নম্বরে পাঠানো ৪ ডিজিটের ওটিপি লিখুন:
                </p>
              </div>

              {/* 4 OTP PIN Boxes */}
              <div className="flex justify-center gap-3">
                {forgotOtpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={forgotOtpInputRefs[index]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) =>
                      handleOtpBoxChange(
                        index,
                        e.target.value,
                        forgotOtpDigits,
                        setForgotOtpDigits,
                        forgotOtpInputRefs
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !forgotOtpDigits[index] && index > 0) {
                        forgotOtpInputRefs[index - 1].current?.focus();
                      }
                    }}
                    className="w-12 h-14 text-center text-xl font-black bg-slate-50 hover:bg-white focus:bg-white border-2 border-slate-200 hover:border-sky-300 focus:border-sky-600 rounded-2xl shadow-2xs hover:shadow-xs focus:shadow-lg focus:ring-4 focus:ring-sky-500/10 focus:outline-none transition-all duration-300 ease-out"
                  />
                ))}
              </div>

              {/* Integrated New Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">নতুন পাসওয়ার্ড</label>
                <div className="flex items-center rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10 focus-within:shadow-md shadow-2xs transition-all duration-300 overflow-hidden group">
                  <div className="pl-3.5 pr-2 py-3 text-slate-400 group-focus-within:text-sky-600 transition-colors shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showForgotNewPassword ? 'text' : 'password'}
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder="ন্যূনতম ৬ অক্ষরের নতুন পাসওয়ার্ড"
                    required
                    minLength={6}
                    className="w-full pr-2 py-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                    className="pr-3.5 pl-2 text-slate-400 hover:text-sky-600 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                  >
                    {showForgotNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Resend link */}
              <div className="flex justify-between items-center text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setForgotStep('PHONE')}
                  className="text-slate-500 hover:text-nuvicaNavy-900 hover:underline transition-colors cursor-pointer"
                >
                  ← নম্বর পরিবর্তন
                </button>
                {forgotCanResend ? (
                  <button
                    type="button"
                    onClick={(e) => handleSendForgotOtp(e)}
                    className="text-sky-600 hover:text-sky-700 font-bold hover:underline transition-colors cursor-pointer"
                  >
                    পুনরায় কোড পাঠান
                  </button>
                ) : (
                  <span className="text-slate-400">
                    পুনরায় পাঠান ({forgotCountdown}s)
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || forgotOtpDigits.join('').length < 4}
                className="group/btn relative w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-600 hover:from-emerald-700 hover:via-emerald-600 hover:to-emerald-700 text-white font-black text-xs sm:text-sm shadow-md hover:shadow-xl hover:shadow-emerald-500/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-300 ease-out flex items-center justify-center gap-2 overflow-hidden disabled:opacity-50 cursor-pointer"
              >
                <span className="absolute inset-0 -translate-x-full group-hover/btn:translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-in-out pointer-events-none" />
                {loading ? (
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 animate-spin" /> পাসওয়ার্ড পরিবর্তন হচ্ছে...
                  </span>
                ) : (
                  <>
                    <CheckCircle2 className="relative z-10 w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                    <span className="relative z-10">পাসওয়ার্ড পরিবর্তন করুন</span>
                  </>
                )}
              </button>
            </form>
          )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
