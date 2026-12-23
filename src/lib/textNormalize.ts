import { ALL_64_DISTRICTS } from '@/lib/districtUtils';

/**
 * Normalize Bengali & English text for reliable substring/equality matching
 * (handles decomposed য+় vs precomposed য়, ড+় vs ড়, ঢ+় vs ঢ়).
 */
export function normText(s: string | null | undefined): string {
  return (s || '')
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .toLowerCase()
    .trim();
}

export function getDistrictKeywords(distLabel: string): string[] {
  const clean = distLabel.replace(' জেলা', '').trim();
  const nClean = normText(clean);
  const meta = ALL_64_DISTRICTS.find(
    (d) =>
      normText(d.nameBn) === nClean ||
      normText(d.nameEn) === nClean ||
      d.aliases.some((a) => normText(a) === nClean)
  );
  if (meta) {
    return Array.from(
      new Set([nClean, normText(meta.nameBn), normText(meta.nameEn), ...meta.aliases.map(normText)])
    );
  }
  return [nClean];
}

const DIVISION_KEYWORDS_RAW: Record<string, string[]> = {
  'খুলনা': ['khulna', 'খুলনা', 'chuadanga', 'চুয়াডাঙ্গা', 'kushtia', 'কুষ্টিয়া', 'jashore', 'jessore', 'যশোর', 'jhenaidah', 'ঝিনাইদহ', 'meherpur', 'মেহেরপুর', 'magura', 'মাগুরা', 'narail', 'নড়াইল', 'satkhira', 'সাতক্ষীরা', 'bagerhat', 'বাগেরহাট'],
  'ঢাকা': ['dhaka', 'ঢাকা', 'dacca', 'gazipur', 'গাজীপুর', 'narayanganj', 'নারায়ণগঞ্জ', 'tangail', 'টাঙ্গাইল', 'faridpur', 'ফরিদপুর', 'manikganj', 'মানিকগঞ্জ', 'munshiganj', 'মুন্সীগঞ্জ', 'narsingdi', 'নরসিংদী', 'kishoreganj', 'কিশোরগঞ্জ', 'gopalganj', 'গোপালগঞ্জ', 'madaripur', 'মাদারীপুর', 'rajbari', 'রাজবাড়ী', 'shariatpur', 'শরীয়তপুর'],
  'চট্টগ্রাম': ['chattogram', 'chittagong', 'ctg', 'চট্টগ্রাম', 'coxs bazar', 'কক্সবাজার', 'cumilla', 'comilla', 'কুমিল্লা', 'feni', 'ফেনী', 'noakhali', 'নোয়াখালী', 'brahmanbaria', 'ব্রাহ্মণবাড়িয়া', 'chandpur', 'চাঁদপুর', 'lakshmipur', 'লক্ষ্মীপুর', 'rangamati', 'রাঙ্গামাটি', 'bandarban', 'বান্দরবান', 'khagrachhari', 'খাগড়াছড়ি'],
  'রাজশাহী': ['rajshahi', 'রাজশাহী', 'bogura', 'bogra', 'বগুড়া', 'pabna', 'পাবনা', 'sirajganj', 'সিরাজগঞ্জ', 'natore', 'নাটোর', 'naogaon', 'নওগাঁ', 'chapainawabganj', 'চাঁপাইনবাবগঞ্জ', 'joypurhat', 'জয়পুরহাট'],
  'বরিশাল': ['barishal', 'barisal', 'বরিশাল', 'bhola', 'ভোলা', 'patuakhali', 'পটুয়াখালী', 'pirojpur', 'পিরোজপুর', 'jhalokati', 'ঝালকাঠি', 'barguna', 'বরগুনা'],
  'সিলেট': ['sylhet', 'সিলেট', 'moulvibazar', 'মৌলভীবাজার', 'habiganj', 'হবিগঞ্জ', 'sunamganj', 'সুনামগঞ্জ'],
  'রংপুর': ['rangpur', 'রংপুর', 'dinajpur', 'দিনাজপুর', 'gaibandha', 'গাইবান্ধা', 'kurigram', 'কুড়িগ্রাম', 'lalmonirhat', 'লালমনিরহাট', 'nilphamari', 'নীলফামারী', 'panchagarh', 'পঞ্চগড়', 'thakurgaon', 'ঠাকুরগাঁও'],
  'ময়মনসিংহ': ['mymensingh', 'ময়মনসিংহ', 'jamalpur', 'জামালপুর', 'netrokona', 'নেত্রকোণা', 'sherpur', 'শেরপুর'],
};

export function getDivisionKeywords(divLabel: string): string[] {
  const nDiv = normText(divLabel);
  for (const [key, vals] of Object.entries(DIVISION_KEYWORDS_RAW)) {
    if (normText(key) === nDiv) {
      return vals.map(normText);
    }
  }
  return [nDiv];
}

/**
 * Expand keywords into both precomposed (য়/ড়/ঢ়) and decomposed (য+়/ড+়/ঢ+়)
 * Unicode forms so SQL ILIKE/contains matches rows typed with either keyboard layout.
 */
export function expandBengaliUnicodeVariants(keywords: string[]): string[] {
  const out = new Set<string>();
  for (const kw of keywords) {
    if (!kw) continue;
    const pre = normText(kw);
    const dec = pre
      .replace(/\u09DF/g, '\u09AF\u09BC')
      .replace(/\u09DC/g, '\u09A1\u09BC')
      .replace(/\u09DD/g, '\u09A2\u09BC');
    out.add(kw.trim());
    out.add(pre);
    out.add(dec);
  }
  return Array.from(out).filter(Boolean);
}
