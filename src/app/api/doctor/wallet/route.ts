import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDoctorSessionId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const doctorId = getDoctorSessionId();

    if (!doctorId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const doctor = await db.doctor.findUnique({
      where: { id: doctorId },
      select: {
        id: true,
        name: true,
        walletBalance: true,
        walletTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!doctor) {
      return NextResponse.json({ success: false, error: 'Doctor not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      wallet_balance: doctor.walletBalance,
      transactions: doctor.walletTransactions,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const doctorId = getDoctorSessionId();

    if (!doctorId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { amount, method, senderPhone, trxId } = body;

    const rechargeAmount = parseInt(amount, 10);
    if (!rechargeAmount || rechargeAmount <= 0) {
      return NextResponse.json({ success: false, error: 'সঠিক রিচার্জ পরিমাণ (BDT) প্রদান করুন।' }, { status: 400 });
    }

    const generatedTrxId = trxId
      ? String(trxId).trim()
      : `TRX-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const doctor = await db.doctor.findUnique({
      where: { id: doctorId },
      select: { id: true, walletBalance: true },
    });

    if (!doctor) {
      return NextResponse.json({ success: false, error: 'Doctor not found' }, { status: 404 });
    }

    // Security: Do NOT auto-credit walletBalance from unverified client requests.
    // Record as PENDING for payment gateway / admin verification.
    const transaction = await db.walletTransaction.create({
      data: {
        doctorId,
        amount: rechargeAmount,
        type: 'CREDIT',
        method: method ? String(method).trim() : 'BKASH',
        senderPhone: senderPhone ? String(senderPhone).trim() : '',
        trxId: generatedTrxId,
        notes: `${method || 'bKash'} ওয়ালেট রিচার্জ রিকোয়েস্ট (যাচাইয়ের অপেক্ষায়)`,
        status: 'PENDING',
      },
    });

    return NextResponse.json({
      success: true,
      pending: true,
      message: `৳${rechargeAmount} টাকা রিচার্জের রিকোয়েস্ট জমা হয়েছে। পেমেন্ট যাচাই শেষে আপনার ওয়ালেটে ব্যালেন্স যুক্ত হবে।`,
      wallet_balance: doctor.walletBalance,
      transaction,
    });
  } catch (error: any) {
    console.error('Wallet recharge error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
