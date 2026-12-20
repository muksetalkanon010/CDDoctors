'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  MapPin, 
  Search, 
  Stethoscope, 
  Building2, 
  PhoneCall, 
  Video, 
  Ambulance, 
  ChevronRight, 
  HeartHandshake, 
  CheckCircle2, 
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Clock,
  Sparkles
} from 'lucide-react';
import DoctorCardItem from '@/components/DoctorCardItem';
import OfficialVerifiedBadge from '@/components/OfficialVerifiedBadge';
import { ALL_64_DISTRICTS, DistrictInfo, getDistrictSlug } from '@/lib/districtUtils';

interface DistrictDetailProps {
  district: DistrictInfo & { slug: string };
  initialDoctors: any[];
  initialHospitals: any[];
  telemedicineDoctors: any[];
}

export default function DistrictDetailClientView({
  district,
  initialDoctors,
  initialHospitals,
  telemedicineDoctors,
}: DistrictDetailProps) {
  const [activeTab, setActiveTab] = useState<'doctors' | 'hospitals' | 'emergency' | 'telemedicine'>('doctors');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [districtSwitcherOpen, setDistrictSwitcherOpen] = useState(false);
  const [switcherSearch, setSwitcherSearch] = useState('');

  // Extract unique specialties from doctors
  const specialties = useMemo(() => {
    const set = new Set<string>();
    initialDoctors.forEach((d) => {
      const spec = d.specialization || d.department?.nameBn;
      if (spec) set.add(spec);
    });
    return Array.from(set);
  }, [initialDoctors]);

  // Filter doctors
  const filteredDoctors = useMemo(() => {
    return initialDoctors.filter((doc) => {
      const name = (doc.name || '').toLowerCase();
      const spec = (doc.specialization || '').toLowerCase();
      const dept = (doc.department?.nameBn || '').toLowerCase();
      const query = searchQuery.toLowerCase().trim();

      const matchesQuery = !query || name.includes(query) || spec.includes(query) || dept.includes(query);
      const matchesSpecialty =
        selectedSpecialty === 'all' ||
        doc.specialization === selectedSpecialty ||
        doc.department?.nameBn === selectedSpecialty;

      return matchesQuery && matchesSpecialty;
    });
  }, [initialDoctors, searchQuery, selectedSpecialty]);

  // Filter hospitals
  const filteredHospitals = useMemo(() => {
    return initialHospitals.filter((hosp) => {
      const name = (hosp.name || '').toLowerCase();
      const addr = (hosp.address || '').toLowerCase();
      const query = searchQuery.toLowerCase().trim();
      return !query || name.includes(query) || addr.includes(query);
    });
  }, [initialHospitals, searchQuery]);

  // Filter 64 districts in switcher
  const filteredDistricts = useMemo(() => {
    const q = switcherSearch.toLowerCase().trim();
    if (!q) return ALL_64_DISTRICTS;
    return ALL_64_DISTRICTS.filter(
      (d) =>
        d.nameBn.includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.aliases.some((a) => a.toLowerCase().includes(q))
    );
  }, [switcherSearch]);

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20 font-bengali">
      {/* 1. Breadcrumb & District Hero Header */}
      <div className="bg-gradient-to-b from-sky-900 via-nuvicaNavy-900 to-nuvicaNavy-950 text-white pt-8 pb-14 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto relative z-10 space-y-4">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-sky-200/80 font-medium">
            <Link href="/" className="hover:text-white transition-colors">
              হোম
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-sky-400" />
            <Link href="/districts" className="hover:text-white transition-colors">
              জেলা ডিরেক্টরি
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-sky-300 font-bold">{district.nameBn}</span>
          </nav>

          {/* District Title & Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-bold mb-2">
                <MapPin className="w-3.5 h-3.5" />
                <span>{district.nameEn} District Healthcare Portal</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
                {district.nameBn} জেলার বিশেষজ্ঞ ডাক্তার ও হাসপাতাল
              </h1>
              <p className="text-sky-100/80 text-xs sm:text-sm max-w-2xl mt-1.5 font-medium leading-relaxed">
                {district.nameEn} ({district.nameBn}) এবং আশেপাশের এলাকার শীর্ষ বিশেষজ্ঞ চিকিৎসকদের চেম্বার শিডিউল, ভিজিট ফি, সরাসরি সিরিয়াল বুকিং ও হাসপাতাল তথ্য।
              </p>
            </div>

            {/* Change District Button */}
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => setDistrictSwitcherOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs backdrop-blur-md transition-all active:scale-95 shadow-xs"
              >
                <MapPin className="w-3.5 h-3.5 text-sky-400" />
                <span>অন্য জেলা পরিবর্তন করুন</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10">
              <div className="text-[11px] text-sky-200/80 font-medium">বিশেষজ্ঞ ডাক্তার</div>
              <div className="text-xl sm:text-2xl font-black text-white mt-0.5">{initialDoctors.length} জন</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10">
              <div className="text-[11px] text-sky-200/80 font-medium">হাসপাতাল ও ক্লিনিক</div>
              <div className="text-xl sm:text-2xl font-black text-white mt-0.5">{initialHospitals.length} টি</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10">
              <div className="text-[11px] text-sky-200/80 font-medium">অনলাইন টেলিমেডিসিন</div>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-0.5">২৪/৭ লাইভ</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10">
              <div className="text-[11px] text-sky-200/80 font-medium">জরুরি অ্যাম্বুলেন্স</div>
              <div className="text-xl sm:text-2xl font-black text-rose-300 mt-0.5">উপলব্ধ</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-200/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('doctors')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs transition-all whitespace-nowrap ${
              activeTab === 'doctors'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-sky-700 hover:bg-slate-50'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>বিশেষজ্ঞ ডাক্তার ({initialDoctors.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('hospitals')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs transition-all whitespace-nowrap ${
              activeTab === 'hospitals'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-sky-700 hover:bg-slate-50'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>হাসপাতাল ও ক্লিনিক ({initialHospitals.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('telemedicine')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs transition-all whitespace-nowrap ${
              activeTab === 'telemedicine'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-sky-700 hover:bg-slate-50'
            }`}
          >
            <Video className="w-4 h-4 text-emerald-500" />
            <span>টেলিমেডিসিন ভিডিও সেবা</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('emergency')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs transition-all whitespace-nowrap ${
              activeTab === 'emergency'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-sky-700 hover:bg-slate-50'
            }`}
          >
            <Ambulance className="w-4 h-4 text-rose-500" />
            <span>জরুরি সেবা ও অ্যাম্বুলেন্স</span>
          </button>
        </div>
      </div>

      {/* 3. Tab Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* TAB A: DOCTORS */}
        {activeTab === 'doctors' && (
          <div className="space-y-6">
            {/* Search & Specialty Filter */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative w-full sm:flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder={`${district.nameBn} জেলার ডাক্তার বা রোগ সার্চ করুন...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200/90 rounded-2xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {specialties.length > 0 && (
                <div className="w-full sm:w-auto">
                  <select
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                    className="w-full sm:w-56 px-3.5 py-2.5 bg-white border border-slate-200/90 rounded-2xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="all">সকল বিভাগ ({initialDoctors.length})</option>
                    {specialties.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Doctor Cards Grid */}
            {filteredDoctors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDoctors.map((doc) => (
                  <DoctorCardItem key={doc.id} doc={doc} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
                  <Stethoscope className="w-7 h-7" />
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="text-base font-bold text-slate-900">
                    {district.nameBn} জেলায় আরও বিশেষজ্ঞ চিকিৎসকদের অনবোর্ডিং চলছে
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    আপনার এলাকায় নতুন ডাক্তার যুক্ত হওয়া মাত্রই এই তালিকায় দেখা যাবে। ঘরে বসেই এখনই সরাসরি দেশের শীর্ষ বিশেষজ্ঞ চিকিৎসকের ভিডিও পরামর্শ নিতে টেলিমেডিসিন অপশন ব্যবহার করুন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('telemedicine')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs"
                >
                  <Video className="w-4 h-4" />
                  <span>অনলাইন টেলিমেডিসিন ডাক্তার দেখুন</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB B: HOSPITALS */}
        {activeTab === 'hospitals' && (
          <div className="space-y-6">
            {filteredHospitals.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredHospitals.map((hosp) => (
                  <Link
                    key={hosp.id}
                    href={`/hospitals/${hosp.slug || hosp.id}`}
                    className="group bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs hover:shadow-md transition-all space-y-3 block"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {hosp.hospitalType || 'হাসপাতাল'}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-black text-slate-900 group-hover:text-sky-700 transition-colors text-sm line-clamp-1">
                        {hosp.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1 line-clamp-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{hosp.address}</span>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">
                        ডাক্তার: {hosp._count?.doctors || 0} জন
                      </span>
                      <span className="text-sky-600 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                        <span>বিস্তারিত</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3">
                <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-900">
                  {district.nameBn} জেলার হাসপাতালসমূহ তালিকাভুক্ত করা হচ্ছে
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  আপনার হাসপাতাল বা ডায়াগনস্টিক সেন্টারটি CD Doctors-এ ফ্রিতে যুক্ত করতে আমাদের সাথে যোগাযোগ করুন।
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB C: TELEMEDICINE */}
        {activeTab === 'telemedicine' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden">
              <div className="max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-black">
                  <Video className="w-3.5 h-3.5" />
                  <span>ঘরে বসেই চিকিৎসা</span>
                </span>
                <h2 className="text-xl sm:text-2xl font-black">
                  {district.nameBn} জেলা থেকে সরাসরি ভিডিও কলে বিশেষজ্ঞ ডাক্তারের পরামর্শ নিন
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                  দূর-দূরান্তে যাতায়াতের ঝামেলা ছাড়াই ঘরে বসে দেশের শীর্ষ হাসপাতাল ও মেডিকেল কলেজের চিকিৎসকদের সাথে সরাসরি অডিও/ভিডিও কলে কথা বলুন এবং ডিজিটাল প্রেসক্রিপশন পান।
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {telemedicineDoctors.slice(0, 6).map((doc) => (
                <DoctorCardItem key={doc.id} doc={doc} />
              ))}
            </div>

            <div className="text-center pt-2">
              <Link
                href="/telemedicine"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm transition-all"
              >
                <span>সকল টেলিমেডিসিন বিশেষজ্ঞ দেখুন</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* TAB D: EMERGENCY & AMBULANCE */}
        {activeTab === 'emergency' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Ambulance className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">{district.nameBn} জেলা অ্যাম্বুলেন্স সেবা</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    জরুরি রোগী স্থানান্তরের জন্য সাধারণ ও আইসিইউ অ্যাম্বুলেন্স কল করুন।
                  </p>
                </div>
                <Link
                  href="/emergency"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>২৪/৭ অ্যাম্বুলেন্স নম্বর দেখুন</span>
                </Link>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">{district.nameBn} জরুরি রক্তদাতা খুঁজুন</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    A+, B+, AB+, O+ সহ সকল গ্রুপের স্বেচ্ছাসেবী রক্তদাতাদের সরাসরি মোবাইল নম্বর।
                  </p>
                </div>
                <Link
                  href="/blood"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs"
                >
                  <span>রক্তদাতার তালিকা দেখুন</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* 4. District SEO FAQ Accordion */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs space-y-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-600" />
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              {district.nameBn} জেলায় চিকিৎসাসেবা সম্পর্কে সাধারণ জিজ্ঞাসা (FAQ)
            </h2>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                ১. {district.nameBn} জেলার বিশেষজ্ঞ ডাক্তারের সিরিয়াল কীভাবে নেওয়া যায়?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                CD Doctors প্ল্যাটফর্মে আপনার প্রয়োজনীয় চিকিৎসকের নামের পাশে থাকা &quot;সিরিয়াল নিন&quot; বাটনে ক্লিক করে অনলাইনেই সহজে বুকিং করতে পারবেন। এছাড়াও সরাসরি ডাক্তারের চেম্বার ও হাসপাতালের হেল্পলাইন নম্বরে কল করে সিরিয়াল কনফার্ম করা যায়।
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                ২. {district.nameBn} জেলায় বিশেষজ্ঞ চিকিৎসকের ভিজিট ফি কেমন?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                চিকিৎসকের পদবি, অভিজ্ঞতা ও হাসপাতালের ধরন অনুযায়ী সাধারণত ৫০০ টাকা থেকে ১৫০০ টাকার মধ্যে ভিজিট ফি হয়ে থাকে। প্রতিটি ডাক্তারের প্রোফাইলে ভিজিট ফি স্পষ্ট উল্লেখ করা আছে।
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                ৩. {district.nameBn} জেলায় কি অনলাইন ভিডিও পরামর্শ পাওয়া যায়?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                হ্যাঁ! CD Doctors টেলিমেডিসিন সেবার মাধ্যমে আপনি ঘরে বসেই সরাসরি ভিডিও কলে দেশের শীর্ষ স্পেশালিস্ট ডাক্তারদের প্রেসক্রিপশন ও চিকিৎসা পরামর্শ গ্রহণ করতে পারেন।
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* 5. District Switcher Modal */}
      {districtSwitcherOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-black text-slate-900 text-base">অন্যান্য জেলা নির্বাচন করুন</h3>
                <p className="text-xs text-slate-500 mt-0.5">বাংলাদেশের ৬৪ জেলার যেকোনো একটি নির্বাচন করুন</p>
              </div>
              <button
                type="button"
                onClick={() => setDistrictSwitcherOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="জেলার নাম খুঁজুন (যেমন: ঢাকা, চট্টগ্রাম, সিলেট, খুলনা)..."
                  value={switcherSearch}
                  onChange={(e) => setSwitcherSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {filteredDistricts.map((d) => {
                const dSlug = getDistrictSlug(d.nameEn);
                const isCurrent = dSlug === district.slug;
                return (
                  <Link
                    key={d.nameEn}
                    href={`/districts/${dSlug}`}
                    onClick={() => setDistrictSwitcherOpen(false)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      isCurrent
                        ? 'bg-sky-50 border-sky-400 text-sky-900 font-black'
                        : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">{d.nameBn}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{d.nameEn}</div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
