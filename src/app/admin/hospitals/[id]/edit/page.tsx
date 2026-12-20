'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Stethoscope,
  Plus,
  Edit3,
  Calendar,
  ChevronDown,
  ChevronUp,
  X,
  UserPlus,
  Award,
  Hash,
  ExternalLink,
  UserCheck
} from 'lucide-react';
import DoctorCardItem from '@/components/DoctorCardItem';

const WEEK_DAYS = [
  { id: 6, short: 'Sat', bn: 'শনি' },
  { id: 0, short: 'Sun', bn: 'রবি' },
  { id: 1, short: 'Mon', bn: 'সোম' },
  { id: 2, short: 'Tue', bn: 'মঙ্গ' },
  { id: 3, short: 'Wed', bn: 'বুধ' },
  { id: 4, short: 'Thu', bn: 'বৃহ' },
  { id: 5, short: 'Fri', bn: 'শুক্র' },
];

export default function EditHospitalPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const hospitalId = params.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState('branding');

  // Hospital Form Data
  const [formData, setFormData] = useState({
    name: '',
    hospitalType: 'Private Hospital',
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

  // Hospital Doctors list & Expand states
  const [doctors, setDoctors] = useState<any[]>([]);
  const [expandedDoctorIds, setExpandedDoctorIds] = useState<Record<string, boolean>>({});

  // Doctor Modal State
  const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<any | null>(null);
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [doctorError, setDoctorError] = useState<string | null>(null);

  // Doctor Form State
  const [doctorFormData, setDoctorFormData] = useState({
    name: '',
    photoUrl: '',
    degrees: '',
    specialization: '',
    bmdcNumber: '',
    experienceYears: 5,
    consultationFee: 700,
    chamberRoom: 'Room 101',
    phone: '',
    bio: '',
    status: 'ACTIVE',
    availableDays: [6, 0, 1, 2, 3, 4], // Sat - Thu by default
  });

  const fetchHospitalDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/hospitals/${hospitalId}`);
      const data = await res.json();

      if (!res.ok || !data.hospital) {
        throw new Error(data.error || 'Hospital not found');
      }

      const h = data.hospital;
      setFormData({
        name: h.name || '',
        hospitalType: h.hospitalType || 'Private Hospital',
        address: h.address || '',
        phone: h.phone || '',
        emergencyPhone: h.emergencyPhone || '',
        email: h.email || '',
        website: h.website || '',
        googleMapUrl: h.googleMapUrl || '',
        licenseNumber: h.licenseNumber || '',
        description: h.description || '',
        status: h.status || 'ACTIVE',
        isFeatured: Boolean(h.isFeatured),
        facilitiesText: h.facilities ? h.facilities.map((f: any) => f.facilityName).join(', ') : '',
        logoUrl: h.logoUrl || '',
        coverUrl: h.coverUrl || '',
      });

      if (h.doctors) {
        setDoctors(h.doctors);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load hospital details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitalDetails();
  }, [hospitalId]);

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
    setSuccess(null);

    try {
      const res = await fetch(`/api/admin/hospitals/${hospitalId}`, {
        method: 'PUT',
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
        throw new Error(data?.error || `Failed to save hospital details (HTTP ${res.status})`);
      }

      setSuccess('Hospital profile saved successfully! Redirecting back to hospital list...');
      setTimeout(() => {
        router.push('/admin/hospitals');
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Network error while saving');
    } finally {
      setSaving(false);
    }
  };

  const toggleDoctorAccordion = (docId: string) => {
    setExpandedDoctorIds((prev) => ({
      ...prev,
      [docId]: !prev[docId],
    }));
  };

  // Open Doctor Modal for Create or Edit
  const openDoctorModal = (doc?: any) => {
    setDoctorError(null);
    if (doc) {
      setEditingDoctor(doc);
      // Parse available days from doc schedules
      const currentDays = doc.schedules && doc.schedules.length > 0
        ? doc.schedules.map((s: any) => Number(s.dayOfWeek))
        : [6, 0, 1, 2, 3, 4];

      setDoctorFormData({
        name: doc.name || '',
        photoUrl: doc.photoUrl || '',
        degrees: doc.degrees || '',
        specialization: doc.specialization || '',
        bmdcNumber: doc.bmdcNumber || '',
        experienceYears: doc.experienceYears || 5,
        consultationFee: doc.consultationFee || 700,
        chamberRoom: doc.chamberRoom || 'Room 101',
        phone: doc.phone || formData.phone || '',
        bio: doc.bio || '',
        status: doc.status || 'ACTIVE',
        availableDays: currentDays,
      });
    } else {
      setEditingDoctor(null);
      setDoctorFormData({
        name: '',
        photoUrl: '',
        degrees: '',
        specialization: '',
        bmdcNumber: '',
        experienceYears: 5,
        consultationFee: 700,
        chamberRoom: 'Room 101',
        phone: formData.phone || '',
        bio: '',
        status: 'ACTIVE',
        availableDays: [6, 0, 1, 2, 3, 4],
      });
    }
    setIsDoctorModalOpen(true);
  };

  const handleDoctorFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (reader.result) {
        setDoctorFormData((prev) => ({ ...prev, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleDoctorDay = (dayId: number) => {
    const current = [...doctorFormData.availableDays];
    if (current.includes(dayId)) {
      setDoctorFormData({
        ...doctorFormData,
        availableDays: current.filter((d) => d !== dayId),
      });
    } else {
      setDoctorFormData({
        ...doctorFormData,
        availableDays: [...current, dayId],
      });
    }
  };

  const handleDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDoctor(true);
    setDoctorError(null);

    try {
      const payload = {
        ...doctorFormData,
        hospitalId: hospitalId,
      };

      const url = editingDoctor ? `/api/admin/doctors/${editingDoctor.id}` : '/api/admin/doctors';
      const method = editingDoctor ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save doctor profile');
      }

      setIsDoctorModalOpen(false);
      setSuccess(editingDoctor ? 'Doctor profile updated successfully!' : 'New doctor added successfully!');
      fetchHospitalDetails();
    } catch (err: any) {
      setDoctorError(err.message || 'Error saving doctor profile');
    } finally {
      setSavingDoctor(false);
    }
  };

  const handleDeleteDoctor = async (docId: string, docName: string) => {
    if (!confirm(`Are you sure you want to remove Dr. ${docName} from this hospital?`)) return;

    try {
      const res = await fetch(`/api/admin/doctors/${docId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete doctor');
      }
      setSuccess(`Dr. ${docName} removed successfully.`);
      fetchHospitalDetails();
    } catch (err: any) {
      setError(err.message || 'Failed to delete doctor');
    }
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-9 h-9 text-sky-600 animate-spin" />
        <p className="text-xs font-bold text-slate-500">Loading hospital details & doctor profiles...</p>
      </div>
    );
  }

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
              {formData.name || 'Edit Hospital'}
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Hospital Profile &bull; {doctors.length} {doctors.length === 1 ? 'Doctor' : 'Doctors'}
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
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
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
          <span>{success}</span>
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
                        <Upload className="w-3 h-3 text-sky-600" /> Change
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

            {/* Hospital Doctors */}
            <div id="section-doctors" className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-nuvicaNavy-950">
                  Doctors ({doctors.length})
                </h3>

                <Link
                  href={`/admin/doctors/new?hospitalId=${hospitalId}`}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-colors inline-flex items-center gap-1.5 shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Doctor
                </Link>
              </div>

              {doctors.length === 0 ? (
                <div className="text-center py-8 px-4 bg-slate-50/70 rounded-xl border border-dashed border-slate-200 space-y-2">
                  <p className="text-xs font-medium text-slate-400">No doctors registered under this hospital yet.</p>
                  <Link
                    href={`/admin/doctors/new?hospitalId=${hospitalId}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:underline"
                  >
                    + Add Doctor
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {doctors.map((doc) => (
                    <div key={doc.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 flex flex-col justify-between">
                      <DoctorCardItem
                        doc={{
                          ...doc,
                          hospital: {
                            name: formData.name,
                            slug: (formData.name || 'hospital').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                            phone: formData.phone,
                          },
                        }}
                      />

                      <div className="pt-2.5 border-t border-slate-100 flex items-center gap-2">
                        <Link
                          href={`/admin/doctors/${doc.id}/edit?returnHospitalId=${hospitalId}`}
                          className="flex-1 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs py-2 px-3 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                        </Link>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeleteDoctor(doc.id, doc.name);
                          }}
                          className="p-2 text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          title="Remove Doctor"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
                    placeholder="e.g. Damurhuda Digital Hospital"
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
              </div>

              {/* Featured Toggle */}
              <div
                onClick={() => setFormData({ ...formData, isFeatured: !formData.isFeatured })}
                className={`p-3.5 rounded-xl border cursor-pointer flex items-center justify-between transition-colors select-none ${
                  formData.isFeatured
                    ? 'bg-sky-50/70 border-sky-300 text-sky-900'
                    : 'bg-slate-50/70 border-slate-200/80 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Star className={`w-4 h-4 ${formData.isFeatured ? 'text-sky-600 fill-sky-600' : 'text-slate-400'}`} />
                  <div>
                    <div className="font-bold text-xs">Featured Hospital</div>
                    <span className="text-[11px] text-slate-400 font-medium">Highlight in home slider</span>
                  </div>
                </div>
                <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                  formData.isFeatured ? 'bg-sky-600 border-sky-600 text-white' : 'border-slate-300 bg-white'
                }`}>
                  {formData.isFeatured && <Check className="w-3.5 h-3.5 text-white" />}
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
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
    </div>
  );
}
