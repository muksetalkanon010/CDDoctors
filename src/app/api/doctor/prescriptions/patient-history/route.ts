import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDoctorSessionId, getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const doctorSessionId = getDoctorSessionId();
    const userSession = doctorSessionId ? null : await getSession();
    const isAuthorizedStaff =
      Boolean(doctorSessionId) ||
      Boolean(
        userSession &&
          ['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role)
      );

    if (!isAuthorizedStaff) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone');
    const doctorId = searchParams.get('doctorId');

    if (!phone) {
      return NextResponse.json({ error: 'Phone parameter is required' }, { status: 400 });
    }

    const cleanPhone = phone.trim();

    const prescriptions = await (db as any).prescription.findMany({
      where: {
        patientPhone: {
          contains: cleanPhone
        },
        ...(doctorId ? { doctorId } : {})
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            degrees: true,
            specialization: true,
            bmdcNumber: true,
            chamberRoom: true,
          },
        },
      }
    });

    return NextResponse.json(
      {
        success: true,
        prescriptions,
        total: prescriptions.length,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: any) {
    console.error('Error fetching patient history:', error);
    return NextResponse.json({ error: error?.message || 'সার্ভার এরর' }, { status: 500 });
  }
}
