import React from 'react';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const revalidate = 0;

export default async function AdminPatientsPage() {
  const session = await getSession();
  if (!session || !['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN'].includes(session.role)) {
    redirect('/admin/login');
  }

  const appointments = await db.appointment.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      hospital: { select: { name: true } },
      doctor: { select: { name: true } },
    },
  });

  // Aggregate unique patient records (never merge walk-ins with empty phone numbers)
  const patientMap = new Map<string, any>();

  for (const apt of appointments) {
    const cleanPhone = (apt.patientPhone || '').trim();
    const key = cleanPhone ? `phone:${cleanPhone}` : `walkin:${apt.id}`;

    if (!patientMap.has(key)) {
      patientMap.set(key, {
        id: key,
        name: apt.patientName,
        phone: cleanPhone,
        age: apt.patientAge,
        gender: apt.patientGender,
        totalAppointments: 1,
        lastHospital: apt.hospital?.name || apt.chamberName || '',
        lastDoctor: apt.doctor?.name || '',
        lastDate: apt.appointmentDate,
      });
    } else {
      const p = patientMap.get(key);
      p.totalAppointments += 1;
    }
  }

  const patients = Array.from(patientMap.values());

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">
      {/* Minimal Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-nuvicaNavy-950 tracking-tight">
          Patients
        </h1>
        <p className="text-xs text-slate-400 font-medium mt-0.5">
          {patients.length} patient records
        </p>
      </div>

      {/* Clean Single-Level Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3.5">Patient</th>
                <th className="px-5 py-3.5">Phone</th>
                <th className="px-5 py-3.5">Age / Gender</th>
                <th className="px-5 py-3.5">Visits</th>
                <th className="px-5 py-3.5">Last Visit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-xs text-slate-400 font-medium">
                    No patient records yet.
                  </td>
                </tr>
              ) : (
                patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900 text-xs sm:text-sm">
                      {p.name}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-700">
                      {p.phone ? (
                        p.phone
                      ) : (
                        <span className="text-slate-400">Walk-in</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 font-medium">
                      {p.age ? `${p.age} yrs` : '—'}
                      {p.gender ? ` • ${p.gender}` : ''}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-bold">
                        {p.totalAppointments}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-800">{p.lastDoctor || '—'}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {p.lastHospital ? `${p.lastHospital} • ` : ''}
                        {p.lastDate}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
