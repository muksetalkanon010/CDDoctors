'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  Phone,
  Check,
  Loader2,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import DistrictSelectDropdown from '@/components/DistrictSelectDropdown';

export default function EditProfilePage() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('চুয়াডাঙ্গা');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!data.user) {
          router.replace('/login?callbackUrl=/profile');
          return;
        }
        const rawEmail = data.user.email || '';
        const isSyntheticEmail = /^\+?\d+@(cddoctors\.com|siri-doctor\.com|healthbd\.local)$/i.test(
          rawEmail.trim()
        );
        setUser(data.user);
        setName(data.user.name || '');
        setEmail(isSyntheticEmail ? '' : rawEmail);
        setPhone(data.user.phone || '');
        setDistrict(data.user.district || 'চুয়াডাঙ্গা');
      })
      .catch(() => {
        router.replace('/login?callbackUrl=/profile');
      })
      .finally(() => setAuthLoading(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setSaving(true);

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, district }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      setUser((prev: any) => (prev ? { ...prev, name, email, phone, district } : prev));
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err?.message || 'Something went wrong while updating profile.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 font-bengali">
        <Loader2 className="w-7 h-7 animate-spin text-sky-600 mb-2" />
        <p className="text-xs font-semibold text-slate-500">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-24 pt-4 sm:pt-8 px-4 font-bengali">
      <div className="max-w-lg mx-auto space-y-4">
        {/* Desktop Back Bar */}
        <div className="hidden md:flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Main Profile Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black text-nuvicaNavy-950 leading-tight">
                Edit Your Profile
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Update account details &amp; contact information
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200/80 text-xs font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-emerald-700 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Profile updated successfully!</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-sky-600" />
                <span>Full Name</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-3 rounded-2xl bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-sky-500 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none transition"
              />
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-sky-600" />
                <span>Email Address</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com (Optional)"
                className="w-full px-3.5 py-3 rounded-2xl bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-sky-500 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none transition"
              />
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-sky-600" />
                <span>Phone Number</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+8801700000000"
                className="w-full px-3.5 py-3 rounded-2xl bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-sky-500 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none transition"
              />
            </div>

            {/* District */}
            <DistrictSelectDropdown
              value={district}
              onChange={(val) => setDistrict(val)}
              label="আপনার জেলা"
              openDirection="up"
            />

            {/* Save Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
