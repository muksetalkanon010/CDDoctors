'use client';

import React, { useState, useEffect } from 'react';
import {
  Truck,
  Plus,
  Search,
  Edit3,
  Trash2,
  Phone,
  MapPin,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  X,
  Power,
  Download,
} from 'lucide-react';
import { BANGLADESH_LOCATIONS, getUpazilasForDistrict } from '@/lib/bangladeshLocations';
import AdminDropdown from '@/components/admin/AdminDropdown';

interface AdminAmbulance {
  id: string;
  name: string;
  type: 'ICU' | 'AC' | 'NON_AC' | 'FREEZER';
  typeNameBn: string;
  district: string;
  upazila: string;
  locationDetails: string;
  driverName: string;
  driverPhone: string;
  regNumber: string;
  vehicleModel: string;
  isAvailable: boolean;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  facilities: string[];
  approxFare: string;
  createdAt: string;
}

const EMPTY_FORM = {
  name: '',
  type: 'AC' as 'ICU' | 'AC' | 'NON_AC' | 'FREEZER',
  district: 'চুয়াডাঙ্গা',
  upazila: 'চুয়াডাঙ্গা সদর',
  locationDetails: '',
  driverName: '',
  driverPhone: '',
  regNumber: '',
  vehicleModel: '',
  facilitiesText: 'সেন্ট্রাল অক্সিজেন, স্ট্রেচার, ফার্স্ট এইড',
  approxFare: 'আলোচনা সাপেক্ষে',
  isAvailable: true,
};

export default function AdminAmbulancesPage() {
  const [ambulances, setAmbulances] = useState<AdminAmbulance[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminAmbulance | null>(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadAmbulances = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/ambulances', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setAmbulances(data.ambulances || []);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to load ambulances.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAmbulances();
  }, []);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: AdminAmbulance) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      type: item.type,
      district: item.district,
      upazila: item.upazila,
      locationDetails: item.locationDetails,
      driverName: item.driverName,
      driverPhone: item.driverPhone,
      regNumber: item.regNumber,
      vehicleModel: item.vehicleModel,
      facilitiesText: Array.isArray(item.facilities) ? item.facilities.join(', ') : '',
      approxFare: item.approxFare,
      isAvailable: item.isAvailable,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        name: formData.name,
        type: formData.type,
        district: formData.district,
        upazila: formData.upazila,
        locationDetails: formData.locationDetails,
        driverName: formData.driverName,
        driverPhone: formData.driverPhone,
        regNumber: formData.regNumber,
        vehicleModel: formData.vehicleModel,
        facilities: formData.facilitiesText,
        approxFare: formData.approxFare,
        isAvailable: formData.isAvailable,
      };

      const url = editingItem
        ? `/api/admin/ambulances/${editingItem.id}`
        : '/api/admin/ambulances';
      const method = editingItem ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.error || 'Failed to save ambulance.' });
        return;
      }

      if (editingItem) {
        setAmbulances((prev) => prev.map((a) => (a.id === editingItem.id ? data.ambulance : a)));
        setFeedback({ type: 'success', text: 'Ambulance updated successfully.' });
      } else {
        setAmbulances((prev) => [data.ambulance, ...prev]);
        setFeedback({ type: 'success', text: 'Ambulance added successfully.' });
      }
      setModalOpen(false);
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving ambulance.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (item: AdminAmbulance) => {
    const next = !item.isAvailable;
    setAmbulances((prev) => prev.map((a) => (a.id === item.id ? { ...a, isAvailable: next } : a)));
    try {
      const res = await fetch(`/api/admin/ambulances/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAvailable: next }),
      });
      if (!res.ok) {
        setAmbulances((prev) =>
          prev.map((a) => (a.id === item.id ? { ...a, isAvailable: item.isAvailable } : a))
        );
      }
    } catch {
      setAmbulances((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, isAvailable: item.isAvailable } : a))
      );
    }
  };

  const handleUpdateStatus = async (item: AdminAmbulance, nextStatus: 'APPROVED' | 'REJECTED') => {
    try {
      const res = await fetch(`/api/admin/ambulances/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          isAvailable: nextStatus === 'APPROVED',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAmbulances((prev) =>
          prev.map((a) =>
            a.id === item.id
              ? { ...a, status: nextStatus, isAvailable: nextStatus === 'APPROVED' }
              : a
          )
        );
        setFeedback({
          type: 'success',
          text:
            nextStatus === 'APPROVED'
              ? `"${item.name}" approved and published to the live website.`
              : `"${item.name}" rejected.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to update approval status.' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this ambulance?')) return;
    const prev = ambulances;
    setAmbulances((list) => list.filter((a) => a.id !== id));
    try {
      const res = await fetch(`/api/admin/ambulances/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setAmbulances(prev);
        setFeedback({ type: 'error', text: 'Failed to delete ambulance.' });
      } else {
        setFeedback({ type: 'success', text: 'Ambulance deleted.' });
      }
    } catch {
      setAmbulances(prev);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const res = await fetch('/api/admin/ambulances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'SEED_DEFAULTS' }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.ambulances)) {
        setAmbulances(data.ambulances);
        setFeedback({ type: 'success', text: 'Default ambulances imported.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to import defaults.' });
    } finally {
      setSeeding(false);
    }
  };

  const pendingCount = ambulances.filter((a) => a.status === 'PENDING').length;

  const filtered = ambulances.filter((a) => {
    const itemStatus = a.status || 'APPROVED';
    const matchStatus = statusFilter === 'ALL' || itemStatus === statusFilter;
    const matchType = typeFilter === 'ALL' || a.type === typeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.driverName.toLowerCase().includes(q) ||
      a.driverPhone.includes(q) ||
      a.district.toLowerCase().includes(q) ||
      a.locationDetails.toLowerCase().includes(q);
    return matchStatus && matchType && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-nuvicaNavy-900 tracking-tight flex items-center gap-2.5">
            <Truck className="w-7 h-7 text-sky-600" /> Ambulance Directory Control
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-semibold mt-1">
            Add, edit, toggle availability, or delete ambulance contacts shown on the live website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Ambulance
          </button>
          <button
            type="button"
            onClick={loadAmbulances}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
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

      {/* SEARCH & FILTER */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
          {(
            [
              { key: 'ALL', label: `All (${ambulances.length})` },
              { key: 'PENDING', label: `Pending (${pendingCount})` },
              { key: 'APPROVED', label: 'Approved' },
              { key: 'REJECTED', label: 'Rejected' },
            ] as const
          ).map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setStatusFilter(st.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                statusFilter === st.key
                  ? st.key === 'PENDING'
                    ? 'bg-amber-600 text-white'
                    : 'bg-sky-600 text-white'
                  : st.key === 'PENDING' && pendingCount > 0
                  ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'ICU', 'AC', 'FREEZER', 'NON_AC'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                typeFilter === t
                  ? 'bg-nuvicaNavy-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t === 'ALL' ? 'All Types' : t.replace('_', '-')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, driver, phone, district..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
          />
        </div>
        </div>
      </div>

      {/* AMBULANCE TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs font-semibold text-slate-400">
            Loading ambulances...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Truck className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No ambulances found</p>
            {ambulances.length === 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleSeedDefaults}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{seeding ? 'Importing...' : 'Import Sample Ambulances'}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-black tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Ambulance Service</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Driver &amp; Contact</th>
                  <th className="px-5 py-3.5">District &amp; Location</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-extrabold text-slate-900 text-sm">{item.name}</p>
                      <p className="text-[11px] text-slate-400 font-medium">
                        {item.vehicleModel || 'Standard Ambulance'} {item.regNumber ? `• ${item.regNumber}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 rounded-full text-[10.5px] font-black bg-sky-100 text-sky-800 border border-sky-200">
                        {item.type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-800">{item.driverName}</p>
                      <p className="text-[11.5px] text-sky-700 font-bold flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {item.driverPhone}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-800 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> {item.district} ({item.upazila})
                      </p>
                      {item.locationDetails && (
                        <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {item.locationDetails}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        {item.status === 'PENDING' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                            Pending Review
                          </span>
                        ) : item.status === 'REJECTED' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200">
                            Rejected
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleAvailable(item)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border cursor-pointer ${
                              item.isAvailable
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-100 border-slate-200 text-slate-500'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            <span>{item.isAvailable ? 'Approved • Active' : 'Approved • Hidden'}</span>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {item.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(item, 'APPROVED')}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black transition cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(item, 'REJECTED')}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold transition cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 transition cursor-pointer"
                          title="Edit Ambulance"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          title="Delete Ambulance"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-nuvicaNavy-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-sky-400" />
                <h3 className="text-sm font-black">
                  {editingItem ? 'Edit Ambulance Info' : 'Add New Ambulance'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-3.5 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ambulance Service Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. আল-শেফা আইসিইউ অ্যাম্বুলেন্স"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-900 outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Driver Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.driverName}
                    onChange={(e) => setFormData({ ...formData, driverName: e.target.value })}
                    placeholder="e.g. মোঃ রফিকুল ইসলাম"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone *</label>
                  <input
                    type="text"
                    required
                    value={formData.driverPhone}
                    onChange={(e) => setFormData({ ...formData, driverPhone: e.target.value })}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <AdminDropdown
                  label="Type"
                  value={formData.type}
                  onChange={(val) => setFormData({ ...formData, type: val as any })}
                  options={[
                    { value: 'ICU', label: 'ICU' },
                    { value: 'AC', label: 'AC' },
                    { value: 'FREEZER', label: 'FREEZER' },
                    { value: 'NON_AC', label: 'NON-AC' },
                  ]}
                />
                <AdminDropdown
                  label="District"
                  value={formData.district}
                  searchable
                  onChange={(nextDist) => {
                    const nextUpazilas = getUpazilasForDistrict(nextDist);
                    setFormData({
                      ...formData,
                      district: nextDist,
                      upazila: nextUpazilas[0] || '',
                    });
                  }}
                  options={[
                    ...(!Object.keys(BANGLADESH_LOCATIONS).includes(formData.district) && formData.district
                      ? [{ value: formData.district, label: formData.district }]
                      : []),
                    ...Object.keys(BANGLADESH_LOCATIONS).map((dist) => ({
                      value: dist,
                      label: dist,
                    })),
                  ]}
                />
                <AdminDropdown
                  label="Upazila / Area"
                  value={formData.upazila}
                  searchable
                  onChange={(val) => setFormData({ ...formData, upazila: val })}
                  options={(() => {
                    const upazilas = getUpazilasForDistrict(formData.district);
                    const hasCurrent = formData.upazila && !upazilas.includes(formData.upazila);
                    return [
                      ...(hasCurrent ? [{ value: formData.upazila, label: formData.upazila }] : []),
                      ...upazilas.map((upz) => ({ value: upz, label: upz })),
                    ];
                  })()}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Stand / Location Details</label>
                <input
                  type="text"
                  value={formData.locationDetails}
                  onChange={(e) => setFormData({ ...formData, locationDetails: e.target.value })}
                  placeholder="e.g. সদর হাসপাতাল গেট সংলগ্ন"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Model</label>
                  <input
                    type="text"
                    value={formData.vehicleModel}
                    onChange={(e) => setFormData({ ...formData, vehicleModel: e.target.value })}
                    placeholder="e.g. Toyota HiAce AC"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reg Number</label>
                  <input
                    type="text"
                    value={formData.regNumber}
                    onChange={(e) => setFormData({ ...formData, regNumber: e.target.value })}
                    placeholder="e.g. ঢাকা মেট্রো-ছ ১১-২৪১৮"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Approx Fare</label>
                  <input
                    type="text"
                    value={formData.approxFare}
                    onChange={(e) => setFormData({ ...formData, approxFare: e.target.value })}
                    placeholder="e.g. লোকাল: ৳১,২০০"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Facilities (Comma separated)
                  </label>
                  <input
                    type="text"
                    value={formData.facilitiesText}
                    onChange={(e) => setFormData({ ...formData, facilitiesText: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingItem ? 'Update Ambulance' : 'Add Ambulance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
