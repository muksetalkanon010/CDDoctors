'use client';

import React, { useState, useEffect } from 'react';
import {
  Images,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Pencil,
  X,
  Info,
} from 'lucide-react';
import AdminDropdown from '@/components/admin/AdminDropdown';

interface HeroSlideRecord {
  id: string;
  category: string;
  headlineWhite: string;
  headlineCyan: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  bgImage: string;
  theme: 'SKY' | 'ROSE' | 'EMERALD';
  objectPosition: string;
  isActive: boolean;
  orderIndex: number;
}

const DEFAULT_FORM: Omit<HeroSlideRecord, 'id'> = {
  category: 'CD DOCTORS',
  headlineWhite: '',
  headlineCyan: '',
  description: '',
  ctaText: 'বিস্তারিত দেখুন',
  ctaHref: '/doctors',
  bgImage: '',
  theme: 'SKY',
  objectPosition: 'center center',
  isActive: true,
  orderIndex: 0,
};

export default function AdminHeroSliderPage() {
  const [slides, setSlides] = useState<HeroSlideRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<HeroSlideRecord, 'id'>>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const fetchSlides = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/hero-slides', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setSlides(data.slides || []);
      }
    } catch {
      setErrorMsg('Failed to load hero slides.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlides();
  }, []);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 1600;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        setForm((prev) => ({ ...prev, bgImage: compressed }));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...DEFAULT_FORM, orderIndex: slides.length });
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditModal = (slide: HeroSlideRecord) => {
    setEditingId(slide.id);
    setForm({
      category: slide.category,
      headlineWhite: slide.headlineWhite,
      headlineCyan: slide.headlineCyan,
      description: slide.description,
      ctaText: slide.ctaText,
      ctaHref: slide.ctaHref,
      bgImage: slide.bgImage,
      theme: slide.theme || 'SKY',
      objectPosition: slide.objectPosition || 'center center',
      isActive: slide.isActive,
      orderIndex: slide.orderIndex,
    });
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedback('');

    if (!form.bgImage.trim()) {
      setErrorMsg('Please upload an image or enter an image URL.');
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/admin/hero-slides/${editingId}` : '/api/admin/hero-slides';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to save slide.');
        return;
      }

      setModalOpen(false);
      setFeedback(data.message || 'Hero slide saved.');
      fetchSlides();
    } catch {
      setErrorMsg('Network error while saving slide.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (slide: HeroSlideRecord) => {
    try {
      const res = await fetch(`/api/admin/hero-slides/${slide.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !slide.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setSlides((prev) =>
          prev.map((s) => (s.id === slide.id ? { ...s, isActive: !slide.isActive } : s))
        );
        setFeedback(`Slide "${slide.headlineWhite}" ${!slide.isActive ? 'activated' : 'hidden'}.`);
      }
    } catch {
      setErrorMsg('Failed to update slide visibility.');
    }
  };

  const handleMoveOrder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    const current = slides[index];
    const swap = slides[targetIdx];

    await Promise.all([
      fetch(`/api/admin/hero-slides/${current.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIndex: targetIdx }),
      }),
      fetch(`/api/admin/hero-slides/${swap.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIndex: index }),
      }),
    ]);
    fetchSlides();
  };

  const handleDelete = async (slide: HeroSlideRecord) => {
    if (!confirm(`Delete slide "${slide.headlineWhite} ${slide.headlineCyan}"?`)) return;
    try {
      const res = await fetch(`/api/admin/hero-slides/${slide.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setSlides((prev) => prev.filter((s) => s.id !== slide.id));
        setFeedback('Slide deleted.');
      }
    } catch {
      setErrorMsg('Failed to delete slide.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-nuvicaNavy-900 tracking-tight flex items-center gap-2.5">
            <Images className="w-7 h-7 text-sky-600" />
            Homepage Hero Slider
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-semibold mt-1">
            Add, reorder, or customize hero banner images and text shown on the main homepage.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-sm shadow-sky-600/25 transition flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Slide
        </button>
      </div>

      {/* Aspect Ratio Info Banner */}
      <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200/80 flex items-start gap-3 text-xs">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <div className="space-y-1 text-slate-700">
          <p className="font-black text-sky-900">Recommended Image Aspect Ratio &amp; Size</p>
          <p className="font-medium leading-relaxed">
            Desktop slider uses <span className="font-black text-slate-900">16:9</span> (recommended{' '}
            <span className="font-bold">1600 × 900 px</span> or <span className="font-bold">1920 × 1080 px</span>), and
            Mobile uses <span className="font-black text-slate-900">19:9</span>. When custom slides are active, they
            replace the default slides automatically; if all custom slides are hidden or deleted, the default 5 slides
            will be shown.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button type="button" onClick={() => setFeedback('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && !modalOpen && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Slides List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs font-bold text-slate-400">
          Loading hero slides...
        </div>
      ) : slides.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <Images className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-black text-slate-700">No custom hero slides yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Currently the homepage is displaying the 5 built-in default slides. Click &ldquo;Add New Slide&rdquo; to
            upload your own images and customize the homepage hero slider.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
          >
            Add First Custom Slide
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className={`bg-white rounded-3xl border overflow-hidden shadow-xs transition ${
                slide.isActive ? 'border-slate-200' : 'border-slate-200 opacity-65'
              }`}
            >
              {/* 16:9 Live Preview */}
              <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                <img
                  src={slide.bgImage}
                  alt={slide.headlineWhite}
                  style={{ objectPosition: slide.objectPosition || 'center center' }}
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(4, 16, 35, 0.88) 0%, rgba(4, 16, 35, 0.45) 55%, rgba(4, 16, 35, 0.1) 100%)',
                  }}
                />
                <div className="absolute inset-0 p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-xs text-white text-[10px] font-black tracking-wider">
                      {slide.category}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                        slide.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {slide.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>

                  <div className="space-y-1 max-w-[75%] font-bengali">
                    <p className="text-lg font-black text-white leading-tight">{slide.headlineWhite}</p>
                    <p
                      className={`text-lg font-black leading-tight ${
                        slide.theme === 'ROSE'
                          ? 'text-rose-400'
                          : slide.theme === 'EMERALD'
                          ? 'text-emerald-400'
                          : 'text-sky-400'
                      }`}
                    >
                      {slide.headlineCyan}
                    </p>
                    <p className="text-[11px] text-white/80 line-clamp-2">{slide.description}</p>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="p-4 flex items-center justify-between gap-2 bg-slate-50/70 border-t border-slate-100">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveOrder(idx, -1)}
                    className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slides.length - 1}
                    onClick={() => handleMoveOrder(idx, 1)}
                    className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(slide)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-bold cursor-pointer"
                  >
                    {slide.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{slide.isActive ? 'Hide' : 'Show'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(slide)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 text-[11px] font-bold cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(slide)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[11px] font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900">
                {editingId ? 'Edit Hero Slide' : 'Add New Hero Slide'}
              </h2>
              <button
                type="button"
                onClick={() => !saving && setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {errorMsg}
                </div>
              )}

              {/* Image Upload + URL */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Banner Image * (16:9 Recommended)
                </label>

                {form.bgImage && (
                  <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                    <img
                      src={form.bgImage}
                      alt="Preview"
                      style={{ objectPosition: form.objectPosition }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={form.bgImage}
                    onChange={(e) => setForm({ ...form, bgImage: e.target.value })}
                    placeholder="Or paste image URL (e.g. /images/brand-hero-banner.jpg)"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Badge Label *</label>
                  <input
                    type="text"
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. CD DOCTORS"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <AdminDropdown
                  label="Color Theme"
                  value={form.theme}
                  onChange={(val) => setForm({ ...form, theme: val as 'SKY' | 'ROSE' | 'EMERALD' })}
                  options={[
                    { value: 'SKY', label: 'Sky Blue (Default)' },
                    { value: 'ROSE', label: 'Crimson Red (Blood / Emergency)' },
                    { value: 'EMERALD', label: 'Emerald Green' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Headline (Line 1 - White) *</label>
                  <input
                    type="text"
                    required
                    value={form.headlineWhite}
                    onChange={(e) => setForm({ ...form, headlineWhite: e.target.value })}
                    placeholder="e.g. বিশেষজ্ঞ"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Headline (Line 2 - Accent) *</label>
                  <input
                    type="text"
                    required
                    value={form.headlineCyan}
                    onChange={(e) => setForm({ ...form, headlineCyan: e.target.value })}
                    placeholder="e.g. চিকিৎসক খুঁজুন"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Short Description *</label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short description shown below the headline..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Button Text *</label>
                  <input
                    type="text"
                    required
                    value={form.ctaText}
                    onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                    placeholder="e.g. চিকিৎসক দেখুন"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Button Link *</label>
                  <input
                    type="text"
                    required
                    value={form.ctaHref}
                    onChange={(e) => setForm({ ...form, ctaHref: e.target.value })}
                    placeholder="e.g. /doctors, /hospitals, /blood"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-md shadow-sky-600/25 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Slide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
