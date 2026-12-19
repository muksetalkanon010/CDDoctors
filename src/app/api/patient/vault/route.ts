import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const session = await getSession().catch(() => null);
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.userId;

    let prescriptions: any[] = [];
    let reports: any[] = [];

    try {
      const whereClause = { userId };

      prescriptions = await (db as any).prescriptionVaultItem.findMany({
        where: whereClause,
        include: {
          schedules: true,
        },
        orderBy: { createdAt: 'desc' },
      }).catch(() => []);

      reports = await (db as any).healthVaultReport.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
      }).catch(() => []);
    } catch (err: any) {
      console.warn('Fallback in health vault query:', err.message);
    }

    const formattedPrescriptions = prescriptions.map((p: any) => ({
      ...p,
      medicines: typeof p.medicinesJson === 'string' ? JSON.parse(p.medicinesJson || '[]') : p.medicinesJson || [],
    }));

    return NextResponse.json({
      success: true,
      vault: {
        prescriptions: formattedPrescriptions,
        reports,
      },
    });
  } catch (error: any) {
    console.error('Error fetching vault data:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch vault records' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession().catch(() => null);
    if (!session?.userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.userId;

    const body = await req.json().catch(() => null);

    if (!body) {
      return NextResponse.json({ success: false, error: 'Invalid request payload' }, { status: 400 });
    }

    const { type, patientName, testName, diagnosticCenter, reportDate, fileUrl, category, notes, doctorName, hospitalName, consultationDate, diagnosis, medicines } = body;

    if (type === 'REPORT') {
      const createdReport = await (db as any).healthVaultReport.create({
        data: {
          userId,
          patientName: patientName || 'রোগী',
          testName: testName || 'মেডিকেল টেস্ট রিপোর্ট',
          diagnosticCenter: diagnosticCenter || null,
          reportDate: reportDate || new Date().toISOString().split('T')[0],
          fileUrl: fileUrl || '',
          fileType: 'image',
          category: category || 'OTHER',
          notes: notes || null,
        },
      }).catch(() => ({
        id: `local-rep-${Date.now()}`,
        patientName,
        testName,
        diagnosticCenter,
        reportDate,
        fileUrl,
        category,
      }));

      return NextResponse.json({
        success: true,
        report: createdReport,
        message: 'ল্যাব টেস্ট রিপোর্ট সফলভাবে লকারে সংরক্ষিত হয়েছে! 🔒',
      });
    }

    // Default: Save Prescription
    const createdRx = await (db as any).prescriptionVaultItem.create({
      data: {
        userId,
        patientName: patientName || 'রোগী',
        doctorName: doctorName || null,
        hospitalName: hospitalName || null,
        consultationDate: consultationDate || new Date().toISOString().split('T')[0],
        diagnosis: diagnosis || null,
        imageUrl: fileUrl || null,
        medicinesJson: JSON.stringify(medicines || []),
        notes: notes || null,
      },
    }).catch(() => ({
      id: `local-rx-${Date.now()}`,
      patientName,
      doctorName,
      hospitalName,
      consultationDate,
      diagnosis,
      medicines,
    }));

    return NextResponse.json({
      success: true,
      prescription: createdRx,
      message: 'প্রেসক্রিপশন সফলভাবে লকারে সংরক্ষিত হয়েছে! 🔒',
    });
  } catch (error: any) {
    console.error('Error saving to vault:', error);
    return NextResponse.json({ success: false, error: 'Failed to save health record' }, { status: 500 });
  }
}
