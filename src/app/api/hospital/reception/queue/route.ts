import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createAppointmentNotification } from '@/lib/notifications';
import { getDoctorSessionId, getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function formatBanglaTime(timeStr: string): string {
  if (!timeStr) return '';
  const match = timeStr.match(/(\d{1,2}):(\d{2})/);
  if (!match) return timeStr;
  let hour = parseInt(match[1], 10);
  const min = match[2];
  let period = 'সকাল';
  if (hour >= 12 && hour < 15) period = 'দুপুর';
  else if (hour >= 15 && hour < 18) period = 'বিকাল';
  else if (hour >= 18 && hour < 20) period = 'সন্ধ্যা';
  else if (hour >= 20 || hour < 5) period = 'রাত';

  let displayHour = hour % 12;
  if (displayHour === 0) displayHour = 12;
  const toBangla = (n: number | string) => n.toString().replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[parseInt(d, 10)]);
  return `${period} ${toBangla(displayHour)}:${toBangla(min)}`;
}

// GET: Fetch all doctors and their live queues for a hospital
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let hospitalIdParam = searchParams.get('hospitalId');
    const hospitalSlug = searchParams.get('hospitalSlug');
    const deviceToken = searchParams.get('deviceToken')?.trim() || '';
    const strict = searchParams.get('strict') === '1';
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    let tvScreenInfo: {
      id: string;
      screenName: string;
      doctorId: string | null;
      visibleDoctorIds: string[] | null;
      tickerText: string;
    } | null = null;
    if (deviceToken) {
      const screen = await db.tvDisplayScreen.findUnique({
        where: { deviceToken },
        select: {
          id: true,
          status: true,
          hospitalId: true,
          doctorId: true,
          visibleDoctorIds: true,
          tickerText: true,
          screenName: true,
        },
      });

      if (!screen || screen.status !== 'PAIRED' || !screen.hospitalId) {
        return NextResponse.json(
          { success: false, code: 'UNPAIRED', error: 'TV screen is not paired to any hospital.' },
          { status: 403 }
        );
      }

      let parsedVisibleIds: string[] | null = null;
      if (screen.visibleDoctorIds) {
        try {
          const arr = JSON.parse(screen.visibleDoctorIds);
          if (Array.isArray(arr) && arr.length > 0) {
            parsedVisibleIds = arr.filter((id: any) => typeof id === 'string').slice(0, 6);
          }
        } catch {}
      }

      // Lock strictly to the paired hospital (prevents cross-hospital mismatch)
      hospitalIdParam = screen.hospitalId;
      tvScreenInfo = {
        id: screen.id,
        screenName: screen.screenName,
        doctorId: screen.doctorId,
        visibleDoctorIds: parsedVisibleIds,
        tickerText: screen.tickerText || '',
      };

      // Update heartbeat asynchronously
      db.tvDisplayScreen
        .update({ where: { id: screen.id }, data: { lastSeenAt: new Date() } })
        .catch(() => {});
    }

    if (strict && !hospitalIdParam && !hospitalSlug) {
      return NextResponse.json(
        { success: false, code: 'MISSING_HOSPITAL', error: 'No hospital or TV pairing specified.' },
        { status: 400 }
      );
    }

    // Fast parallel fetch when hospitalId is known (1 DB roundtrip instead of 4)
    let hospital: any = null;
    let doctors: any[] = [];
    let appointments: any[] = [];

    const doctorSelect = {
      id: true,
      name: true,
      degrees: true,
      specialization: true,
      consultationFee: true,
      chamberRoom: true,
      phone: true,
      hospitalId: true,
      createdAt: true,
      department: { select: { id: true, nameBn: true, nameEn: true } },
    } as const;

    if (hospitalIdParam) {
      const [hospRes, docsRes, apptsRes] = await Promise.all([
        db.hospital.findUnique({
          where: { id: hospitalIdParam },
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            phone: true,
            noticeText: true,
            description: true,
            district: {
              select: {
                nameBn: true,
                nameEn: true,
                division: { select: { nameBn: true, nameEn: true } },
              },
            },
          },
        }),
        db.doctor.findMany({
          where: {
            OR: [
              { hospitalId: hospitalIdParam },
              { schedules: { some: { hospitalId: hospitalIdParam, approvalStatus: 'APPROVED' } } },
            ],
            status: 'ACTIVE',
          },
          select: {
            ...doctorSelect,
            schedules: {
              where: { hospitalId: hospitalIdParam },
              select: { id: true, hospitalId: true, roomNumber: true, consultationFee: true },
            },
          },
          orderBy: { name: 'asc' },
        }),
        db.appointment.findMany({
          where: {
            appointmentDate: date,
            OR: [
              { hospitalId: hospitalIdParam },
              { hospitalId: null, doctor: { hospitalId: hospitalIdParam } },
            ],
          },
          orderBy: { serialNumber: 'asc' },
        }),
      ]);

      hospital = hospRes;
      doctors = docsRes;
      const doctorIdSet = new Set(docsRes.map((d) => d.id));
      appointments = apptsRes.filter((a) => doctorIdSet.has(a.doctorId));
    } else {
      if (hospitalSlug) {
        hospital = await db.hospital.findUnique({
          where: { slug: hospitalSlug },
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            phone: true,
            noticeText: true,
            description: true,
            district: {
              select: {
                nameBn: true,
                nameEn: true,
                division: { select: { nameBn: true, nameEn: true } },
              },
            },
          },
        });
      }

      if (!hospital) {
        hospital = await db.hospital.findFirst({
          where: { status: 'ACTIVE' },
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            phone: true,
            noticeText: true,
            description: true,
            district: {
              select: {
                nameBn: true,
                nameEn: true,
                division: { select: { nameBn: true, nameEn: true } },
              },
            },
          },
        });
      }

      if (hospital) {
        const [docsRes, apptsRes] = await Promise.all([
          db.doctor.findMany({
            where: {
              OR: [
                { hospitalId: hospital.id },
                { schedules: { some: { hospitalId: hospital.id, approvalStatus: 'APPROVED' } } },
              ],
              status: 'ACTIVE',
            },
            select: {
              ...doctorSelect,
              schedules: {
                where: { hospitalId: hospital.id },
                select: { id: true, hospitalId: true, roomNumber: true, consultationFee: true },
              },
            },
            orderBy: { name: 'asc' },
          }),
          db.appointment.findMany({
            where: {
              appointmentDate: date,
              OR: [
                { hospitalId: hospital.id },
                { hospitalId: null, doctor: { hospitalId: hospital.id } },
              ],
            },
            orderBy: { serialNumber: 'asc' },
          }),
        ]);

        doctors = docsRes;
        const doctorIdSet = new Set(docsRes.map((d) => d.id));
        appointments = apptsRes.filter((a) => doctorIdSet.has(a.doctorId));
      }
    }

    if (!hospital) {
      return NextResponse.json({ success: false, error: 'কোনো সক্রিয় হাসপাতাল পাওয়া যায়নি।' }, { status: 404 });
    }

    // Strict authorization when not using a paired TV deviceToken
    if (!deviceToken) {
      const doctorSessionId = getDoctorSessionId();
      const userSession = doctorSessionId ? null : await getSession().catch(() => null);
      const isSuper = Boolean(
        userSession && ['SUPER_ADMIN', 'OWNER_ADMIN'].includes(userSession.role)
      );
      const isHospitalMatch = Boolean(
        userSession &&
          ['HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role) &&
          userSession.hospitalId === hospital.id
      );
      const isAffiliatedDoctor = Boolean(
        doctorSessionId && doctors.some((d) => d.id === doctorSessionId)
      );

      if (!isSuper && !isHospitalMatch && !isAffiliatedDoctor) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized' },
          { status: userSession || doctorSessionId ? 403 : 401, headers: { 'Cache-Control': 'private, no-store' } }
        );
      }
    }

    // Group appointments by doctor
    const apptMap: Record<string, any[]> = {};
    for (const appt of appointments) {
      if (!apptMap[appt.doctorId]) apptMap[appt.doctorId] = [];
      apptMap[appt.doctorId].push(appt);
    }

    let totalToday = 0;
    let waitingToday = 0;
    let callingToday = 0;
    let inConsultationToday = 0;
    let completedToday = 0;
    let totalRevenueToday = 0;

    const doctorQueues = doctors.map((doc) => {
      const v = doc.createdAt ? new Date(doc.createdAt).getTime() : 1;
      const docWithPhoto = {
        ...doc,
        photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(doc.id)}&v=${v}`,
      };
      const docAppts = apptMap[doc.id] || [];
      const total = docAppts.length;
      const waiting = docAppts.filter((a) => a.queueStatus === 'WAITING').length;
      const calling = docAppts.filter((a) => a.queueStatus === 'CALLING');
      const inConsultation = docAppts.filter((a) => a.queueStatus === 'IN_CONSULTATION');
      const completed = docAppts.filter((a) => a.queueStatus === 'COMPLETED').length;
      const skipped = docAppts.filter((a) => a.queueStatus === 'SKIPPED').length;
      const cancelled = docAppts.filter((a) => a.queueStatus === 'CANCELLED').length;

      // Dynamically resolve room number and fee for this specific hospital
      const hospitalSchedule = (doc.schedules || []).find((s: any) => s.hospitalId === hospital.id) || (doc.schedules || [])[0];
      const chamberRoom = hospitalSchedule?.roomNumber || doc.chamberRoom || '';
      const consultationFee = hospitalSchedule?.consultationFee ?? doc.consultationFee ?? 500;

      // Currently active serial: either currently in consultation or currently calling
      const activeAppt = inConsultation[0] || calling[0] || null;
      const runningSerial = activeAppt ? activeAppt.serialNumber : null;

      totalToday += total;
      waitingToday += waiting;
      callingToday += calling.length;
      inConsultationToday += inConsultation.length;
      completedToday += completed;
      totalRevenueToday += completed * consultationFee;

      return {
        id: doc.id,
        name: doc.name,
        specialization: doc.specialization,
        degrees: doc.degrees,
        chamberRoom,
        consultationFee,
        phone: doc.phone,
        photoUrl: docWithPhoto.photoUrl,
        department: doc.department,
        schedules: doc.schedules,
        stats: {
          total,
          waiting,
          calling: calling.length,
          inConsultation: inConsultation.length,
          completed,
          skipped,
          cancelled,
        },
        runningSerial,
        activeAppointment: activeAppt,
        appointments: docAppts,
      };
    });

    // Load matching CD Doctors brand/ad tickers (Global, Division, District, Hospital)
    let brandTickers: string[] = [];
    try {
      const distBn = hospital?.district?.nameBn || '';
      const distEn = hospital?.district?.nameEn || '';
      const divBn = hospital?.district?.division?.nameBn || '';
      const divEn = hospital?.district?.division?.nameEn || '';

      const orConditions: any[] = [
        { scope: 'GLOBAL' },
        { scope: 'HOSPITAL', targetHospitalId: hospital.id },
      ];
      if (distBn) orConditions.push({ scope: 'DISTRICT', targetDistrict: distBn });
      if (distEn && distEn !== distBn) orConditions.push({ scope: 'DISTRICT', targetDistrict: distEn });
      if (divBn) orConditions.push({ scope: 'DIVISION', targetDivision: divBn });
      if (divEn && divEn !== divBn) orConditions.push({ scope: 'DIVISION', targetDivision: divEn });

      const matchedAds = await db.tvAdTicker.findMany({
        where: {
          isActive: true,
          OR: orConditions,
        },
        select: { scope: true, text: true },
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
      });

      // Strict Priority Rule: Hospital > District > Division > Global
      const hospitalAds = matchedAds.filter((a) => a.scope === 'HOSPITAL');
      const districtAds = matchedAds.filter((a) => a.scope === 'DISTRICT');
      const divisionAds = matchedAds.filter((a) => a.scope === 'DIVISION');
      const globalAds = matchedAds.filter((a) => a.scope === 'GLOBAL');

      const winningAds =
        hospitalAds.length > 0
          ? hospitalAds
          : districtAds.length > 0
          ? districtAds
          : divisionAds.length > 0
          ? divisionAds
          : globalAds;

      brandTickers = winningAds
        .map((a) => a.text.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
    } catch {
      brandTickers = [];
    }

    return NextResponse.json(
      {
        success: true,
        hospital: {
          id: hospital.id,
          name: hospital.name,
          slug: hospital.slug,
          address: hospital.address,
          phone: hospital.phone,
          noticeText: hospital.noticeText || '',
          description: hospital.description || '',
        },
        brandTickers,
        tvScreen: tvScreenInfo,
        date,
        overallStats: {
          totalToday,
          waitingToday,
          callingToday,
          inConsultationToday,
          completedToday,
          totalRevenueToday,
          totalDoctors: doctors.length,
        },
        doctors: doctorQueues,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error: any) {
    console.error('Hospital reception queue error:', error);
    return NextResponse.json({ success: false, error: error.message || 'সার্ভার ত্রুটি হয়েছে।' }, { status: 500 });
  }
}

// POST: Rapid Walk-in or Phone Booking for any doctor
export async function POST(request: Request) {
  try {
    const doctorSessionId = getDoctorSessionId();
    const userSession = doctorSessionId ? null : await getSession();
    const isStaff = Boolean(
      userSession &&
        ['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role)
    );
    if (!doctorSessionId && !isStaff) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      hospitalId,
      doctorId,
      patientName,
      patientPhone,
      patientAge,
      patientGender,
      appointmentDate,
      visitReason,
      isWalkIn = true,
    } = body;

    if (!doctorId || !patientName || !String(patientName).trim()) {
      return NextResponse.json(
        { success: false, error: 'ডাক্তার ও রোগীর নাম আবশ্যক।' },
        { status: 400 }
      );
    }

    const cleanPhone = typeof patientPhone === 'string' && patientPhone.trim() ? patientPhone.trim() : '';
    const date = appointmentDate || new Date().toISOString().split('T')[0];

    const [doctor, targetHospital, lastAppt] = await Promise.all([
      db.doctor.findUnique({
        where: { id: doctorId },
        select: {
          id: true,
          name: true,
          specialization: true,
          degrees: true,
          consultationFee: true,
          chamberRoom: true,
          chamberAddress: true,
          hospitalId: true,
          hospital: { select: { id: true, name: true, address: true, phone: true } },
          schedules: {
            select: {
              id: true,
              hospitalId: true,
              dayOfWeek: true,
              startTime: true,
              slotDurationMinutes: true,
              roomNumber: true,
              consultationFee: true,
            },
          },
        },
      }),
      hospitalId
        ? db.hospital.findUnique({
            where: { id: hospitalId },
            select: { id: true, name: true, address: true, phone: true },
          })
        : Promise.resolve(null),
      db.appointment.findFirst({
        where: {
          doctorId,
          appointmentDate: date,
          ...(hospitalId
            ? {
                OR: [{ hospitalId }, { hospitalId: null }],
              }
            : {}),
        },
        orderBy: { serialNumber: 'desc' },
        select: { serialNumber: true },
      }),
    ]);

    if (!doctor) {
      return NextResponse.json({ success: false, error: 'ডাক্তার খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    const targetHospitalId = hospitalId || doctor.hospitalId;

    const isSuper = Boolean(userSession && ['SUPER_ADMIN', 'OWNER_ADMIN'].includes(userSession.role));
    let isHospitalMatch = Boolean(
      userSession &&
        ['HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role) &&
        targetHospitalId &&
        userSession.hospitalId === targetHospitalId
    );
    if (
      !isSuper &&
      !isHospitalMatch &&
      userSession &&
      ['HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role) &&
      !targetHospitalId &&
      userSession.hospitalId
    ) {
      isHospitalMatch = doctor.schedules.some((s) => s.hospitalId === userSession.hospitalId);
    }
    const isDoctorOwner = Boolean(doctorSessionId && doctorSessionId === doctorId);
    if (!isSuper && !isHospitalMatch && !isDoctorOwner) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const dateObj = new Date(date);
    const dayOfWeek = dateObj.getDay();
    const schedule =
      doctor.schedules.find((s) => s.hospitalId === targetHospitalId && s.dayOfWeek === dayOfWeek) ||
      doctor.schedules.find((s) => s.hospitalId === targetHospitalId) ||
      doctor.schedules.find((s) => s.dayOfWeek === dayOfWeek) ||
      doctor.schedules[0];

    const resolvedRoom = schedule?.roomNumber || doctor.chamberRoom || '';
    const resolvedFee = schedule?.consultationFee ?? doctor.consultationFee ?? 500;
    const resolvedHospitalName = targetHospital?.name || doctor.hospital?.name || doctor.chamberAddress || 'হাসপাতাল চেম্বার';
    const resolvedHospitalAddress = targetHospital?.address || doctor.hospital?.address || '';

    const nextSerial = (lastAppt?.serialNumber || 0) + 1;

    let estimatedTimeStr = '';
    let calculatedTimeSlot = '16:00';

    if (schedule && schedule.startTime) {
      const [sH, sM] = schedule.startTime.split(':').map(Number);
      const duration = schedule.slotDurationMinutes || 15;
      const totalMinutes = sH * 60 + sM + (nextSerial - 1) * duration;
      const calcH = Math.floor(totalMinutes / 60);
      const calcM = totalMinutes % 60;
      calculatedTimeSlot = `${calcH.toString().padStart(2, '0')}:${calcM.toString().padStart(2, '0')}`;
      estimatedTimeStr = formatBanglaTime(calculatedTimeSlot);
    }

    const dateStr = date.replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const appointmentCode = `APT-${dateStr}-${nextSerial.toString().padStart(2, '0')}-${randomSuffix}`;

    const newAppointment = await db.appointment.create({
      data: {
        appointmentCode,
        serialNumber: nextSerial,
        doctorId,
        hospitalId: targetHospitalId,
        patientName: String(patientName).trim(),
        patientPhone: cleanPhone,
        patientAge: Number(patientAge) || 28,
        patientGender: patientGender || 'Male',
        visitReason: visitReason || (isWalkIn ? 'চেম্বার ওয়াক-ইন ভিজিট' : 'ফোন বুকিং'),
        appointmentDate: date,
        timeSlot: calculatedTimeSlot,
        estimatedTime: estimatedTimeStr,
        chamberName: resolvedHospitalName,
        scheduleId: schedule?.id || null,
        isWalkIn,
        status: 'CONFIRMED',
        queueStatus: 'WAITING',
        paymentStatus: 'PENDING',
      },
    });

    if (cleanPhone) {
      createAppointmentNotification({
        patientPhone: cleanPhone,
        patientName: String(patientName).trim(),
        doctorName: doctor.name,
        hospitalName: resolvedHospitalName,
        serialNumber: newAppointment.serialNumber ?? 1,
        appointmentCode: newAppointment.appointmentCode,
        appointmentDate: date,
        roomNumber: resolvedRoom,
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      message: `সিরিয়াল নং ${newAppointment.serialNumber} সফলভাবে নিশ্চিত হয়েছে!`,
      appointment: newAppointment,
      doctor: {
        id: doctor.id,
        name: doctor.name,
        specialization: doctor.specialization,
        degrees: doctor.degrees,
        chamberRoom: resolvedRoom,
        consultationFee: resolvedFee,
        hospitalName: resolvedHospitalName,
        hospitalAddress: resolvedHospitalAddress,
      },
    });
  } catch (error: any) {
    console.error('Fast booking error:', error);
    return NextResponse.json({ success: false, error: error.message || 'বুকিং সম্পন্ন করা সম্ভব হয়নি।' }, { status: 500 });
  }
}

// PATCH: Update Appointment Queue Status (CALLING, IN_CONSULTATION, COMPLETED, SKIPPED, CANCELLED)
export async function PATCH(request: Request) {
  try {
    const doctorSessionId = getDoctorSessionId();
    const userSession = doctorSessionId ? null : await getSession();
    const isStaff = Boolean(
      userSession &&
        ['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role)
    );
    if (!doctorSessionId && !isStaff) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { appointmentId, queueStatus } = body;

    if (!appointmentId || !queueStatus) {
      return NextResponse.json(
        { success: false, error: 'অ্যাপয়েন্টমেন্ট আইডি ও নতুন স্ট্যাটাস আবশ্যক।' },
        { status: 400 }
      );
    }

    const now = new Date();
    const dataToUpdate: any = { queueStatus };
    if (queueStatus === 'CALLING') {
      dataToUpdate.calledAt = now;
    } else if (queueStatus === 'COMPLETED') {
      dataToUpdate.completedAt = now;
      dataToUpdate.status = 'COMPLETED';
      dataToUpdate.paymentStatus = 'PAID';
    } else if (queueStatus === 'CANCELLED') {
      dataToUpdate.status = 'CANCELLED';
    } else if (queueStatus === 'WAITING') {
      dataToUpdate.status = 'CONFIRMED';
    }

    const target = await db.appointment.findUnique({
      where: { id: appointmentId },
      select: { id: true, doctorId: true, hospitalId: true, appointmentDate: true },
    });

    if (!target) {
      return NextResponse.json({ success: false, error: 'অ্যাপয়েন্টমেন্ট পাওয়া যায়নি।' }, { status: 404 });
    }

    const isSuper = Boolean(userSession && ['SUPER_ADMIN', 'OWNER_ADMIN'].includes(userSession.role));
    let isHospitalMatch = Boolean(
      userSession &&
        ['HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role) &&
        target.hospitalId &&
        userSession.hospitalId === target.hospitalId
    );
    if (
      !isSuper &&
      !isHospitalMatch &&
      userSession &&
      ['HOSPITAL_ADMIN', 'HOSPITAL_STAFF'].includes(userSession.role) &&
      !target.hospitalId &&
      userSession.hospitalId
    ) {
      const affiliated = await db.doctor.findFirst({
        where: {
          id: target.doctorId,
          OR: [
            { hospitalId: userSession.hospitalId },
            { schedules: { some: { hospitalId: userSession.hospitalId, approvalStatus: 'APPROVED' } } },
          ],
        },
        select: { id: true },
      });
      isHospitalMatch = Boolean(affiliated);
    }
    const isDoctorOwner = Boolean(doctorSessionId && target.doctorId === doctorSessionId);
    if (!isSuper && !isHospitalMatch && !isDoctorOwner) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    let updated: any;
    if (queueStatus === 'CALLING') {
      const [, updatedAppt] = await db.$transaction([
        db.appointment.updateMany({
          where: {
            doctorId: target.doctorId,
            appointmentDate: target.appointmentDate,
            id: { not: target.id },
            queueStatus: { in: ['CALLING', 'IN_CONSULTATION'] },
          },
          data: {
            queueStatus: 'COMPLETED',
            status: 'COMPLETED',
            paymentStatus: 'PAID',
            completedAt: now,
          },
        }),
        db.appointment.update({
          where: { id: appointmentId },
          data: dataToUpdate,
          include: {
            doctor: {
              select: {
                id: true,
                name: true,
                chamberRoom: true,
              },
            },
          },
        }),
      ]);
      updated = updatedAppt;
    } else {
      updated = await db.appointment.update({
        where: { id: appointmentId },
        data: dataToUpdate,
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              chamberRoom: true,
            },
          },
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'স্ট্যাটাস আপডেট সফল হয়েছে।',
      appointment: updated,
    });
  } catch (error: any) {
    console.error('Status update error:', error);
    return NextResponse.json({ success: false, error: error.message || 'স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।' }, { status: 500 });
  }
}
