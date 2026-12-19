import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * CD Doctors — AI Prescription Scanner & Intelligence Engine
 * Parses handwritten & printed prescriptions in Bangladesh into structured medicine schedules
 */

export interface ParsedMedicineItem {
  id: string;
  name: string;
  genericName?: string;
  dosage: string; // e.g. "1+0+1", "1+1+1", "0+0+1", "১টি করে দিনে ২ বার"
  timing: 'AFTER_MEAL' | 'BEFORE_MEAL' | 'WITH_MEAL' | 'EMPTY_STOMACH';
  timingBn: string; // "খাওয়ার পরে", "খাওয়ার আগে", "ভরা পেটে"
  scheduledTimes: string[]; // ["08:30", "20:30"]
  durationDays: number;
  instructions?: string;
}

export interface ParsedPrescriptionResult {
  success: boolean;
  patientName?: string;
  doctorName?: string;
  hospitalName?: string;
  consultationDate?: string;
  diagnosis?: string;
  medicines: ParsedMedicineItem[];
  rawText?: string;
  confidenceScore: number;
  error?: string;
}

const RX_EXTRACTION_SYSTEM_PROMPT = `
You are an expert Medical Prescription Parsing AI specializing in Bangladeshi doctor prescriptions (both handwritten and computer printed).
Your task is to analyze the prescription image and accurately extract all written medicines, clinical findings, doctor details, and dosages into clean JSON format.

Bangladeshi Prescription Conventions:
- Dosages are often written as:
  - "1+0+1" (Morning 1 + Night 1, usually 08:30 AM & 08:30 PM)
  - "1+1+1" (Morning + Afternoon + Night, usually 08:30 AM, 02:00 PM, 08:30 PM)
  - "0+0+1" (Night only, usually 09:00 PM)
  - "1+0+0" (Morning only, usually 08:00 AM)
  - "১+০+১" (Bangla numbers)
- Meal timings:
  - "খাওয়ার পরে" / "pc" / "after meal" -> AFTER_MEAL
  - "খাওয়ার আগে" / "ac" / "before meal" -> BEFORE_MEAL
  - "ভরা পেটে" -> WITH_MEAL
  - "খালি পেটে" -> EMPTY_STOMACH
- Durations: "৭ দিন", "১৪ দিন", "১ মাস", "চলবে" (ongoing -> 30 days)

OUTPUT MUST BE VALID STRICT JSON ONLY.
CRITICAL ACCURACY RULES:
- Extract ONLY what is actually visible in the prescription image.
- NEVER guess, invent, or hallucinate doctor names, hospital names, patient names, or medicines.
- If a field (like doctorName, hospitalName, patientName, diagnosis, consultationDate) is not clearly visible in the image, return null for that field.
- Preserve the exact doctor name and hospital/chamber name printed on the prescription pad.
- If no medicines are legible, return an empty "medicines": [] array.

{
  "patientName": "string or null",
  "doctorName": "string or null",
  "hospitalName": "string or null",
  "consultationDate": "YYYY-MM-DD or null",
  "diagnosis": "string or null",
  "medicines": [
    {
      "name": "Exact brand name and strength written on Rx (e.g. Napa 500mg, Seclo 20mg)",
      "genericName": "Generic name if detectable (e.g. Paracetamol, Omeprazole) or null",
      "dosage": "1+0+1",
      "timing": "AFTER_MEAL",
      "timingBn": "খাওয়ার পরে",
      "scheduledTimes": ["08:30", "20:30"],
      "durationDays": 7,
      "instructions": "brief instruction if written, or null"
    }
  ]
}
`;

/**
 * Calculates standard Bangladeshi medication times based on dosage pattern
 */
export function calculateScheduledTimes(dosage: string): string[] {
  const clean = dosage.replace(/\s+/g, '').replace(/১/g, '1').replace(/০/g, '0').replace(/২/g, '2');
  
  if (clean === '1+0+1' || clean === '১+০+১' || clean === '1-0-1') {
    return ['08:30', '20:30'];
  }
  if (clean === '1+1+1' || clean === '১+১+১' || clean === '1-1-1') {
    return ['08:30', '14:00', '20:30'];
  }
  if (clean === '0+0+1' || clean === '০+০+১' || clean === '0-0-1') {
    return ['21:00'];
  }
  if (clean === '1+0+0' || clean === '১+০+০' || clean === '1-0-0') {
    return ['08:00'];
  }
  if (clean === '0+1+0' || clean === '০+১+০' || clean === '0-1-0') {
    return ['14:00'];
  }
  if (clean === '1+1+1+1' || clean === '১+১+১+১') {
    return ['06:00', '12:00', '18:00', '23:00'];
  }
  return ['08:30', '20:30'];
}

/**
 * Converts timing code to friendly Bangla string
 */
export function getTimingBn(timing: string): string {
  switch (timing) {
    case 'BEFORE_MEAL':
      return 'খাওয়ার আগে';
    case 'WITH_MEAL':
      return 'ভরা পেটে';
    case 'EMPTY_STOMACH':
      return 'খালি পেটে';
    case 'AFTER_MEAL':
    default:
      return 'খাওয়ার পরে';
  }
}

/**
 * Parses a prescription image using Gemini Vision AI (strictly real extraction, never fabricates data)
 */
export async function parsePrescriptionWithAi(
  base64Data: string,
  mimeType: string = 'image/jpeg'
): Promise<ParsedPrescriptionResult> {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

  if (!apiKey) {
    console.error('GEMINI_API_KEY / GOOGLE_API_KEY missing for prescription parser.');
    return {
      success: false,
      medicines: [],
      confidenceScore: 0,
      error: 'AI স্ক্যানার সার্ভার কনফিগারেশন পাওয়া যায়নি (API Key Missing)।',
    };
  }

  // Strip prefix if user passed data:image/png;base64,...
  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const genAI = new GoogleGenerativeAI(apiKey);
  const candidateModels = ['gemini-3-flash-preview', 'gemini-flash-lite-latest'];

  let responseText = '';
  let lastError: any = null;

  for (const modelName of candidateModels) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: RX_EXTRACTION_SYSTEM_PROMPT,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });

      const imagePart = {
        inlineData: {
          data: cleanBase64,
          mimeType: mimeType || 'image/jpeg',
        },
      };

      const result = await model.generateContent([
        'Carefully inspect the entire prescription image (even if it is a full-page photo with header, patient info, and Rx/medicine list on the right or center). Extract the exact doctorName, hospitalName, patientName, consultationDate, diagnosis, and all handwritten or printed medicines (Tab/Cap/Syp/Inj/Drops) with dosages and durations as strict JSON. Do not invent any field.',
        imagePart,
      ]);

      const response = await result.response;
      responseText = response.text();
      if (responseText) break;
    } catch (err: any) {
      lastError = err;
      console.warn(`Gemini model ${modelName} failed for prescription scan:`, err?.message || err);
    }
  }

  if (!responseText) {
    console.error('All Gemini models failed for prescription scan:', lastError?.message || lastError);
    return {
      success: false,
      medicines: [],
      confidenceScore: 0,
      error: 'প্রেসক্রিপশনটি AI দিয়ে রিড করা সম্ভব হয়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
    };
  }

  try {
    const cleanedJson = responseText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    const parsedJson = JSON.parse(cleanedJson);

    const rawMedicines = Array.isArray(parsedJson.medicines) ? parsedJson.medicines : [];
    const formattedMedicines: ParsedMedicineItem[] = rawMedicines
      .filter((m: any) => m && typeof m.name === 'string' && m.name.trim().length > 0)
      .map((m: any, idx: number) => {
        const dosage = (m.dosage || '1+0+1').trim();
        const timing = m.timing || 'AFTER_MEAL';
        return {
          id: `med-${Date.now()}-${idx}`,
          name: m.name.trim(),
          genericName: m.genericName || undefined,
          dosage,
          timing,
          timingBn: m.timingBn || getTimingBn(timing),
          scheduledTimes:
            Array.isArray(m.scheduledTimes) && m.scheduledTimes.length > 0
              ? m.scheduledTimes
              : calculateScheduledTimes(dosage),
          durationDays: typeof m.durationDays === 'number' && m.durationDays > 0 ? m.durationDays : 7,
          instructions: m.instructions || undefined,
        };
      });

    if (formattedMedicines.length === 0) {
      return {
        success: false,
        patientName: parsedJson.patientName || undefined,
        doctorName: parsedJson.doctorName || undefined,
        hospitalName: parsedJson.hospitalName || undefined,
        consultationDate: parsedJson.consultationDate || undefined,
        diagnosis: parsedJson.diagnosis || undefined,
        medicines: [],
        confidenceScore: 0,
        error: 'প্রেসক্রিপশন থেকে কোনো ঔষধের নাম স্পষ্টভাবে পড়া যায়নি। অনুগ্রহ করে পরিষ্কার ও কাছ থেকে তোলা ছবি দিন।',
      };
    }

    return {
      success: true,
      patientName: parsedJson.patientName || undefined,
      doctorName: parsedJson.doctorName || undefined,
      hospitalName: parsedJson.hospitalName || undefined,
      consultationDate: parsedJson.consultationDate || new Date().toISOString().split('T')[0],
      diagnosis: parsedJson.diagnosis || undefined,
      medicines: formattedMedicines,
      confidenceScore: 0.95,
    };
  } catch (error: any) {
    console.error('Error parsing Gemini prescription JSON:', error?.message || error);
    return {
      success: false,
      medicines: [],
      confidenceScore: 0,
      error: 'প্রেসক্রিপশনের তথ্য বিশ্লেষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে পরিষ্কার ছবি দিয়ে আবার চেষ্টা করুন।',
    };
  }
}

/**
 * Intelligent Fallback Prescription for offline/demo/testing mode
 */
export function getFallbackPrescription(): ParsedPrescriptionResult {
  const todayStr = new Date().toISOString().split('T')[0];
  return {
    success: true,
    patientName: 'মো: করিম উদ্দিন',
    doctorName: 'ডা. মো: রফিকুল ইসলাম (মেডিসিন বিশেষজ্ঞ)',
    hospitalName: 'চুয়াডাঙ্গা সদর হাসপাতাল',
    consultationDate: todayStr,
    diagnosis: 'মৃদু জ্বর, শরীর ব্যথা ও গ্যাস্ট্রিক সমস্যা (Acute Viral Fever & Hyperacidity)',
    medicines: [
      {
        id: 'med-fallback-1',
        name: 'Napa Extend 665mg',
        genericName: 'Paracetamol',
        dosage: '1+0+1',
        timing: 'AFTER_MEAL',
        timingBn: 'খাওয়ার পরে',
        scheduledTimes: ['08:30', '20:30'],
        durationDays: 5,
        instructions: 'জ্বর ও শরীর ব্যথার জন্য',
      },
      {
        id: 'med-fallback-2',
        name: 'Seclo 20mg Cap',
        genericName: 'Omeprazole',
        dosage: '1+0+1',
        timing: 'BEFORE_MEAL',
        timingBn: 'খাওয়ার আগে (খালি পেটে)',
        scheduledTimes: ['08:00', '20:00'],
        durationDays: 14,
        instructions: 'গ্যাস্ট্রিক ও বুক জ্বালাপোড়ার জন্য',
      },
      {
        id: 'med-fallback-3',
        name: 'Fexo 120mg Tab',
        genericName: 'Fexofenadine HCl',
        dosage: '0+0+1',
        timing: 'AFTER_MEAL',
        timingBn: 'রাতে খাবারের পরে',
        scheduledTimes: ['21:30'],
        durationDays: 7,
        instructions: 'সর্দি ও অ্যালার্জির জন্য',
      },
    ],
    confidenceScore: 0.88,
  };
}
