import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  requireAuth,
  hashPassword,
  comparePassword,
  signToken,
  AUTH_COOKIE_NAME,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();
    const { currentPassword, newPassword, targetUserId } = body;

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(newPassword);

    // Case 1: Resetting another System Admin's password from User Accounts table
    if (targetUserId && targetUserId !== session.userId) {
      const targetUser = await db.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) {
        return NextResponse.json({ success: false, error: 'Target admin user not found.' }, { status: 404 });
      }
      if (targetUser.role !== 'SUPER_ADMIN' && targetUser.role !== 'OWNER_ADMIN') {
        return NextResponse.json(
          { success: false, error: 'Only admin passwords can be reset from this endpoint.' },
          { status: 400 }
        );
      }

      await db.user.update({
        where: { id: targetUser.id },
        data: { passwordHash: newHash },
      });

      return NextResponse.json({
        success: true,
        message: `Password updated for ${targetUser.email}.`,
      });
    }

    // Case 2: Changing currently logged-in admin's own password
    if (!currentPassword || typeof currentPassword !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Current password is required.' },
        { status: 400 }
      );
    }

    let dbUser = await db.user.findFirst({
      where: {
        OR: [
          { id: session.userId },
          ...(session.email ? [{ email: session.email.toLowerCase() }] : []),
        ],
      },
    });

    if (dbUser) {
      if (dbUser.passwordHash) {
        const isValid = await comparePassword(currentPassword, dbUser.passwordHash);
        if (!isValid) {
          return NextResponse.json(
            { success: false, error: 'Current password is incorrect.' },
            { status: 401 }
          );
        }
      }

      await db.user.update({
        where: { id: dbUser.id },
        data: { passwordHash: newHash },
      });

      return NextResponse.json({
        success: true,
        message: 'Admin password updated successfully.',
      });
    }

    // Fallback: If logged in via unseeded 'super-admin-root', persist real User record now
    if (session.userId === 'super-admin-root') {
      if (currentPassword !== 'admin123') {
        return NextResponse.json(
          { success: false, error: 'Current password is incorrect.' },
          { status: 401 }
        );
      }

      dbUser = await db.user.create({
        data: {
          name: session.name || 'CD Doctors Owner Admin',
          email: (session.email || 'admin@cddoctors.com').toLowerCase(),
          phone: '01700000000',
          passwordHash: newHash,
          role: 'SUPER_ADMIN',
          hospitalId: null,
          district: session.district || 'চুয়াডাঙ্গা',
        },
      });

      const refreshedToken = signToken({
        userId: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role as any,
        hospitalId: dbUser.hospitalId,
        district: dbUser.district,
      });

      const response = NextResponse.json({
        success: true,
        message: 'Admin password updated successfully.',
      });

      response.cookies.set(AUTH_COOKIE_NAME, refreshedToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60,
        path: '/',
      });

      return response;
    }

    return NextResponse.json({ success: false, error: 'Admin user record not found.' }, { status: 404 });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Failed to change admin password:', error);
    return NextResponse.json({ success: false, error: 'Failed to change password.' }, { status: 500 });
  }
}
