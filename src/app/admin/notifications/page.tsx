'use client';

import React, { useState, useEffect } from 'react';
import {
  Bell,
  Send,
  Trash2,
  Users,
  Stethoscope,
  Building2,
  Globe,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Power,
  ExternalLink,
  X,
} from 'lucide-react';

interface AdminNotificationItem {
  id: string;
  title: string;
  summary: string;
  details?: string | null;
  imageUrl?: string | null;
  type: string;
  link?: string | null;
  actionText?: string | null;
  targetAudience: string;
  targetHospitalId?: string | null;
  targetDoctorId?: string | null;
  targetDistrict?: string | null;
  isActive: boolean;
  expiresAt?: string | null;
  createdAt: string;
  _count?: { states: number };
}

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [hospitals, setHospitals] = useState<{ id: string; name: string }[]>([]);
  const [doctors, setDoctors] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Composer Form State
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [type, setType] = useState('system');
  const [targetAudience, setTargetAudience] = useState<'ALL' | 'PATIENTS' | 'DOCTORS' | 'HOSPITALS'>('ALL');
  const [targetHospitalId, setTargetHospitalId] = useState('');
  const [targetDoctorId, setTargetDoctorId] = useState('');
  const [targetDistrict, setTargetDistrict] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('7');
  const [link, setLink] = useState('');
  const [actionText, setActionText] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/notifications', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
        setHospitals(data.hospitals || []);
        setDoctors(data.doctors || []);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          summary,
          details,
          type,
          targetAudience,
          targetHospitalId: targetAudience === 'HOSPITALS' && targetHospitalId ? targetHospitalId : null,
          targetDoctorId: targetAudience === 'DOCTORS' && targetDoctorId ? targetDoctorId : null,
          targetDistrict: targetAudience === 'PATIENTS' && targetDistrict ? targetDistrict : null,
          expiresInDays: expiresInDays === 'never' ? null : Number(expiresInDays),
          link: link.trim() || null,
          actionText: actionText.trim() || null,
          imageUrl: imageUrl.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.error || 'Failed to publish notification.' });
        return;
      }

      setNotifications((prev) => [data.notification, ...prev]);
      setTitle('');
      setSummary('');
      setDetails('');
      setLink('');
      setActionText('');
      setImageUrl('');
      setTargetHospitalId('');
      setTargetDoctorId('');
      setTargetDistrict('');
      setFeedback({ type: 'success', text: 'Notification published to live portals successfully.' });
    } catch {
      setFeedback({ type: 'error', text: 'Network error while sending notification.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: AdminNotificationItem) => {
    const nextActive = !item.isActive;
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isActive: nextActive } : n))
    );
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isActive: nextActive }),
      });
      if (!res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isActive: item.isActive } : n))
        );
      }
    } catch {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isActive: item.isActive } : n))
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this notification globally for all users?')) return;
    const prevList = notifications;
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try {
      const res = await fetch(`/api/admin/notifications?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setNotifications(prevList);
      }
    } catch {
      setNotifications(prevList);
    }
  };

  const getAudienceBadge = (audience: string) => {
    switch (audience) {
      case 'PATIENTS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-sky-100 text-sky-800 border border-sky-200">
            <Users className="w-3 h-3" /> Patients / Users
          </span>
        );
      case 'DOCTORS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
            <Stethoscope className="w-3 h-3" /> Doctors Portal
          </span>
        );
      case 'HOSPITALS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-indigo-100 text-indigo-800 border border-indigo-200">
            <Building2 className="w-3 h-3" /> Hospitals Portal
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-amber-100 text-amber-800 border border-amber-200">
            <Globe className="w-3 h-3" /> All Portals
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-black text-nuvicaNavy-900 tracking-tight flex items-center gap-2.5">
            <Bell className="w-8 h-8 text-sky-600" /> Notifications Control Center
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-semibold mt-1">
            Broadcast targeted announcements to Patients, Doctors, or Hospitals with automatic expiration controls.
          </p>
        </div>

        <button
          type="button"
          onClick={loadNotifications}
          className="self-start sm:self-center px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: COMPOSER FORM */}
        <form
          onSubmit={handleSend}
          className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-black text-nuvicaNavy-900">Send New Notification</h2>
            <p className="text-[11px] text-slate-500 font-medium">
              Delivered immediately to the selected portal(s)
            </p>
          </div>

          {/* Target Audience */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Audience *</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'ALL', label: 'All Portals', icon: Globe },
                { value: 'PATIENTS', label: 'Patients / Users', icon: Users },
                { value: 'DOCTORS', label: 'Doctors Portal', icon: Stethoscope },
                { value: 'HOSPITALS', label: 'Hospitals Portal', icon: Building2 },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = targetAudience === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTargetAudience(opt.value as any)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-2 transition cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Specific Filter */}
          {targetAudience === 'HOSPITALS' && hospitals.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Specific Hospital (Optional)
              </label>
              <select
                value={targetHospitalId}
                onChange={(e) => setTargetHospitalId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
              >
                <option value="">All Registered Hospitals</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetAudience === 'DOCTORS' && doctors.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Specific Doctor (Optional)
              </label>
              <select
                value={targetDoctorId}
                onChange={(e) => setTargetDoctorId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
              >
                <option value="">All Registered Doctors</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {targetAudience === 'PATIENTS' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Target District (Optional)
              </label>
              <input
                type="text"
                value={targetDistrict}
                onChange={(e) => setTargetDistrict(e.target.value)}
                placeholder="Leave blank for all districts (e.g. চুয়াডাঙ্গা)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
              >
                <option value="system">System Notice</option>
                <option value="health">Health Alert</option>
                <option value="blood">Blood Request</option>
                <option value="hospital">Hospital Update</option>
                <option value="doctor">Doctor Update</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Auto-Expire After</label>
              <select
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
              >
                <option value="1">24 Hours</option>
                <option value="3">3 Days</option>
                <option value="7">7 Days</option>
                <option value="30">30 Days</option>
                <option value="never">Never Expire</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. ফ্রি ডায়াবেটিস ও হেলথ ক্যাম্প"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-900 outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Message Summary *</label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short notification message shown in bell dropdown & list..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Extra Bullet Points (Optional, one per line)
            </label>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Line 1: Date & Time&#10;Line 2: Location or instructions"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-800 outline-none focus:border-sky-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Link URL (Optional)</label>
              <input
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="/blood or /hospitals"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Button Text (Optional)</label>
              <input
                type="text"
                value={actionText}
                onChange={(e) => setActionText(e.target.value)}
                placeholder="বিস্তারিত দেখুন"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Image URL (Optional)</label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs shadow-md shadow-sky-600/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Publishing...' : 'Publish Notification'}</span>
          </button>
        </form>

        {/* RIGHT: PUBLISHED NOTIFICATIONS HISTORY */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-nuvicaNavy-900">
                Broadcast History ({notifications.length})
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Toggle visibility or delete globally across all user devices
              </p>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs font-semibold text-slate-400">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Bell className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">No broadcasts sent yet</p>
              <p className="text-xs text-slate-400">
                Use the form on the left to send your first live notification.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((item) => {
                const isExpired = item.expiresAt && new Date(item.expiresAt) < new Date();
                return (
                  <div key={item.id} className="p-5 hover:bg-slate-50/70 transition space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {getAudienceBadge(item.targetAudience)}
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 uppercase">
                            {item.type}
                          </span>
                          {!item.isActive && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                              Paused
                            </span>
                          )}
                          {isExpired && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">
                              Expired
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-black text-slate-900 leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          className={`p-2 rounded-xl border text-xs transition cursor-pointer ${
                            item.isActive
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                          }`}
                          title={item.isActive ? 'Pause notification' : 'Activate notification'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                          title="Delete globally"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 font-semibold">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Sent: {new Date(item.createdAt).toLocaleString()}
                      </span>
                      <span>
                        {item.expiresAt
                          ? `Expires: ${new Date(item.expiresAt).toLocaleDateString()}`
                          : 'No expiration'}
                      </span>
                      {item.link && (
                        <span className="flex items-center gap-1 text-sky-600">
                          <ExternalLink className="w-3 h-3" /> {item.link}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
