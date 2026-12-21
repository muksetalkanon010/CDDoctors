import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const targetId = params.id;

    if (!targetId) {
      return NextResponse.json({ success: false, error: 'User ID is required.' }, { status: 400 });
    }

    if (targetId === session.userId) {
      return NextResponse.json(
        { success: false, error: 'You cannot block your own account.' },
        { status: 400 }
      );
    }

    const target = await db.user.findUnique({
      where: { id: targetId },
      select: { id: true, name: true, email: true, role: true, isBlocked: true },
    });

    if (!target) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    if (target.role === 'SUPER_ADMIN') {
      return NextResponse.json(
        { success: false, error: 'System Super Admin accounts cannot be blocked.' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const nextBlocked =
      typeof body.isBlocked === 'boolean' ? body.isBlocked : !target.isBlocked;

    const updated = await db.user.update({
      where: { id: targetId },
      data: { isBlocked: nextBlocked },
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

    try {
      const actorExists = await db.user.findUnique({
        where: { id: session.userId },
        select: { id: true },
      });
      if (actorExists) {
        await db.auditLog.create({
          data: {
            userId: session.userId,
            action: nextBlocked ? 'BLOCK_USER' : 'UNBLOCK_USER',
            details: `${nextBlocked ? 'Blocked' : 'Unblocked'} user ${target.name} (${target.email}, ID: ${target.id})`,
          },
        });
      }
    } catch {}

    return NextResponse.json({
      success: true,
      user: updated,
      message: nextBlocked
        ? `${target.name} has been blocked and can no longer log in.`
        : `${target.name} has been unblocked.`,
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Failed to update user block status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update user status.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const targetId = params.id;

    if (!targetId) {
      return NextResponse.json({ success: false, error: 'User ID is required.' }, { status: 400 });
    }

    if (targetId === session.userId) {
      return NextResponse.json(
        { success: false, error: 'You cannot delete your own account.' },
        { status: 400 }
      );
    }

    const target = await db.user.findUnique({
      where: { id: targetId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!target) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    if (target.role === 'SUPER_ADMIN') {
      return NextResponse.json(
        { success: false, error: 'System Super Admin accounts cannot be deleted.' },
        { status: 403 }
      );
    }

    // Best-effort cleanup of related patient records before deleting User
    await (db as any).medicineReminderSchedule
      ?.deleteMany({ where: { userId: targetId } })
      .catch(() => null);
    await (db as any).prescriptionVaultItem
      ?.deleteMany({ where: { userId: targetId } })
      .catch(() => null);
    await (db as any).pushSubscription
      ?.deleteMany({ where: { userId: targetId } })
      .catch(() => null);
    await (db as any).bloodDonor
      ?.updateMany({ where: { userId: targetId }, data: { userId: null } })
      .catch(() => null);

    await db.user.delete({ where: { id: targetId } });

    try {
      const actorExists = await db.user.findUnique({
        where: { id: session.userId },
        select: { id: true },
      });
      if (actorExists) {
        await db.auditLog.create({
          data: {
            userId: session.userId,
            action: 'DELETE_USER',
            details: `Deleted user ${target.name} (${target.email}, ID: ${target.id})`,
          },
        });
      }
    } catch {}

    return NextResponse.json({
      success: true,
      message: `${target.name} has been permanently deleted.`,
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Failed to delete user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete user account.' },
      { status: 500 }
    );
  }
}
