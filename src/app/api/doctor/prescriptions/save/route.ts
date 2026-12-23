import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDoctorSessionId, getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      doctorId,
      appointmentId,
      patientName,
      patientPhone,
      patientAge,
      patientGender,
      patientWeight,
      bp,
      pulse,
      temperature,
      bloodSugar,
      chiefComplaints,
      clinicalFindings,
      diagnosis,
      investigations,
      medicines,
      advice,
      nextVisit,
      id: existingId
    } = body;

    if (!doctorId) {
      return NextResponse.json({ error: 'Doctor ID is required' }, { status: 400 });
    }

    const sessionDoctorId = getDoctorSessionId();
    const adminSession = await getSession().catch(() => null);
    const isAuthorized =
      sessionDoctorId === doctorId ||
      (adminSession && ['SUPER_ADMIN', 'OWNER_ADMIN'].includes(adminSession.role));

    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!patientName || !patientPhone) {
      return NextResponse.json({ error: 'Patient name and phone number are required' }, { status: 400 });
    }

    const medicinesJson = typeof medicines === 'string' ? medicines : JSON.stringify(medicines || []);
    const complaintsJson = typeof chiefComplaints === 'string' ? chiefComplaints : JSON.stringify(chiefComplaints || []);
    const investigationsJson = typeof investigations === 'string' ? investigations : JSON.stringify(investigations || []);

    // Generate clean prescription code RX-YYYYMMDD-XXXX
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randCode = Math.floor(1000 + Math.random() * 9000);
    const generatedCode = `RX-${todayStr}-${randCode}`;

    let savedPrescription: any = null;

    if (existingId) {
      const existingRx = await (db as any).prescription.findUnique({
        where: { id: existingId },
        select: { id: true, doctorId: true },
      });
      if (!existingRx) {
        return NextResponse.json({ error: 'Prescription not found' }, { status: 404 });
      }
      if (
        sessionDoctorId !== existingRx.doctorId &&
        !(adminSession && ['SUPER_ADMIN', 'OWNER_ADMIN'].includes(adminSession.role))
      ) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      // Update existing prescription
      savedPrescription = await (db as any).prescription.update({
        where: { id: existingId },
        data: {
          patientName,
          patientPhone,
          patientAge: patientAge ? parseInt(patientAge, 10) : null,
          patientGender: patientGender || null,
          patientWeight: patientWeight || null,
          bp: bp || null,
          pulse: pulse || null,
          temperature: temperature || null,
          bloodSugar: bloodSugar || null,
          chiefComplaints: complaintsJson,
          clinicalFindings: clinicalFindings || null,
          diagnosis: diagnosis || null,
          investigations: investigationsJson,
          medicinesJson,
          advice: advice || null,
          nextVisit: nextVisit || null,
        },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              degrees: true,
              specialization: true,
              bmdcNumber: true,
              chamberRoom: true,
              chamberAddress: true,
              phone: true,
              hospital: { select: { id: true, name: true, address: true, phone: true } },
            },
          },
          appointment: true,
        }
      });
    } else {
      const doctorExists =
        doctorId && doctorId !== 'dev-demo-doctor-hasan'
          ? await db.doctor.findUnique({ where: { id: doctorId }, select: { id: true } }).catch(() => null)
          : null;

      if (!doctorExists) {
        if (process.env.NODE_ENV !== 'production' && doctorId === 'dev-demo-doctor-hasan') {
          return NextResponse.json({
            success: true,
            prescription: {
              id: `demo-rx-${Date.now()}`,
              prescriptionCode: generatedCode,
              doctorId,
              patientName,
              patientPhone,
              patientAge: patientAge ? parseInt(patientAge, 10) : null,
              patientGender: patientGender || null,
              patientWeight: patientWeight || null,
              bp: bp || null,
              pulse: pulse || null,
              temperature: temperature || null,
              bloodSugar: bloodSugar || null,
              chiefComplaints: complaintsJson,
              clinicalFindings: clinicalFindings || null,
              diagnosis: diagnosis || null,
              investigations: investigationsJson,
              medicinesJson,
              advice: advice || null,
              nextVisit: nextVisit || null,
              createdAt: new Date().toISOString(),
              doctor: {
                id: doctorId,
                name: 'ডা. মাহমুদুল হাসান (Demo)',
                degrees: 'MBBS, FCPS (Medicine)',
                specialization: 'মেডিসিন বিশেষজ্ঞ',
              },
            },
            message: 'প্রেসক্রিপশন প্রিন্টের জন্য প্রস্তুত!',
          });
        }
        return NextResponse.json(
          { success: false, error: 'ডাক্তারের প্রোফাইল পাওয়া যায়নি।' },
          { status: 404 }
        );
      }

      // Create new prescription
      savedPrescription = await (db as any).prescription.create({
        data: {
          prescriptionCode: generatedCode,
          doctorId,
          appointmentId: appointmentId || null,
          patientName,
          patientPhone,
          patientAge: patientAge ? parseInt(patientAge, 10) : null,
          patientGender: patientGender || null,
          patientWeight: patientWeight || null,
          bp: bp || null,
          pulse: pulse || null,
          temperature: temperature || null,
          bloodSugar: bloodSugar || null,
          chiefComplaints: complaintsJson,
          clinicalFindings: clinicalFindings || null,
          diagnosis: diagnosis || null,
          investigations: investigationsJson,
          medicinesJson,
          advice: advice || null,
          nextVisit: nextVisit || null,
        },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              degrees: true,
              specialization: true,
              bmdcNumber: true,
              chamberRoom: true,
              chamberAddress: true,
              phone: true,
              hospital: { select: { id: true, name: true, address: true, phone: true } },
            },
          },
          appointment: true,
        }
      });
    }

    // If appointment is linked, mark appointment as completed (ownership-checked)
    if (appointmentId) {
      try {
        await (db as any).appointment.updateMany({
          where: { id: appointmentId, doctorId },
          data: {
            queueStatus: 'COMPLETED',
            status: 'COMPLETED',
            completedAt: new Date(),
          }
        });
      } catch (aptErr) {
        console.warn('Could not update appointment completion:', aptErr);
      }
    }

    // Auto-sync to Patient Health Vault if PrescriptionVaultItem exists
    try {
      const doc = savedPrescription.doctor;
      const docName = doc?.name || 'ডাক্তার';
      const hospName = doc?.hospital?.name || doc?.chamberAddress || 'চেম্বার';

      await (db as any).prescriptionVaultItem.create({
        data: {
          patientName,
          doctorName: docName,
          hospitalName: hospName,
          consultationDate: new Date().toISOString().split('T')[0],
          diagnosis: diagnosis || 'পরামর্শ সম্পন্ন',
          medicinesJson,
          notes: advice ? `ডাক্তারের পরামর্শ: ${advice}` : 'CD Doctors ডিজিটাল প্রেসক্রিপশন মেকার',
        }
      });
    } catch (vaultErr) {
      // Vault sync failure is non-fatal
    }

    return NextResponse.json({
      success: true,
      prescription: savedPrescription,
      message: 'প্রেসক্রিপশন সফলভাবে সংরক্ষিত হয়েছে!'
    });
  } catch (error: any) {
    console.error('Error saving prescription:', error);
    return NextResponse.json({ error: error?.message || 'সার্ভার এরর' }, { status: 500 });
  }
}
