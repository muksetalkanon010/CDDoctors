import { NextResponse } from 'next/server';
import { parsePrescriptionWithAi } from '@/lib/prescriptionAiService';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const session = await getSession().catch(() => null);
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.userId;

    const body = await req.json().catch(() => null);

    if (!body || !body.image) {
      return NextResponse.json(
        { success: false, error: 'প্রেসক্রিপশনের ছবি প্রদান করুন (Image data required).' },
        { status: 400 }
      );
    }

    const { image, mimeType, saveToVault, patientName } = body;

    // 1. Run AI Vision Extraction (strictly real extraction, never save fake fallback data)
    const result = await parsePrescriptionWithAi(image, mimeType || 'image/jpeg');

    if (!result || !result.success || result.medicines.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            result?.error ||
            'প্রেসক্রিপশনটি স্পষ্টভাবে রিড করা যায়নি। অনুগ্রহ করে পরিষ্কার ও সরাসরি আলোতে তোলা ছবি দিন।',
        },
        { status: 422 }
      );
    }

    // 2. Optionally save to database if requested
    let savedPrescriptionId: string | null = null;

    if (saveToVault && result.medicines.length > 0) {
      try {
        const createdItem = await (db as any).prescriptionVaultItem.create({
          data: {
            userId: userId,
            patientName: patientName || result.patientName || 'রোগী',
            doctorName: result.doctorName || null,
            hospitalName: result.hospitalName || null,
            consultationDate: result.consultationDate || new Date().toISOString().split('T')[0],
            diagnosis: result.diagnosis || null,
            imageUrl: image.startsWith('data:') ? image.slice(0, 100) + '...[base64]' : image,
            medicinesJson: JSON.stringify(result.medicines),
            notes: 'AI Prescription Scanner দ্বারা সংগৃহীত',
          },
        }).catch((err: any) => {
          console.warn('Could not save to prescriptionVaultItem table:', err.message);
          return null;
        });

        if (createdItem) {
          savedPrescriptionId = createdItem.id;

          // Automatically create or update active medicine schedules (avoid duplicates)
          const existingActive = await (db as any).medicineReminderSchedule
            .findMany({ where: { userId, isActive: true } })
            .catch(() => []);

          for (const med of result.medicines) {
            const cleanName = String(med.name || '').trim();
            if (!cleanName) continue;
            const match = existingActive.find(
              (s: any) => String(s.medicineName || '').trim().toLowerCase() === cleanName.toLowerCase()
            );

            if (match) {
              await (db as any).medicineReminderSchedule
                .update({
                  where: { id: match.id },
                  data: {
                    prescriptionId: createdItem.id,
                    genericName: med.genericName || match.genericName || null,
                    dosage: med.dosage,
                    timing: med.timing,
                    scheduledTimesJson: JSON.stringify(med.scheduledTimes),
                    durationDays: med.durationDays,
                    startDate: new Date().toISOString().split('T')[0],
                    instructions: med.instructions || null,
                  },
                })
                .catch(() => null);
            } else {
              await (db as any).medicineReminderSchedule
                .create({
                  data: {
                    userId: userId,
                    prescriptionId: createdItem.id,
                    medicineName: cleanName,
                    genericName: med.genericName || null,
                    dosage: med.dosage,
                    timing: med.timing,
                    scheduledTimesJson: JSON.stringify(med.scheduledTimes),
                    durationDays: med.durationDays,
                    startDate: new Date().toISOString().split('T')[0],
                    instructions: med.instructions || null,
                    isActive: true,
                  },
                })
                .catch(() => null);
            }
          }
        }
      } catch (dbErr: any) {
        console.warn('DB persistence warning in prescription scanner:', dbErr.message);
      }
    }

    return NextResponse.json({
      success: true,
      data: result,
      savedPrescriptionId,
      message: 'প্রেসক্রিপশন সফলভাবে রিড ও শিডিউল তৈরি করা হয়েছে!',
    });
  } catch (error: any) {
    console.error('Prescription scanner route error:', error);
    return NextResponse.json(
      { success: false, error: 'প্রেসক্রিপশন প্রসেস করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' },
      { status: 500 }
    );
  }
}
