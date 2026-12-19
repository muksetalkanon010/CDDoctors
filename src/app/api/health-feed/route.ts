import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all'; // all | video | following
    const q = searchParams.get('q')?.trim() || '';
    const postId = searchParams.get('postId')?.trim() || '';

    const session = await getSession().catch(() => null);
    if (!session?.userId) {
      return NextResponse.json(
        { success: false, authenticated: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    let followedIds: string[] = [];

    const rows = await db.doctorFollow
      .findMany({
        where: { userId: session.userId },
        select: { doctorId: true },
      })
      .catch(() => []);
    followedIds = rows.map((r) => r.doctorId);

    if (filter === 'following' && !session?.userId) {
      return NextResponse.json(
        {
          success: true,
          authenticated: false,
          requiresLogin: true,
          posts: [],
          followedDoctorIds: [],
        },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const whereClause: any = {
      isPublished: true,
      doctor: { status: 'ACTIVE' },
    };

    if (filter === 'video') {
      whereClause.mediaType = { in: ['YOUTUBE', 'FACEBOOK'] };
    } else if (filter === 'blog') {
      whereClause.mediaType = { in: ['NONE', 'IMAGE'] };
    } else if (filter === 'following') {
      if (followedIds.length === 0) {
        return NextResponse.json(
          {
            success: true,
            authenticated: true,
            requiresLogin: false,
            posts: [],
            followedDoctorIds: [],
          },
          { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
        );
      }
      whereClause.doctorId = { in: followedIds };
    }

    if (q) {
      const tokens = q
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
        .slice(0, 6);

      if (tokens.length > 0) {
        whereClause.AND = tokens.map((token) => ({
          OR: [
            { content: { contains: token, mode: 'insensitive' } },
            { videoTitle: { contains: token, mode: 'insensitive' } },
            { doctor: { name: { contains: token, mode: 'insensitive' } } },
            { doctor: { specialization: { contains: token, mode: 'insensitive' } } },
            { doctor: { degrees: { contains: token, mode: 'insensitive' } } },
            { doctor: { treatedDiseases: { contains: token, mode: 'insensitive' } } },
          ],
        }));
      }
    }

    const rawPosts = await db.doctorPost.findMany({
      where: whereClause,
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            slug: true,
            degrees: true,
            specialization: true,
            photoUrl: true,
            followersCount: true,
            hospital: {
              select: { id: true, name: true },
            },
          },
        },
        _count: {
          select: { comments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    const followedSet = new Set(followedIds);
    let formatted = rawPosts.map((p: any) => ({
      id: p.id,
      doctorId: p.doctorId,
      content: p.content,
      mediaType: p.mediaType,
      mediaUrl: p.mediaUrl,
      videoTitle: p.videoTitle,
      helpfulCount: p.helpfulCount || 0,
      sharesCount: p.sharesCount || 0,
      commentsCount: p._count?.comments || 0,
      createdAt: p.createdAt,
      isFollowing: followedSet.has(p.doctorId),
      doctor: p.doctor,
    }));

    // If navigated from a notification with ?postId=..., bring that post to the top
    if (postId) {
      const idx = formatted.findIndex((p) => p.id === postId);
      if (idx > 0) {
        const [target] = formatted.splice(idx, 1);
        formatted = [target, ...formatted];
      }
    }

    return NextResponse.json(
      {
        success: true,
        authenticated: Boolean(session?.userId),
        requiresLogin: false,
        followedDoctorIds: followedIds,
        posts: formatted,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    console.error('Error loading health feed:', error);
    return NextResponse.json(
      { success: false, posts: [], error: 'Failed to load health feed' },
      { status: 500 }
    );
  }
}
