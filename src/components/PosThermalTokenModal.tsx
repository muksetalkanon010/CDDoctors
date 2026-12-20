'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, FileText } from 'lucide-react';
import QRCode from 'qrcode';

interface PosThermalTokenModalProps {
  token: {
    serialNumber: number | string;
    appointmentCode?: string;
    patientName: string;
    patientPhone?: string;
    patientAge?: number | string;
    patientGender?: string;
    appointmentDate: string;
    timeSlot?: string;
    estimatedTime?: string;
    chamberName?: string;
    chamberRoom?: string;
    fee?: number | string;
    createdAt?: string | Date;
    isWalkIn?: boolean;
  };
  doctor: {
    name: string;
    specialization?: string;
    degrees?: string;
    consultationFee?: number | string;
    chamberRoom?: string;
    chamberAddress?: string;
    hospitalName?: string;
    hospitalAddress?: string;
    hospital?: { name: string; address?: string } | string;
    schedules?: Array<{ chamberName?: string; chamberAddress?: string }>;
  };
  hospital?: {
    name?: string;
    address?: string;
    phone?: string;
  };
  onClose: () => void;
  autoPrint?: boolean;
}

function toBanglaDigits(str: string | number | null | undefined): string {
  if (!str && str !== 0) return '';
  return str.toString().replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[parseInt(d, 10)]);
}

// Formats serial as 01, 02, 03... strictly in Bangla digits without # hashtag
function formatSerialBangla(serial: number | string | null | undefined): string {
  if (serial === null || serial === undefined || serial === '') return '০১';
  const cleanStr = serial.toString().replace(/[^0-9]/g, '');
  const num = parseInt(cleanStr, 10);
  if (isNaN(num)) return toBanglaDigits(serial);
  const padded = num < 10 ? `0${num}` : `${num}`;
  return toBanglaDigits(padded);
}

function formatDisplayDateEn(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const cleanDate = dateStr.split('T')[0];
    const parts = cleanDate.split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      const monthNamesEn = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
      ];
      const mIdx = parseInt(month, 10) - 1;
      const monthName = monthNamesEn[mIdx] || month;
      return `${parseInt(day, 10)} ${monthName}, ${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

function formatBookingTimeEn(createdAt?: string | Date, fallbackTime?: string): string {
  if (createdAt) {
    try {
      const d = new Date(createdAt);
      if (!isNaN(d.getTime())) {
        let hours = d.getHours();
        const minutes = d.getMinutes();
        const isPm = hours >= 12;
        hours = hours % 12;
        if (hours === 0) hours = 12;
        const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} ${isPm ? 'PM' : 'AM'}`;
        return timeStr;
      }
    } catch {
      // ignore
    }
  }
  return fallbackTime || '';
}

function isRoomString(str?: string): boolean {
  if (!str) return false;
  return /^(রুম|room|chamber\s*#|room\s*#)\s*[\d০-৯a-z]+/i.test(str.trim());
}

function cleanRoomNumber(room?: string): string {
  if (!room) return '';
  const cleaned = room.replace(/^(রুম\s*নং|রুম\s*নম্বর|রুম|Room\s*No\.?|Room)\s*:?\s*/i, '').trim();
  return cleaned ? `Room: ${cleaned}` : '';
}

function getHospitalAndChamber(doctor: any, token: any, hospitalProp?: any): { 
  venueName: string; 
  roomFormatted: string; 
} {
  let venueName = '';

  // 1. Explicit hospital prop
  if (hospitalProp?.name) {
    venueName = hospitalProp.name.trim();
  }

  // 2. Doctor attached hospital
  if (!venueName && doctor?.hospital) {
    if (typeof doctor.hospital === 'string' && doctor.hospital.trim()) {
      venueName = doctor.hospital.trim();
    } else if (doctor.hospital.name && doctor.hospital.name.trim()) {
      venueName = doctor.hospital.name.trim();
    }
  }

  if (!venueName && doctor?.hospitalName) {
    venueName = doctor.hospitalName.trim();
  }

  // 3. Doctor Chamber Address
  if (!venueName && doctor?.chamberAddress && doctor.chamberAddress.trim()) {
    venueName = doctor.chamberAddress.trim();
  }

  // 4. Schedule Chamber Name
  if (!venueName && doctor?.schedules && doctor.schedules.length > 0 && doctor.schedules[0].chamberName) {
    venueName = doctor.schedules[0].chamberName.trim();
  }

  // 5. Token Chamber Name (if not a raw room string)
  if (!venueName && token?.chamberName && !isRoomString(token.chamberName) && token.chamberName !== 'চেম্বার কাউন্টার' && token.chamberName !== 'চেম্বার') {
    venueName = token.chamberName.trim();
  }

  if (!venueName) {
    venueName = 'CD Doctors Chamber';
  }

  // Extract Room
  let rawRoom = doctor?.chamberRoom || token?.chamberRoom || '';
  if (!rawRoom && isRoomString(token?.chamberName)) {
    rawRoom = token.chamberName;
  }

  const roomFormatted = cleanRoomNumber(rawRoom);

  return { venueName, roomFormatted };
}

/**
 * 🎯 The Clean, Minimal & Simplified Ticket Pass Card
 * - Everything in clean English
 * - Serial number (e.g. 02) strictly in Bangla digits
 * - Bottom instruction strictly in Bangla
 * - Hospital name without "হাসপাতাল:" prefix
 * - Room number prominently visible without truncation
 */
function TokenPassCard({
  token,
  doctor,
  hospital,
}: {
  token: PosThermalTokenModalProps['token'];
  doctor: PosThermalTokenModalProps['doctor'];
  hospital?: PosThermalTokenModalProps['hospital'];
}) {
  const feeAmount = token.fee ?? doctor.consultationFee;
  const bookingTimeStr = formatBookingTimeEn(token.createdAt, token.estimatedTime || token.timeSlot);
  const bookingDateStr = token.createdAt 
    ? formatDisplayDateEn(new Date(token.createdAt).toISOString().split('T')[0]) 
    : formatDisplayDateEn(token.appointmentDate);

  const { venueName, roomFormatted } = getHospitalAndChamber(doctor, token, hospital);
  const serialFormatted = formatSerialBangla(token.serialNumber);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!token.appointmentCode) {
      setQrDataUrl('');
      return;
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cddoctors.online';
    const trackUrl = `${origin}/track/${encodeURIComponent(token.appointmentCode)}`;
    QRCode.toDataURL(trackUrl, {
      width: 192,
      margin: 0,
      errorCorrectionLevel: 'M',
      color: { dark: '#000000', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [token.appointmentCode]);

  return (
    <div className="bg-white rounded-2xl border border-slate-300 p-3.5 shadow-xs font-sans text-slate-900 select-none">
      
      {/* 1. TOP HEADER: Venue Name & Room on LEFT, CD DOCTORS on RIGHT */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
        {/* Left: Venue Name without "হাসপাতাল:" prefix + Clear Room Number */}
        <div className="min-w-0 flex-1">
          <div className="text-slate-950 font-black text-[13px] sm:text-[13.5px] leading-snug">
            {venueName}
          </div>
          {roomFormatted && (
            <div className="text-[11px] font-bold text-slate-950 leading-tight mt-0.5">
              {roomFormatted}
            </div>
          )}
        </div>

        {/* Right: CD Doctors Logo & Brand Name */}
        <div className="flex items-center gap-0.5 shrink-0">
          <img
            src="/logo.png"
            alt="CD Doctors"
            className="w-5 h-5 object-contain shrink-0 -mr-0.5"
          />
          <span className="text-[11px] font-extrabold text-slate-900 tracking-tight leading-none">
            CD Doctors
          </span>
        </div>
      </div>

      {/* 2. MAIN HORIZONTAL BODY */}
      <div className="grid grid-cols-12 gap-3 items-center pt-2.5">
        
        {/* LEFT SIDE: Doctor Name, Specialization & Patient Details (8 cols) */}
        <div className="col-span-8 space-y-2 pr-2.5 border-r border-dashed border-slate-300">
          
          {/* Doctor Name & Specialization */}
          <div>
            <h4 className="text-[14px] sm:text-[15px] font-black text-slate-950 leading-tight">
              {doctor.name}
            </h4>
            {doctor.specialization && (
              <p className="text-[11px] text-slate-600 font-medium leading-tight pt-0.5">
                {doctor.specialization}
              </p>
            )}
          </div>

          {/* Compact Key-Value Details Grid in English */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs pt-1 border-t border-slate-100">
            <div>
              <span className="text-slate-500 text-[10px] font-medium block">Name:</span>
              <span className="font-bold text-slate-950 text-[11.5px] truncate block">
                {token.patientName}
              </span>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] font-medium block">Phone:</span>
              <span className="font-bold text-slate-800 font-mono text-[11px] block">
                {token.patientPhone && token.patientPhone !== 'N/A' ? token.patientPhone : 'N/A'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] font-medium block">Date:</span>
              <span className="font-bold text-slate-900 text-[11px] block">
                {formatDisplayDateEn(token.appointmentDate)}
              </span>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] font-medium block">Fee:</span>
              <span className="font-bold text-slate-950 text-[11.5px] block">
                {feeAmount !== undefined && feeAmount !== null 
                  ? `৳ ${Number(feeAmount).toLocaleString('en-US')}` 
                  : 'Standard'}
              </span>
            </div>

            <div className="col-span-2 pt-1 border-t border-slate-100 flex items-baseline gap-1 text-[10.5px]">
              <span className="text-slate-500 font-medium shrink-0">Time:</span>
              <span className="font-bold text-slate-900">
                {bookingTimeStr ? `${bookingTimeStr}, ` : ''}{bookingDateStr}
              </span>
            </div>
          </div>

          {/* Instruction (Strictly in Bangla as requested) */}
          <div className="pt-1 border-t border-slate-100 text-[10px] text-slate-700 font-medium leading-tight">
            <strong className="text-slate-950 font-bold">নির্দেশনা:</strong> সিরিয়াল অনুযায়ী অপেক্ষা করুন ও ডাকার সময় চেম্বারে উপস্থিত থাকুন।
          </div>

        </div>

        {/* RIGHT SIDE: Standout Serial Number & Scannable QR Code (4 cols) */}
        <div className="col-span-4 self-stretch flex flex-col items-center justify-between text-center py-0.5">
          <div className="flex flex-col items-center space-y-0.5">
            <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-widest leading-none">
              SERIAL NO
            </span>

            {/* Bangla Serial (01, 02, 03...) */}
            <div className="text-[52px] sm:text-[58px] font-black text-slate-950 tracking-tight font-sans leading-none pt-1">
              {serialFormatted}
            </div>
          </div>

          {qrDataUrl && (
            <div className="flex flex-col items-center gap-1 pt-1">
              <img
                src={qrDataUrl}
                alt="Scan to Track Serial"
                className="w-24 h-24 block mx-auto"
                style={{ imageRendering: 'pixelated' }}
              />
              <span className="text-[9px] font-semibold text-slate-600 leading-none">
                Scan to Track
              </span>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

export default function PosThermalTokenModal({
  token,
  doctor,
  hospital,
  onClose,
  autoPrint = false,
}: PosThermalTokenModalProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (autoPrint && isMounted) {
      const timer = setTimeout(() => {
        window.print();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [autoPrint, isMounted]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. SCREEN MODAL DIALOG (PREVIEW & ACTION BUTTONS)                         */}
      {/* ========================================================================= */}
      <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:hidden animate-in fade-in duration-150 overflow-y-auto">
        <div className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-5 shadow-2xl space-y-3.5 border border-slate-100 my-auto font-sans">
          
          {/* Top Modal Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-bold text-slate-800 tracking-tight">
                Serial Token Slip
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* Clean Token Pass (Preview) */}
          <TokenPassCard token={token} doctor={doctor} hospital={hospital} />

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-black active:scale-95 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Slip</span>
            </button>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. DEDICATED PRINT PORTAL (ISOLATED DIRECTLY ON BODY TO PREVENT 3 PAGES)  */}
      {/* ========================================================================= */}
      {isMounted && typeof document !== 'undefined' && createPortal(
        <div id="pos-thermal-print-area" className="print-sheet-root">
          <TokenPassCard token={token} doctor={doctor} hospital={hospital} />
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* 3. ROCK-SOLID PRINT STYLES (TOTAL: EXACTLY 1 SHEET OF PAPER)               */}
      {/* ========================================================================= */}
      <style jsx global>{`
        /* Hide dedicated print portal on screen */
        #pos-thermal-print-area {
          display: none !important;
        }

        @media print {
          @page {
            size: auto;
            margin: 3mm !important;
          }

          /* Hide everything in the Next.js app to remove all page height */
          body > *:not(#pos-thermal-print-area) {
            display: none !important;
            height: 0 !important;
            max-height: 0 !important;
            overflow: hidden !important;
          }

          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #0f172a !important;
            height: auto !important;
            min-height: auto !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Display ONLY the compact pass card */
          #pos-thermal-print-area,
          #pos-thermal-print-area * {
            visibility: visible !important;
          }

          #pos-thermal-print-area {
            display: block !important;
            position: static !important;
            width: 100% !important;
            max-width: 105mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
            box-shadow: none !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>
    </>
  );
}
