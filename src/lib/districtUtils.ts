export interface DistrictInfo {
  nameBn: string;
  nameEn: string;
  aliases: string[];
}

// 🇧🇩 All 64 Districts of Bangladesh Sorted in Bengali Alphabetical Order (অ-হ)
export const ALL_64_DISTRICTS: DistrictInfo[] = [
  // ক
  { nameBn: 'কক্সবাজার', nameEn: "Cox's Bazar", aliases: ['coxsbazar', 'coxs bazar', 'coxbazar', 'cox', 'koxbazar', 'koxsbazar', 'kox'] },
  { nameBn: 'কিশোরগঞ্জ', nameEn: 'Kishoreganj', aliases: ['kishoreganj', 'kishoregonj', 'kisorganj', 'kisoregonj', 'kishorganj'] },
  { nameBn: 'কুড়িগ্রাম', nameEn: 'Kurigram', aliases: ['kurigram', 'kuri', 'kurigrom', 'kurigramm'] },
  { nameBn: 'কুষ্টিয়া', nameEn: 'Kushtia', aliases: ['kushtia', 'kustia', 'kustiya', 'kushtiya'] },
  { nameBn: 'কুমিল্লা', nameEn: 'Cumilla', aliases: ['cumilla', 'comilla', 'kumilla', 'komilla'] },

  // খ
  { nameBn: 'খাগড়াছড়ি', nameEn: 'Khagrachhari', aliases: ['khagrachhari', 'khagrachari', 'khagrachori', 'khagrachhori'] },
  { nameBn: 'খুলনা', nameEn: 'Khulna', aliases: ['khulna', 'kulna', 'khulnah'] },

  // গ
  { nameBn: 'গাইবান্ধা', nameEn: 'Gaibandha', aliases: ['gaibandha', 'gaybandha', 'gaibanda', 'gaybanda'] },
  { nameBn: 'গাজীপুর', nameEn: 'Gazipur', aliases: ['gazipur', 'gajipur', 'gazipure'] },
  { nameBn: 'গোপালগঞ্জ', nameEn: 'Gopalganj', aliases: ['gopalganj', 'gopalgonj', 'gopalgunj'] },

  // চ
  { nameBn: 'চট্টগ্রাম', nameEn: 'Chattogram', aliases: ['chattogram', 'chittagong', 'ctg', 'chatogram', 'chitagon', 'chottogram'] },
  { nameBn: 'চাঁদপুর', nameEn: 'Chandpur', aliases: ['chandpur', 'cadpur', 'chandpore'] },
  { nameBn: 'চাঁপাইনবাবগঞ্জ', nameEn: 'Chapainawabganj', aliases: ['chapainawabganj', 'chapai', 'nawabganj', 'chapainababgonj', 'chapainobabgonj'] },
  { nameBn: 'চুয়াডাঙ্গা', nameEn: 'Chuadanga', aliases: ['chuadanga', 'cuadanga', 'chua', 'chuadangga', 'chuadangah'] },

  // জ
  { nameBn: 'জয়পুরহাট', nameEn: 'Joypurhat', aliases: ['joypurhat', 'jaipurhat', 'joypur', 'jaipoorhat'] },
  { nameBn: 'জামালপুর', nameEn: 'Jamalpur', aliases: ['jamalpur', 'zamalpur', 'jamalpore'] },

  // ঝ
  { nameBn: 'ঝালকাঠি', nameEn: 'Jhalokathi', aliases: ['jhalokathi', 'jhalakati', 'jhalakathi', 'jhalokati', 'jhalkathi'] },
  { nameBn: 'ঝিনাইদহ', nameEn: 'Jhenaidah', aliases: ['jhenaidah', 'jhenaidha', 'jenaidah', 'jhenaidaha', 'jinaidaha', 'jinaidah'] },

  // ট
  { nameBn: 'টাঙ্গাইল', nameEn: 'Tangail', aliases: ['tangail', 'tangailh', 'tangayel'] },

  // ঠ
  { nameBn: 'ঠাকুরগাঁও', nameEn: 'Thakurgaon', aliases: ['thakurgaon', 'thakurgon', 'thakurgoan'] },

  // ঢ
  { nameBn: 'ঢাকা', nameEn: 'Dhaka', aliases: ['dhaka', 'dacca', 'daka', 'dhakah'] },

  // দ
  { nameBn: 'দিনাজপুর', nameEn: 'Dinajpur', aliases: ['dinajpur', 'dinajpore', 'dinajpurr'] },

  // ন
  { nameBn: 'নওগাঁ', nameEn: 'Naogaon', aliases: ['naogaon', 'nogaon', 'nowgaon', 'nawgaon'] },
  { nameBn: 'নড়াইল', nameEn: 'Narail', aliases: ['narail', 'norail', 'narayel'] },
  { nameBn: 'নরসিংদী', nameEn: 'Narsingdi', aliases: ['narsingdi', 'norsingdi', 'narsindi'] },
  { nameBn: 'নাটোর', nameEn: 'Natore', aliases: ['natore', 'nator', 'natorh'] },
  { nameBn: 'নারায়ণগঞ্জ', nameEn: 'Narayanganj', aliases: ['narayanganj', 'narayangonj', 'narayongonj', 'narayonganj'] },
  { nameBn: 'নীলফামারী', nameEn: 'Nilphamari', aliases: ['nilphamari', 'nilfamari', 'nilfamary'] },
  { nameBn: 'নেত্রকোণা', nameEn: 'Netrokona', aliases: ['netrokona', 'netrakona', 'netrokona'] },
  { nameBn: 'নোয়াখালী', nameEn: 'Noakhali', aliases: ['noakhali', 'noyakhali', 'noakhaly'] },

  // প
  { nameBn: 'পঞ্চগড়', nameEn: 'Panchagarh', aliases: ['panchagarh', 'panchagor', 'ponchogor', 'panchagar'] },
  { nameBn: 'পটুয়াখালী', nameEn: 'Patuakhali', aliases: ['patuakhali', 'patuakhaly', 'potuakhali'] },
  { nameBn: 'পাবনা', nameEn: 'Pabna', aliases: ['pabna', 'pabnah'] },
  { nameBn: 'পিরোজপুর', nameEn: 'Pirojpur', aliases: ['pirojpur', 'perojpur', 'pirozpur', 'pirojpoor'] },

  // ফ
  { nameBn: 'ফরিদপুর', nameEn: 'Faridpur', aliases: ['faridpur', 'foridpur', 'faridpore'] },
  { nameBn: 'ফেনী', nameEn: 'Feni', aliases: ['feni', 'pheni', 'feni'] },

  // ব
  { nameBn: 'বগুড়া', nameEn: 'Bogura', aliases: ['bogura', 'bogra', 'bagura', 'bogurah', 'boguraa'] },
  { nameBn: 'বরগুনা', nameEn: 'Barguna', aliases: ['barguna', 'borguna', 'bargunah'] },
  { nameBn: 'বরিশাল', nameEn: 'Barishal', aliases: ['barishal', 'barisal', 'borisal', 'borishal'] },
  { nameBn: 'বাগেরহাট', nameEn: 'Bagerhat', aliases: ['bagerhat', 'bagerhaat', 'bagherhat'] },
  { nameBn: 'বান্দরবান', nameEn: 'Bandarban', aliases: ['bandarban', 'bandarbon', 'bandarbaan'] },
  { nameBn: 'ব্রাহ্মণবাড়িয়া', nameEn: 'Brahmanbaria', aliases: ['brahmanbaria', 'bbaria', 'b.baria', 'b-baria', 'bhramonbaria', 'brahmanbariah'] },

  // ভ
  { nameBn: 'ভোলা', nameEn: 'Bhola', aliases: ['bhola', 'vola', 'bholah'] },

  // ম
  { nameBn: 'ময়মনসিংহ', nameEn: 'Mymensingh', aliases: ['mymensingh', 'moymensingh', 'mymensing', 'moymensing', 'mymonsingh'] },
  { nameBn: 'মাগুরা', nameEn: 'Magura', aliases: ['magura', 'magurah'] },
  { nameBn: 'মানিকগঞ্জ', nameEn: 'Manikganj', aliases: ['manikganj', 'manikgonj', 'manikgunj'] },
  { nameBn: 'মাদারীপুর', nameEn: 'Madaripur', aliases: ['madaripur', 'madaripore'] },
  { nameBn: 'মুন্সিগঞ্জ', nameEn: 'Munshiganj', aliases: ['munshiganj', 'munshigonj', 'munsiganj'] },
  { nameBn: 'মেহেরপুর', nameEn: 'Meherpur', aliases: ['meherpur', 'mehorpur', 'meherpore'] },
  { nameBn: 'মৌলভীবাজার', nameEn: 'Moulvibazar', aliases: ['moulvibazar', 'moulavibazar', 'maulvibazar', 'molvibazar', 'moulvibazer'] },

  // য
  { nameBn: 'যশোর', nameEn: 'Jashore', aliases: ['jashore', 'jessore', 'joshor', 'jashor', 'jeshore'] },

  // র
  { nameBn: 'রংপুর', nameEn: 'Rangpur', aliases: ['rangpur', 'rongpur', 'rongpore', 'rangpore', 'rongpurr'] },
  { nameBn: 'রাঙ্গামাটি', nameEn: 'Rangamati', aliases: ['rangamati', 'rongamati', 'rangamaty'] },
  { nameBn: 'রাজবাড়ী', nameEn: 'Rajbari', aliases: ['rajbari', 'rajbary', 'razbari'] },
  { nameBn: 'রাজশাহী', nameEn: 'Rajshahi', aliases: ['rajshahi', 'rajshaye', 'rajshahy'] },

  // ল
  { nameBn: 'লক্ষ্মীপুর', nameEn: 'Lakshmipur', aliases: ['lakshmipur', 'laxmipur', 'lokkhipur', 'laksmipur'] },
  { nameBn: 'লালমনিরহাট', nameEn: 'Lalmonirhat', aliases: ['lalmonirhat', 'lalmonirhaat', 'lalmonir'] },

  // শ
  { nameBn: 'শরীয়তপুর', nameEn: 'Shariatpur', aliases: ['shariatpur', 'sariatpur', 'shoriotpur', 'shariatpore'] },
  { nameBn: 'শেরপুর', nameEn: 'Sherpur', aliases: ['sherpur', 'serpur', 'sherpore'] },

  // স
  { nameBn: 'সাতক্ষীরা', nameEn: 'Satkhira', aliases: ['satkhira', 'shatkhira', 'satkhirah'] },
  { nameBn: 'সিরাজগঞ্জ', nameEn: 'Sirajganj', aliases: ['sirajganj', 'sirajgonj', 'serajganj'] },
  { nameBn: 'সিলেট', nameEn: 'Sylhet', aliases: ['sylhet', 'silhet', 'silet', 'sylhett'] },
  { nameBn: 'সুনামগঞ্জ', nameEn: 'Sunamganj', aliases: ['sunamganj', 'sunamgonj', 'shunamganj'] },

  // হ
  { nameBn: 'হবিগঞ্জ', nameEn: 'Habiganj', aliases: ['habiganj', 'habigonj', 'hobiganj', 'hobigonj'] },
].sort((a, b) => a.nameBn.localeCompare(b.nameBn, 'bn'));

// Generate a clean URL-friendly slug from English district name
export function getDistrictSlug(nameEn: string): string {
  return nameEn
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Find district by slug, English name, or Bengali name
export function findDistrictBySlug(slug: string): (DistrictInfo & { slug: string }) | null {
  if (!slug) return null;
  const decoded = decodeURIComponent(slug).toLowerCase().trim().replace(/['`\.\-_,\s]/g, '');

  for (const d of ALL_64_DISTRICTS) {
    const defaultSlug = getDistrictSlug(d.nameEn);
    const cleanDefault = defaultSlug.replace(/[^a-z0-9]/g, '');
    const cleanEn = d.nameEn.toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanBn = d.nameBn.trim();

    if (
      cleanDefault === decoded ||
      cleanEn === decoded ||
      cleanBn === decodeURIComponent(slug).trim() ||
      d.aliases.some((a) => a.toLowerCase().replace(/[^a-z0-9]/g, '') === decoded)
    ) {
      return {
        ...d,
        slug: defaultSlug,
      };
    }
  }

  return null;
}

// Get all 64 districts with their primary slugs
export function getAllDistrictSlugs(): Array<DistrictInfo & { slug: string }> {
  return ALL_64_DISTRICTS.map((d) => ({
    ...d,
    slug: getDistrictSlug(d.nameEn),
  }));
}
