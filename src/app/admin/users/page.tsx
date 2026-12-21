'use client';

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  ShieldCheck, 
  Building2, 
  Search, 
  Mail, 
  Phone, 
  Calendar, 
  RotateCcw, 
  UserX,
  Shield,
  UserPlus,
  KeyRound,
  X,
  Lock,
  CheckCircle2,
  AlertCircle,
  Ban,
  Trash2
} from 'lucide-react';
import AdminChangePasswordModal from '@/components/admin/AdminChangePasswordModal';
import AdminDropdown from '@/components/admin/AdminDropdown';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  isBlocked?: boolean;
  createdAt: string;
  hospital?: {
    id: string;
    name: string;
  } | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [feedback, setFeedback] = useState<string>('');

  // Change / Reset Password Modal
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [resetTargetUser, setResetTargetUser] = useState<{ id: string; name: string; email: string } | null>(null);

  // Add New Admin Modal
  const [addAdminOpen, setAddAdminOpen] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPhone, setNewAdminPhone] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'SUPER_ADMIN' | 'OWNER_ADMIN'>('SUPER_ADMIN');
  const [addAdminLoading, setAddAdminLoading] = useState(false);
  const [addAdminError, setAddAdminError] = useState('');

  // Block / Delete states
  const [togglingBlockId, setTogglingBlockId] = useState<string | null>(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState<UserRecord | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (data.success) {
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error('Failed to fetch user accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddAdminError('');
    setAddAdminLoading(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newAdminName,
          email: newAdminEmail,
          phone: newAdminPhone,
          password: newAdminPassword,
          role: newAdminRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAddAdminError(data.error || 'Failed to create admin.');
        return;
      }
      setAddAdminOpen(false);
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPhone('');
      setNewAdminPassword('');
      setNewAdminRole('SUPER_ADMIN');
      setFeedback(data.message || 'New admin created successfully.');
      fetchUsers();
    } catch {
      setAddAdminError('Network error while creating admin.');
    } finally {
      setAddAdminLoading(false);
    }
  };

  const handleToggleBlock = async (user: UserRecord) => {
    setErrorBanner('');
    setFeedback('');
    setTogglingBlockId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isBlocked: !user.isBlocked }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorBanner(data.error || 'Failed to update user status.');
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isBlocked: !user.isBlocked } : u))
      );
      setFeedback(data.message || 'User status updated.');
    } catch {
      setErrorBanner('Network error while updating user status.');
    } finally {
      setTogglingBlockId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetUser) return;
    setErrorBanner('');
    setFeedback('');
    setDeletingUser(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTargetUser.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorBanner(data.error || 'Failed to delete user.');
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== deleteTargetUser.id));
      setFeedback(data.message || 'User deleted permanently.');
      setDeleteTargetUser(null);
    } catch {
      setErrorBanner('Network error while deleting user.');
    } finally {
      setDeletingUser(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.phone && u.phone.includes(searchQuery));

    const matchesRole =
      selectedRole === 'ALL' ||
      u.role === selectedRole ||
      (selectedRole === 'ADMIN' && (u.role === 'SUPER_ADMIN' || u.role === 'OWNER_ADMIN'));

    return matchesSearch && matchesRole;
  });

  const totalUsers = users.length;
  const patientCount = users.filter((u) => u.role === 'PATIENT').length;
  const hospitalAdminCount = users.filter((u) => u.role === 'HOSPITAL_ADMIN').length;
  const superAdminCount = users.filter((u) => u.role === 'SUPER_ADMIN' || u.role === 'OWNER_ADMIN').length;

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'OWNER_ADMIN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-100 text-rose-800 border border-rose-200">
            <ShieldCheck className="w-3 h-3 text-rose-600" /> System Admin
          </span>
        );
      case 'HOSPITAL_ADMIN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-sky-100 text-sky-800 border border-sky-200">
            <Building2 className="w-3 h-3 text-sky-600" /> Hospital Admin
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-sky-100 text-sky-800 border border-sky-200">
            <UserCheck className="w-3 h-3 text-sky-600" /> Patient User
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-black text-nuvicaNavy-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-8 h-8 text-sky-600" /> Registered User Accounts
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-semibold mt-1">
            View and manage registered patients, hospital administrators, and system users on CD Doctors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <button
            type="button"
            onClick={() => {
              setResetTargetUser(null);
              setPasswordModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-600" /> Change My Password
          </button>

          <button
            type="button"
            onClick={() => {
              setAddAdminError('');
              setAddAdminOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-sm shadow-sky-600/25 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add New Admin
          </button>

          <button
            onClick={fetchUsers}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refresh List
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner('')}
            className="text-rose-600 hover:text-rose-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Total Users</span>
            <Users className="w-5 h-5 text-sky-600" />
          </div>
          <p className="text-2xl font-black text-nuvicaNavy-900">{totalUsers}</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Patients</span>
            <UserCheck className="w-5 h-5 text-sky-600" />
          </div>
          <p className="text-2xl font-black text-nuvicaNavy-900">{patientCount}</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Hospital Admins</span>
            <Building2 className="w-5 h-5 text-sky-600" />
          </div>
          <p className="text-2xl font-black text-nuvicaNavy-900">{hospitalAdminCount}</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">System Admins</span>
            <ShieldCheck className="w-5 h-5 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-nuvicaNavy-900">{superAdminCount}</p>
        </div>
      </div>

      {/* FILTER & SEARCH SECTION */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Quick Role Pills */}
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'All Users', value: 'ALL' },
              { label: 'Patients', value: 'PATIENT' },
              { label: 'Hospital Admins', value: 'HOSPITAL_ADMIN' },
              { label: 'System Admins', value: 'ADMIN' },
            ].map((roleFilter) => (
              <button
                key={roleFilter.value}
                onClick={() => setSelectedRole(roleFilter.value)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all active:scale-95 ${
                  selectedRole === roleFilter.value
                    ? 'bg-nuvicaNavy-900 text-white shadow-md'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {roleFilter.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
      </div>

      {/* USER ACCOUNTS TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase font-black tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4">User Name</th>
                <th className="px-6 py-4">Email Address</th>
                <th className="px-6 py-4">Phone Number</th>
                <th className="px-6 py-4">Role Badge</th>
                <th className="px-6 py-4">Associated Hospital</th>
                <th className="px-6 py-4">Registration Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Loading registered user accounts...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    No user accounts match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className={`transition-colors ${
                      user.isBlocked ? 'bg-rose-50/35 hover:bg-rose-50/60' : 'hover:bg-sky-50/40'
                    }`}
                  >
                    <td className="px-6 py-4 font-extrabold text-nuvicaNavy-900 text-sm">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={user.isBlocked ? 'line-through text-slate-400' : ''}>
                          {user.name}
                        </span>
                        {user.isBlocked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-black uppercase tracking-wide">
                            <Ban className="w-2.5 h-2.5" />
                            Blocked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-700 font-bold">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{user.email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-semibold">
                      {user.phone ? (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span>{user.phone}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">Not provided</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {getRoleBadge(user.role)}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {user.hospital ? (
                        <div className="flex items-center gap-1 font-bold text-nuvicaNavy-900">
                          <Building2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span>{user.hospital.name}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">General Platform User</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-[11px]">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{new Date(user.createdAt).toLocaleDateString()}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                        {(user.role === 'SUPER_ADMIN' || user.role === 'OWNER_ADMIN') && (
                          <button
                            type="button"
                            onClick={() => {
                              setResetTargetUser({ id: user.id, name: user.name, email: user.email });
                              setPasswordModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 text-[11px] font-bold transition cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Reset Password</span>
                          </button>
                        )}

                        {user.role !== 'SUPER_ADMIN' && (
                          <>
                            <button
                              type="button"
                              disabled={togglingBlockId === user.id}
                              onClick={() => handleToggleBlock(user)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                                user.isBlocked
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80'
                              }`}
                            >
                              {user.isBlocked ? (
                                <>
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>{togglingBlockId === user.id ? 'Updating...' : 'Unblock'}</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3 h-3" />
                                  <span>{togglingBlockId === user.id ? 'Updating...' : 'Block'}</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTargetUser(user)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-[11px] font-bold transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Admin Modal */}
      {addAdminOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAddAdminOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-nuvicaNavy-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center">
                  <UserPlus className="w-4 h-4 text-sky-300" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">Add New System Admin</h3>
                  <p className="text-[11px] text-slate-300">Create a new Super Admin or Owner Admin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddAdminOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin} className="p-6 space-y-4">
              {addAdminError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addAdminError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="e.g. Tariqul Islam"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin Email *</label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="e.g. manager@cddoctors.online"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone (Optional)</label>
                  <input
                    type="text"
                    value={newAdminPhone}
                    onChange={(e) => setNewAdminPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <AdminDropdown
                  label="Admin Role *"
                  value={newAdminRole}
                  onChange={(val) => setNewAdminRole(val as 'SUPER_ADMIN' | 'OWNER_ADMIN')}
                  options={[
                    { value: 'SUPER_ADMIN', label: 'SUPER_ADMIN' },
                    { value: 'OWNER_ADMIN', label: 'OWNER_ADMIN' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Login Password *</label>
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus-within:border-sky-500 focus-within:bg-white">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full bg-transparent text-xs font-bold text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAddAdminOpen(false)}
                  disabled={addAdminLoading}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addAdminLoading}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-md shadow-sky-600/25 transition cursor-pointer disabled:opacity-60"
                >
                  {addAdminLoading ? 'Creating...' : 'Create Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change / Reset Password Modal */}
      <AdminChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => {
          setPasswordModalOpen(false);
          setResetTargetUser(null);
        }}
        targetUser={resetTargetUser}
        onSuccess={(msg) => setFeedback(msg)}
      />

      {/* Delete User Confirmation Modal */}
      {deleteTargetUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => !deletingUser && setDeleteTargetUser(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">Delete User Account</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete{' '}
                  <span className="font-black text-slate-900">{deleteTargetUser.name}</span>? This
                  action cannot be undone and removes their saved medicine schedules and vault items.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingUser}
                onClick={() => setDeleteTargetUser(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingUser}
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-600/25 transition cursor-pointer disabled:opacity-60"
              >
                {deletingUser ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
