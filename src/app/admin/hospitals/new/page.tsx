'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ALL_BD_DISTRICTS } from '@/components/CustomLocationSelector';
import { compressImageFile } from '@/lib/imageCompress';
import AdminDropdown from '@/components/admin/AdminDropdown';
import { 
  ArrowLeft, 
  Building2, 
  Camera, 
  Upload, 
  Trash2, 
  Image as ImageIcon, 
  PhoneCall, 
  Phone,
  Mail,
  Globe,
  FileText, 
  CheckCircle2, 
  Star, 
  Check,
  Loader2,
  AlertCircle,
  MapPin,
  Sparkles,
  ExternalLink
} from 'lucide-react';

export default function CreateHospitalPage() {
  const router = useRouter();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [activeSection, setActiveSection] = useState('branding');

  const [formData, setFormData] = useState({
    name: '',
    hospitalType: 'Private Hospital',
    districtName: 'চুয়াডাঙ্গা',
    address: '',
    phone: '',
    emergencyPhone: '',
    email: '',
    website: '',
    googleMapUrl: '',
    licenseNumber: '',
    description: '',
    status: 'ACTIVE',
    isFeatured: false,
    facilitiesText: '',
    logoUrl: '',
    coverUrl: '',
  });

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        const role = data?.user?.role;
        if (!data?.user || (role !== 'SUPER_ADMIN' && role !== 'OWNER_ADMIN')) {
          router.replace('/admin/login');
        }
      })
      .catch(() => null);
  }, [router]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData({ ...formData, [name]: checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'logoUrl' | 'coverUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed =
        field === 'logoUrl'
          ? await compressImageFile(file, { maxDim: 512, initialQuality: 0.82, maxBase64Bytes: 180_000 })
          : await compressImageFile(file, { maxDim: 1280, initialQuality: 0.8, maxBase64Bytes: 450_000 });
      setFormData((prev) => ({ ...prev, [field]: compressed }));
    } catch (err: any) {
      setError(err?.message || 'Failed to process uploaded image.');
    }
  };

  const addPresetFacility = (facilityName: string) => {
    const current = formData.facilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!current.includes(facilityName)) {
      const updated = [...current, facilityName].join(', ');
      setFormData({ ...formData, facilitiesText: updated });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await fetch('/api/admin/hospitals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!res.ok) {
        if (res.status === 413) {
          throw new Error('Uploaded logo/cover image is too large. Please use a smaller image.');
        }
        throw new Error(data?.error || `Failed to create hospital record (HTTP ${res.status})`);
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/admin/hospitals');
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Network error while creating hospital');
    } finally {
      setSaving(false);
    }
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-14">
      {/* Clean 1-Row Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/70">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin/hospitals"
            title="Back to Hospitals"
            className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 hover:border-sky-300 hover:text-sky-600 text-slate-500 flex items-center justify-center transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-nuvicaNavy-950 tracking-tight truncate">
              Add New Hospital
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              {formData.districtName} District
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <Link
            href="/admin/hospitals"
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200/80 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:scale-[0.97] transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>{saving ? 'Creating...' : 'Create Hospital'}</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-sky-50 border border-sky-200 text-sky-800 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
          <span>Hospital created successfully! Redirecting...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">

            {/* Branding & Media */}
            <div id="section-branding" className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <h3 className="text-sm font-black text-nuvicaNavy-950">Branding &amp; Media</h3>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                {/* Logo Slot */}
                <div className="sm:col-span-4 bg-slate-50/70 rounded-xl p-3.5 flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-xl bg-white border border-slate-200/80 shrink-0 overflow-hidden flex items-center justify-center">
                    {formData.logoUrl ? (
                      <img src={formData.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <Building2 className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700">Logo</div>
                    <div className="flex items-center gap-1.5">
                      <label className="cursor-pointer bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1">
                        <Upload className="w-3 h-3" /> Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'logoUrl')}
                        />
                      </label>
                      {formData.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, logoUrl: '' })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove Logo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cover Banner Slot */}
                <div className="sm:col-span-8 bg-slate-50/70 rounded-xl p-3.5 flex items-center gap-3.5">
                  <div className="w-28 sm:w-36 h-14 rounded-xl bg-slate-900 border border-slate-200/80 shrink-0 overflow-hidden flex items-center justify-center">
                    {formData.coverUrl ? (
                      <img src={formData.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700">Cover Banner</div>
                    <div className="flex items-center gap-1.5">
                      <label className="cursor-pointer bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80 font-bold text-[11px] px-2.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1">
                        <Upload className="w-3 h-3 text-sky-600" /> Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'coverUrl')}
                        />
                      </label>
                      {formData.coverUrl && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, coverUrl: '' })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove Cover"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* General Information */}
            <div id="section-basic" className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-nuvicaNavy-950">General Information</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">Hospital Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Chuadanga Sadar Hospital"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                <AdminDropdown
                  label="Hospital Type *"
                  value={formData.hospitalType}
                  onChange={(val) =>
                    handleInputChange({
                      target: { name: 'hospitalType', value: val },
                    } as React.ChangeEvent<HTMLSelectElement>)
                  }
                  options={[
                    { value: 'Private Hospital', label: 'Private Hospital' },
                    { value: 'Super Specialty Hospital', label: 'Super Specialty Hospital' },
                    { value: 'Clinic', label: 'Clinic' },
                    { value: 'Diagnostic Center', label: 'Diagnostic Center' },
                  ]}
                />

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">License / Registration *</label>
                  <input
                    type="text"
                    name="licenseNumber"
                    required
                    value={formData.licenseNumber}
                    onChange={handleInputChange}
                    placeholder="e.g. REG-CDG-2026-001"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                <AdminDropdown
                  label="District *"
                  value={formData.districtName}
                  searchable
                  onChange={(val) =>
                    handleInputChange({
                      target: { name: 'districtName', value: val },
                    } as React.ChangeEvent<HTMLSelectElement>)
                  }
                  options={ALL_BD_DISTRICTS.map((dist) => ({
                    value: dist,
                    label: dist,
                  }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <AdminDropdown
                  label="Operational Status"
                  value={formData.status}
                  onChange={(val) =>
                    handleInputChange({
                      target: { name: 'status', value: val },
                    } as React.ChangeEvent<HTMLSelectElement>)
                  }
                  options={[
                    { value: 'ACTIVE', label: 'ACTIVE (Publicly Operational)' },
                    { value: 'INACTIVE', label: 'INACTIVE (Hidden from Platform)' },
                    { value: 'ARCHIVED', label: 'ARCHIVED' },
                  ]}
                />

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">Featured Highlight</label>
                  <div
                    onClick={() => setFormData({ ...formData, isFeatured: !formData.isFeatured })}
                    className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between transition-colors select-none ${
                      formData.isFeatured
                        ? 'bg-sky-50/70 border-sky-300 text-sky-900'
                        : 'bg-slate-50/70 border-slate-200/80 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Star className={`w-4 h-4 ${formData.isFeatured ? 'text-sky-600 fill-sky-600' : 'text-slate-400'}`} />
                      <span className="font-bold text-xs">Featured Hospital</span>
                    </div>
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                      formData.isFeatured ? 'bg-sky-600 border-sky-600 text-white' : 'border-slate-300 bg-white'
                    }`}>
                      {formData.isFeatured && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact & Location */}
            <div id="section-contact" className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-nuvicaNavy-950">Contact &amp; Location</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">Physical Address *</label>
                  <input
                    type="text"
                    name="address"
                    required
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="e.g. Hospital Road, Chuadanga Sadar"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Primary Phone *</label>
                    <input
                      type="text"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="+880 761-62588"
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Emergency Hotline</label>
                    <input
                      type="text"
                      name="emergencyPhone"
                      value={formData.emergencyPhone}
                      onChange={handleInputChange}
                      placeholder="+880 1711-000000"
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Official Email *</label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="info@hospital.com"
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Website URL</label>
                    <input
                      type="url"
                      name="website"
                      value={formData.website}
                      onChange={handleInputChange}
                      placeholder="https://www.hospital.com"
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-600">Google Maps URL</label>
                      {formData.googleMapUrl && (
                        <a
                          href={formData.googleMapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-sky-600 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> Open
                        </a>
                      )}
                    </div>
                    <input
                      type="url"
                      name="googleMapUrl"
                      value={formData.googleMapUrl}
                      onChange={handleInputChange}
                      placeholder="https://maps.google.com/?q=..."
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Description & Facilities */}
            <div id="section-description" className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-nuvicaNavy-950">Description &amp; Facilities</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">Overview &amp; Description *</label>
                  <textarea
                    name="description"
                    required
                    rows={4}
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Summary of hospital care, departments & facilities..."
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  ></textarea>
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-600">Facilities (Comma Separated)</label>
                  <input
                    type="text"
                    name="facilitiesText"
                    value={formData.facilitiesText}
                    onChange={handleInputChange}
                    placeholder="24/7 Emergency, ICU Support, Operation Theatre, Pharmacy, Diagnostic Lab"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:border-sky-500 transition-colors"
                  />

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {[
                      '24/7 Emergency',
                      'ICU & CCU Support',
                      'Operation Theatre',
                      'Ambulance Service',
                      'Blood Bank Unit',
                      'Pharmacy',
                      'Diagnostic Laboratory',
                      'X-Ray & USG',
                      'Dialysis Unit',
                      'Patient Cabin',
                    ].map((fac) => (
                      <button
                        key={fac}
                        type="button"
                        onClick={() => addPresetFacility(fac)}
                        className="text-[11px] font-semibold bg-slate-50 hover:bg-sky-600 hover:text-white text-slate-600 px-2.5 py-1 rounded-lg border border-slate-200/80 hover:border-sky-600 transition-colors cursor-pointer"
                      >
                        + {fac}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <Link
                href="/admin/hospitals"
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200/80 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:scale-[0.97] transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{saving ? 'Creating...' : 'Create Hospital'}</span>
              </button>
            </div>
          </form>
    </div>
  );
}
