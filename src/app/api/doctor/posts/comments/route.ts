import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, getDoctorSessionId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// 1. GET: Fetch comments for a post using parameterized Prisma queries
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const postId = searchParams.get('postId')?.trim();
    const sort = searchParams.get('sort') || 'newest'; // 'newest' | 'popular'

    if (!postId) {
      return NextResponse.json({ success: false, error: 'postId is required' }, { status: 400 });
    }

    const orderBy =
      sort === 'popular'
        ? [{ likesCount: 'desc' as const }, { createdAt: 'desc' as const }]
        : [{ createdAt: 'desc' as const }];

    const [topComments, totalCount] = await Promise.all([
      db.doctorPostComment.findMany({
        where: { postId, parentId: null },
        orderBy,
        include: {
          replies: {
            orderBy: { createdAt: 'asc' },
          },
          _count: {
            select: { replies: true },
          },
        },
      }),
      db.doctorPostComment.count({ where: { postId } }),
    ]);

    return NextResponse.json(
      {
        success: true,
        count: totalCount,
        comments: topComments,
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

// 2. POST: Create a new comment or reply
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { postId, content, parentId } = body;

    if (!postId || !content || !String(content).trim()) {
      return NextResponse.json(
        { success: false, error: 'Post ID and comment text are required.' },
        { status: 400 }
      );
    }

    let userName = 'Anonymous Patient';
    let userAvatar: string | null =
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';
    let userId: string | null = null;

    const session = await getSession().catch(() => null);
    const doctorSessionId = getDoctorSessionId();

    if (session?.userId) {
      userName = session.name || 'User';
      userId = session.userId;
    } else if (doctorSessionId) {
      const doc = await db.doctor
        .findUnique({
          where: { id: doctorSessionId },
          select: { id: true, name: true, createdAt: true },
        })
        .catch(() => null);
      if (doc) {
        userName = doc.name;
        userAvatar = `/api/media/image?type=doctor-photo&id=${encodeURIComponent(doc.id)}&v=${doc.createdAt ? new Date(doc.createdAt).getTime() : 1}`;
        userId = doc.id;
      }
    }

    const cleanPostId = String(postId).trim();
    const cleanContent = String(content).trim();
    const cleanParentId = parentId ? String(parentId).trim() : null;

    const created = await db.doctorPostComment.create({
      data: {
        postId: cleanPostId,
        userId,
        userName,
        userAvatar,
        content: cleanContent,
        parentId: cleanParentId,
        likesCount: 0,
        dislikesCount: 0,
      },
    });

    await db.doctorPost
      .update({
        where: { id: cleanPostId },
        data: { sharesCount: { increment: 1 } },
      })
      .catch(() => {});

    return NextResponse.json({
      success: true,
      comment: {
        ...created,
        replies: [],
        _count: { replies: 0 },
      },
    });
  } catch (error) {
    console.error('Error creating comment:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to post comment' },
      { status: 500 }
    );
  }
}

// 3. PATCH: Reaction on a comment (Like, Unlike, Dislike, Undislike) — PostgreSQL safe
export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { commentId, action } = body;

    if (!commentId || !action) {
      return NextResponse.json(
        { success: false, error: 'Comment ID and action are required.' },
        { status: 400 }
      );
    }

    const cleanId = String(commentId).trim();
    const existing = await db.doctorPostComment.findUnique({
      where: { id: cleanId },
      select: { id: true, likesCount: true, dislikesCount: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Comment not found.' },
        { status: 404 }
      );
    }

    let data: { likesCount?: number; dislikesCount?: number };
    if (action === 'LIKE') {
      data = { likesCount: existing.likesCount + 1 };
    } else if (action === 'UNLIKE') {
      data = { likesCount: Math.max(0, existing.likesCount - 1) };
    } else if (action === 'DISLIKE') {
      data = { dislikesCount: existing.dislikesCount + 1 };
    } else if (action === 'UNDISLIKE') {
      data = { dislikesCount: Math.max(0, existing.dislikesCount - 1) };
    } else {
      return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }

    const updated = await db.doctorPostComment.update({
      where: { id: cleanId },
      data,
      select: { likesCount: true, dislikesCount: true },
    });

    return NextResponse.json({
      success: true,
      likesCount: updated.likesCount,
      dislikesCount: updated.dislikesCount,
    });
  } catch (error) {
    console.error('Error updating comment reaction:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update reaction' },
      { status: 500 }
    );
  }
}
