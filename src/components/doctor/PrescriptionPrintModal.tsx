'use client';

import React, { useState } from 'react';
import { Printer, X, FileText } from 'lucide-react';

interface ActiveChamberInfo {
  id?: string;
  name?: string;
  address?: string;
  phone?: string;
  room?: string;
  timeLine?: string;
  closedLine?: string;
}

interface PrescriptionPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  doctor: any;
  activeChamber?: ActiveChamberInfo | null;
  prescription: {
    prescriptionCode?: string;
    patientName: string;
    patientPhone: string;
    patientAge?: number | string;
    patientGender?: string;
    patientWeight?: string;
    bp?: string;
    pulse?: string;
    temperature?: string;
    bloodSugar?: string;
    chiefComplaints?: string[] | string;
    clinicalFindings?: string;
    diagnosis?: string;
    investigations?: string[] | string;
    medicines: Array<{
      brandName: string;
      genericName?: string;
      form?: string;
      strength?: string;
      dosage?: string;
      duration?: string;
      instruction?: string;
    }>;
    advice?: string[] | string;
    nextVisit?: string;
    createdAt?: string;
  };
}

function toBanglaDigits(str: string | number | null | undefined): string {
  if (!str && str !== 0) return '';
  return str.toString().replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[parseInt(d, 10)]);
}

function formatNumericDate(dateStr?: string): string {
  const d = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatFormPrefix(form?: string): string {
  if (!form) return '';
  const f = form.trim().toLowerCase();
  if (f.includes('tab')) return 'TAB.';
  if (f.includes('cap')) return 'CAP.';
  if (f.includes('syr') || f.includes('susp')) return 'SYR.';
  if (f.includes('inj')) return 'INJ.';
  if (f.includes('drop')) return 'DROP';
  if (f.includes('oint') || f.includes('cream') || f.includes('gel')) return f.toUpperCase();
  return form.toUpperCase();
}

function formatScheduleSummary(schedules?: any[]): { timeLine: string; closedLine: string } {
  if (!Array.isArray(schedules) || schedules.length === 0) {
    return {
      timeLine: 'বিকাল ৫টা হতে রাত ১০টা',
      closedLine: 'শুক্রবার বন্ধ',
    };
  }
  const dayNamesBn: Record<number, string> = {
    6: 'শনিবার',
    0: 'রবিবার',
    1: 'সোমবার',
    2: 'মঙ্গলবার',
    3: 'বুধবার',
    4: 'বৃহস্পতিবার',
    5: 'শুক্রবার',
  };
  const activeDays = new Set(schedules.map((s) => Number(s.dayOfWeek)));
  const allDays = [6, 0, 1, 2, 3, 4, 5];
  const closedDays = allDays.filter((d) => !activeDays.has(d)).map((d) => dayNamesBn[d]);
  const first = schedules[0];
  const timeStr =
    first?.startTime && first?.endTime
      ? `${toBanglaDigits(first.startTime)} - ${toBanglaDigits(first.endTime)}`
      : 'বিকাল ৫টা হতে রাত ১০টা';

  return {
    timeLine: timeStr,
    closedLine: closedDays.length > 0 && closedDays.length <= 2 ? `${closedDays.join(', ')} বন্ধ` : '',
  };
}

export default function PrescriptionPrintModal({
  isOpen,
  onClose,
  doctor,
  activeChamber,
  prescription,
}: PrescriptionPrintModalProps) {
  const [printOnPreprintedPad, setPrintOnPreprintedPad] = useState(false);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const parseList = (item?: any): string[] => {
    if (!item) return [];
    if (Array.isArray(item)) return item.filter(Boolean);
    if (typeof item === 'string') {
      try {
        const parsed = JSON.parse(item);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      } catch {}
      return item
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  };

  const diagnosisList = parseList(prescription.diagnosis);
  const complaintsList = parseList(prescription.chiefComplaints);
  const investigationsList = parseList(prescription.investigations);
  const adviceList = parseList(prescription.advice);

  // Build On Examinations bullet items cleanly
  const examItems: string[] = [];
  if (prescription.bp) examItems.push(`BP - ${prescription.bp} mmHg`);
  if (prescription.pulse) examItems.push(`Pulse - ${prescription.pulse} bpm`);
  if (prescription.temperature) examItems.push(`Temp - ${prescription.temperature}`);
  if (prescription.bloodSugar) examItems.push(`RBS - ${prescription.bloodSugar}`);
  if (prescription.patientWeight) examItems.push(`Weight - ${prescription.patientWeight} kg`);
  if (prescription.clinicalFindings) {
    prescription.clinicalFindings
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => examItems.push(line));
  }

  const venueName =
    activeChamber?.name ||
    doctor?.hospital?.name ||
    doctor?.chamberAddress ||
    doctor?.schedules?.[0]?.chamberName ||
    'CD Doctors Chamber';
  const venueAddress =
    activeChamber?.address || doctor?.hospital?.address || doctor?.chamberAddress || '';
  const hotline = activeChamber?.phone || doctor?.hospital?.phone || doctor?.phone || '';
  const defaultScheduleSummary = formatScheduleSummary(doctor?.schedules);
  const timeLine = activeChamber?.timeLine || defaultScheduleSummary.timeLine;
  const closedLine = activeChamber?.closedLine ?? defaultScheduleSummary.closedLine;

  const genderLabel =
    prescription.patientGender === 'MALE' || prescription.patientGender === 'Male'
      ? 'Male'
      : prescription.patientGender === 'FEMALE' || prescription.patientGender === 'Female'
      ? 'Female'
      : prescription.patientGender || '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto print:border-none print:shadow-none print:w-full print:max-w-none print:m-0 print:rounded-none">
        {/* Top Control Bar (Hidden on print) */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-wide">প্রেসক্রিপশন প্রিন্ট ও প্রিভিউ</h2>
              <p className="text-[11px] text-slate-400 font-mono">
                {prescription.prescriptionCode || 'RX-DRAFT'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 cursor-pointer border border-slate-700 text-xs font-semibold select-none">
              <input
                type="checkbox"
                checked={printOnPreprintedPad}
                onChange={(e) => setPrintOnPreprintedPad(e.target.checked)}
                className="w-4 h-4 rounded text-sky-600 focus:ring-0 cursor-pointer accent-sky-500"
              />
              <span>নিজস্ব প্যাডে প্রিন্ট (হেডার লুকান)</span>
            </label>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md active:scale-95 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট করুন (A4)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* A4 REFERENCE PRESCRIPTION PAD SHEET                                       */}
        {/* ========================================================================= */}
        <div
          className="print-sheet-root bg-white text-slate-900 p-6 sm:p-9 min-h-[1000px] flex flex-col justify-between print:p-6 print:min-h-[273mm]"
          style={{ fontFamily: "var(--font-shurjo), 'Kalpurush', 'SolaimanLipi', var(--font-noto-sans-bengali), sans-serif" }}
        >
          <div>
            {/* 1. BILINGUAL DOCTOR PAD HEADER */}
            {!printOnPreprintedPad ? (
              <header className="pb-3.5 mb-2 flex flex-col sm:flex-row justify-between items-start gap-4">
                {/* Left Side: Bangla Credentials */}
                <div className="space-y-0.5 max-w-[52%]">
                  <h1 className="text-[18px] sm:text-[20px] font-black text-slate-900 leading-snug">
                    {doctor?.name || 'ডাক্তার'}
                  </h1>
                  <p className="text-[11.5px] font-semibold text-slate-700 leading-snug">
                    {doctor?.degreesBn || doctor?.degrees || ''}
                  </p>
                  <p className="text-[11.5px] font-bold text-rose-700 leading-snug">
                    {doctor?.specialization || ''}
                  </p>
                  <p className="text-[11.5px] font-semibold text-emerald-700 leading-snug">
                    {doctor?.designationBn || venueName}
                  </p>
                  {doctor?.bmdcNumber && (
                    <p className="text-[11px] font-semibold text-slate-700">
                      বিএমডিসি রেজি: নং-{toBanglaDigits(doctor.bmdcNumber)}
                    </p>
                  )}
                </div>

                {/* Right Side: English / Clean Alignment */}
                <div className="sm:text-right space-y-0.5 max-w-[48%] ml-auto">
                  <div className="text-[17px] sm:text-[19px] font-black text-slate-900 leading-snug">
                    {doctor?.nameEn || doctor?.name || 'Doctor'}
                  </div>
                  <p className="text-[11.5px] font-semibold text-slate-700 leading-snug">
                    {doctor?.degrees || doctor?.degreesBn || ''}
                  </p>
                  <p className="text-[11.5px] font-bold text-rose-700 leading-snug">
                    {doctor?.specializationEn || doctor?.specialization || ''}
                  </p>
                  <p className="text-[11.5px] font-semibold text-emerald-700 leading-snug">
                    {doctor?.designationEn || doctor?.designationBn || venueName}
                  </p>
                  {doctor?.bmdcNumber && (
                    <p className="text-[11px] font-semibold text-slate-700">
                      BMDC Reg. No.-{doctor.bmdcNumber}
                    </p>
                  )}
                </div>
              </header>
            ) : (
              <div className="h-32 border-b border-dashed border-slate-200 mb-3 flex items-center justify-center text-xs text-slate-400 print:text-transparent print:border-transparent">
                (ডাক্তারের প্রি-প্রিন্টেড প্যাডের জন্য ফাঁকা অংশ)
              </div>
            )}

            {/* 2. HORIZONTAL PATIENT INFO STRIP */}
            <div className="border-y border-slate-500 py-1.5 px-1 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11.5px] text-slate-900">
              <div className="flex items-center gap-4 min-w-0">
                <div>
                  <span className="text-slate-600">Name : </span>
                  <span className="font-bold">{prescription.patientName}</span>
                </div>
                {prescription.prescriptionCode && (
                  <div className="text-slate-700">
                    <span>ID: </span>
                    <span className="font-semibold">{prescription.prescriptionCode}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 shrink-0">
                {genderLabel && (
                  <div>
                    <span className="text-slate-600">Sex : </span>
                    <span className="font-semibold">{genderLabel}</span>
                  </div>
                )}
                {prescription.patientAge && (
                  <div>
                    <span className="text-slate-600">Age : </span>
                    <span className="font-semibold">{prescription.patientAge}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-600">Date : </span>
                  <span className="font-semibold">{formatNumericDate(prescription.createdAt)}</span>
                </div>
              </div>
            </div>

            {/* 3. TWO-COLUMN PRESCRIPTION BODY */}
            <div className="grid grid-cols-12 min-h-[580px]">
              {/* LEFT CLINICAL COLUMN (32%) */}
              <div className="col-span-4 border-r border-slate-300 pr-4 space-y-5 text-[11.5px] text-slate-800">
                {/* Diagnosis */}
                {diagnosisList.length > 0 && (
                  <div>
                    <h3 className="font-bold text-slate-950 text-[12px] mb-1">Diagnosis</h3>
                    <ul className="list-disc pl-4 space-y-0.5 leading-snug">
                      {diagnosisList.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Chief Complain */}
                {complaintsList.length > 0 && (
                  <div>
                    <h3 className="font-bold text-slate-950 text-[12px] mb-1">Chief Complain</h3>
                    <ul className="list-disc pl-4 space-y-0.5 leading-snug">
                      {complaintsList.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* On Examinations */}
                {examItems.length > 0 && (
                  <div>
                    <h3 className="font-bold text-slate-950 text-[12px] mb-1">On Examinations</h3>
                    <ul className="list-disc pl-4 space-y-0.5 leading-snug">
                      {examItems.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Investigation */}
                {investigationsList.length > 0 && (
                  <div>
                    <h3 className="font-bold text-slate-950 text-[12px] mb-1">Investigation</h3>
                    <ul className="list-disc pl-4 space-y-0.5 leading-snug">
                      {investigationsList.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* RIGHT RX COLUMN (68%) */}
              <div className="col-span-8 pl-5 flex flex-col justify-between">
                <div className="space-y-5">
                  <div>
                    <div className="text-[13px] font-semibold text-slate-600 mb-2.5">Rx,</div>

                    <div className="space-y-3">
                      {prescription.medicines.map((med, index) => {
                        const prefix = formatFormPrefix(med.form);
                        const title = `${prefix ? `${prefix} ` : ''}${med.brandName}${
                          med.strength ? ` ${med.strength}` : ''
                        }`.toUpperCase();

                        return (
                          <div key={index} className="space-y-0.5">
                            <div className="text-[12.5px] font-bold text-slate-900">
                              {index + 1}. {title}
                            </div>
                            <div className="pl-5 flex items-center gap-2 text-[11.5px] text-slate-800">
                              <span className="shrink-0 font-medium">
                                {med.dosage || '১ + ০ + ১'}
                              </span>
                              <span className="flex-1 border-b border-dotted border-slate-400" />
                              <span className="shrink-0">
                                {med.instruction || 'খাওয়ার পরে'}
                              </span>
                              <span className="flex-1 border-b border-dotted border-slate-400" />
                              <span className="shrink-0 font-medium">
                                {med.duration || ''}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Advices */}
                  {adviceList.length > 0 && (
                    <div className="pt-2">
                      <h4 className="font-bold text-[12.5px] text-slate-950 mb-1">Advices</h4>
                      <ol className="list-decimal pl-5 space-y-0.5 text-[11.5px] text-slate-800 leading-snug">
                        {adviceList.map((adv, idx) => (
                          <li key={idx}>{adv}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                {/* Signature Area */}
                <div className="pt-12 pb-4 flex justify-end">
                  <div className="w-44 text-center">
                    <div className="border-b border-dotted border-slate-500 mb-1" />
                    <span className="text-[11px] font-semibold text-slate-700">Signature</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. BOTTOM FOLLOW-UP & CHAMBER FOOTER */}
          <footer className="pt-4 mt-4">
            <div className="text-right text-[11px] text-slate-800 pb-1.5">
              (পরবর্তী সাক্ষাত:{' '}
              {prescription.nextVisit ? (
                <span className="font-bold">{prescription.nextVisit}</span>
              ) : (
                <span>...................... দিন/সপ্তাহ/মাস</span>
              )}{' '}
              পর। দূরের রোগীরা অবশ্যই ফোনে যোগাযোগ করে আসবেন।)
            </div>

            {!printOnPreprintedPad && (
              <div className="border-t-2 border-slate-800 pt-2.5 flex flex-col sm:flex-row justify-between items-start gap-4 text-[11px]">
                {/* Left: Chamber Info */}
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800">চেম্বার :</div>
                  <div className="text-[14px] font-black text-slate-950 leading-tight">
                    {venueName}
                  </div>
                  {venueAddress && (
                    <div className="text-slate-700 font-medium">{venueAddress}</div>
                  )}
                  {hotline && (
                    <div className="font-bold text-slate-900">
                      সিরিয়ালের জন্য হটলাইন : {toBanglaDigits(hotline)}
                    </div>
                  )}
                </div>

                {/* Right: Visiting Hours */}
                <div className="sm:text-right space-y-0.5 ml-auto">
                  <div className="font-black text-[12px] text-slate-900">রোগী দেখার সময় :</div>
                  <div className="text-sky-700 font-bold">প্রতিদিন</div>
                  <div className="font-bold text-slate-900">{timeLine}</div>
                  {closedLine && (
                    <div className="font-bold text-rose-600">{closedLine}</div>
                  )}
                </div>
              </div>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
