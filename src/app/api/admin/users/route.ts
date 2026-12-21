import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN', 'HOSPITAL_ADMIN']);

    const users = await db.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
        hospital: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Failed to fetch admin users:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();
    const { name, email, phone, password, role } = body;

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' && phone.trim() ? phone.trim() : null;
    const targetRole = role === 'OWNER_ADMIN' ? 'OWNER_ADMIN' : 'SUPER_ADMIN';

    if (!cleanName || !cleanEmail || !password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required.' },
        { status: 400 }
      );
    }

    if (typeof password !== 'string' || password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const existing = await db.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const newAdmin = await db.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash,
        role: targetRole,
        hospitalId: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Best-effort audit log
    try {
      const actorExists = await db.user.findUnique({ where: { id: session.userId }, select: { id: true } });
      if (actorExists) {
        await db.auditLog.create({
          data: {
            userId: session.userId,
            action: 'CREATE_ADMIN',
            details: `Created ${targetRole} account for ${cleanEmail} (ID: ${newAdmin.id})`,
          },
        });
      }
    } catch {}

    return NextResponse.json({
      success: true,
      user: newAdmin,
      message: 'New admin account created successfully.',
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Failed to create admin user:', error);
    return NextResponse.json({ success: false, error: 'Failed to create admin user.' }, { status: 500 });
  }
}
