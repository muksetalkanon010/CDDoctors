import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDoctorSessionId, getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get('doctorId');
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];
    const chamber = searchParams.get('chamber');

    if (!doctorId) {
      return NextResponse.json({ error: 'Doctor ID is required' }, { status: 400 });
    }

    const sessionDoctorId = getDoctorSessionId();
    const staffSession = await getSession().catch(() => null);
    const isSuper = Boolean(staffSession && ['SUPER_ADMIN', 'OWNER_ADMIN'].includes(staffSession.role));
    let isAuthorized = sessionDoctorId === doctorId || isSuper;

    if (!isAuthorized && staffSession && ['HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(staffSession.role) && staffSession.hospitalId) {
      const affiliated = await db.doctor.findFirst({
        where: {
          id: doctorId,
          OR: [
            { hospitalId: staffSession.hospitalId },
            { schedules: { some: { hospitalId: staffSession.hospitalId, approvalStatus: 'APPROVED' } } },
          ],
        },
        select: { id: true },
      });
      isAuthorized = Boolean(affiliated);
    }

    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const appointments = await db.appointment.findMany({
      where: {
        doctorId,
        appointmentDate: date,
        ...(chamber && chamber !== 'ALL' ? { chamberName: chamber } : {}),
      },
      orderBy: [
        { serialNumber: 'asc' },
        { createdAt: 'asc' },
      ],
    });

    // Compute stats
    const total = appointments.length;
    const completed = appointments.filter((a) => a.queueStatus === 'COMPLETED').length;
    const waiting = appointments.filter((a) => a.queueStatus === 'WAITING').length;
    const calling = appointments.filter((a) => a.queueStatus === 'CALLING').length;
    const inConsultation = appointments.filter((a) => a.queueStatus === 'IN_CONSULTATION').length;
    const skipped = appointments.filter((a) => a.queueStatus === 'SKIPPED').length;

    const currentActive = appointments.find(
      (a) => a.queueStatus === 'IN_CONSULTATION' || a.queueStatus === 'CALLING'
    ) || null;

    return NextResponse.json({
      success: true,
      date,
      appointments,
      stats: {
        total,
        completed,
        waiting,
        calling,
        inConsultation,
        skipped,
      },
      currentActive,
    });
  } catch (error: any) {
    console.error('Doctor appointments list error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch appointments' }, { status: 500 });
  }
}
