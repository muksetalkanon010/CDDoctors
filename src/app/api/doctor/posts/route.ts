import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { sendWebPushNotification } from '@/lib/webPush';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { getSession, getDoctorSessionId } from '@/lib/auth';
import { cookies } from 'next/headers';
import crypto from 'crypto';

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = url.match(regExp);
  return match && match[1] ? match[1] : null;
}

// 1. GET: Fetch posts for a doctor
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get('doctorId');

    if (!doctorId) {
      return NextResponse.json({ success: false, error: 'doctorId is required' }, { status: 400 });
    }

    const doctor = await db.doctor.findFirst({
      where: {
        OR: [{ id: doctorId }, { slug: doctorId }],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
        specialization: true,
        degrees: true,
        followersCount: true,
      },
    });

    if (!doctor) {
      return NextResponse.json({ success: false, error: 'Doctor not found' }, { status: 404 });
    }

    const posts = await db.doctorPost.findMany({
      where: {
        doctorId: doctor.id,
        isPublished: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedPosts = await Promise.all(
      posts.map(async (p: any) => {
        const realCommentsCount = await db.doctorPostComment
          .count({ where: { postId: p.id } })
          .catch(() => 0);
        return {
          ...p,
          helpfulCount: p.helpfulCount || 0,
          sharesCount: realCommentsCount,
          commentsCount: realCommentsCount,
        };
      })
    );

    const safeDoctor = {
      id: doctor.id,
      name: doctor.name,
      slug: doctor.slug,
      photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(doctor.id)}&v=${doctor.createdAt ? new Date(doctor.createdAt).getTime() : 1}`,
      specialization: doctor.specialization,
      degrees: doctor.degrees,
      followersCount: doctor.followersCount,
    };

    const session = await getSession().catch(() => null);
    let isFollowing = false;
    if (session?.userId) {
      const followRow = await db.doctorFollow
        .findUnique({
          where: { userId_doctorId: { userId: session.userId, doctorId: doctor.id } },
          select: { id: true },
        })
        .catch(() => null);
      isFollowing = Boolean(followRow);
    }

    return NextResponse.json(
      {
        success: true,
        doctor: safeDoctor,
        followersCount: doctor.followersCount ?? 0,
        isFollowing,
        posts: formattedPosts,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    console.error('Error fetching doctor posts:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Failed to fetch doctor posts' }, { status: 500 });
  }
}

// 2. POST: Create a new health awareness post
export async function POST(request: Request) {
  try {
    const sessionDoctorId = getDoctorSessionId();
    const adminSession = sessionDoctorId ? null : await getSession().catch(() => null);
    const isAdmin = Boolean(
      adminSession && ['SUPER_ADMIN', 'OWNER_ADMIN'].includes(adminSession.role)
    );
    if (!sessionDoctorId && !isAdmin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { doctorId, content, mediaType = 'NONE', mediaUrl, videoTitle } = body;

    if (!doctorId || !content || !content.trim()) {
      return NextResponse.json(
        { success: false, error: 'ডাক্তারের আইডি এবং পোস্টের বিষয়বস্তু আবশ্যক।' },
        { status: 400 }
      );
    }

    const doctor = await db.doctor.findFirst({
      where: {
        OR: [{ id: doctorId }, { slug: doctorId }],
      },
      select: { id: true, name: true, slug: true },
    });

    if (!doctor) {
      return NextResponse.json({ success: false, error: 'ডাক্তার পাওয়া যায়নি।' }, { status: 404 });
    }

    if (sessionDoctorId !== doctor.id && !isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    let finalMediaType = mediaType;
    let finalMediaUrl = mediaUrl ? mediaUrl.trim() : null;

    // Check if mediaUrl is a YouTube or Facebook URL
    if (finalMediaUrl) {
      const ytId = extractYouTubeId(finalMediaUrl);
      if (ytId) {
        finalMediaType = 'YOUTUBE';
        finalMediaUrl = ytId;
      } else if (
        finalMediaUrl.includes('facebook.com') ||
        finalMediaUrl.includes('fb.watch') ||
        finalMediaUrl.includes('fb.com')
      ) {
        finalMediaType = 'FACEBOOK';
      }
    }

    const post = await db.doctorPost.create({
      data: {
        doctorId: doctor.id,
        content: content.trim(),
        mediaType: finalMediaType,
        mediaUrl: finalMediaUrl,
        videoTitle: videoTitle ? videoTitle.trim() : null,
        helpfulCount: 0,
        sharesCount: 0,
        isPublished: true,
      },
    });

    revalidatePath('/health-tips');
    revalidatePath(`/doctors/${doctor.slug || doctor.id}`);

    // Notify all followers of this doctor (YouTube-style subscribe alert)
    try {
      const followers = await db.doctorFollow.findMany({
        where: { doctorId: doctor.id },
        select: { userId: true },
      });

      if (followers.length > 0) {
        const isVideo = finalMediaType === 'YOUTUBE' || finalMediaType === 'FACEBOOK';
        const notifTitle = isVideo
          ? `${doctor.name} একটি নতুন স্বাস্থ্য ভিডিও শেয়ার করেছেন`
          : `${doctor.name} একটি নতুন স্বাস্থ্য পরামর্শ পোস্ট করেছেন`;

        const rawSummary = (videoTitle && videoTitle.trim()) || content.trim();
        const notifSummary = rawSummary.length > 110 ? `${rawSummary.slice(0, 107)}...` : rawSummary;
        const postLink = `/health-tips?postId=${post.id}`;
        const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

        const followerIds = followers.map((f) => f.userId);

        await db.notification
          .createMany({
            data: followerIds.map((uid) => ({
              title: notifTitle,
              summary: notifSummary,
              type: 'doctor',
              link: postLink,
              actionText: isVideo ? 'ভিডিও দেখুন' : 'পোস্ট দেখুন',
              targetAudience: 'USER_PRIVATE',
              targetUserId: uid,
              isActive: true,
              expiresAt,
              createdBy: `DOCTOR_${doctor.id}`,
            })),
          })
          .catch(() => {});

        // Send Web Push to all subscribed devices of those followers
        const subs = await db.pushSubscription
          .findMany({ where: { userId: { in: followerIds } } })
          .catch(() => []);

        for (const sub of subs) {
          sendWebPushNotification(
            { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
            {
              title: notifTitle,
              body: notifSummary,
              url: postLink,
              tag: `doc-post-${post.id}`,
            }
          )
            .then((res) => {
              if (res.expired) {
                db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
              }
            })
            .catch(() => {});
        }
      }
    } catch (notifErr) {
      console.warn('Follower notification dispatch skipped:', notifErr);
    }

    return NextResponse.json({ success: true, post });
  } catch (error: any) {
    console.error('Error creating doctor post:', error);
    return NextResponse.json({ success: false, error: 'পোস্ট তৈরি করা যায়নি।' }, { status: 500 });
  }
}

// 3. PATCH: Reactions (Helpful, Follow, Share)
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { action, postId, doctorId } = body;

    // A. Helpful Reaction (Toggle on/off)
    if (action === 'HELPFUL' && postId) {
      const updatedPost = await db.doctorPost.update({
        where: { id: postId },
        data: {
          helpfulCount: { increment: 1 },
        },
      });
      return NextResponse.json({ success: true, helpfulCount: updatedPost.helpfulCount });
    }

    if (action === 'UNHELPFUL' && postId) {
      const post = await db.doctorPost.findUnique({ where: { id: postId }, select: { helpfulCount: true } });
      const newCount = Math.max(0, (post?.helpfulCount || 1) - 1);
      const updatedPost = await db.doctorPost.update({
        where: { id: postId },
        data: { helpfulCount: newCount },
      });
      return NextResponse.json({ success: true, helpfulCount: updatedPost.helpfulCount });
    }

    // B. Share Increment
    if (action === 'SHARE' && postId) {
      const updatedPost = await db.doctorPost.update({
        where: { id: postId },
        data: {
          sharesCount: { increment: 1 },
        },
      });
      return NextResponse.json({ success: true, sharesCount: updatedPost.sharesCount });
    }

    // C. Follow / Unfollow Doctor (Authentication required, tracked in DoctorFollow)
    if (action === 'FOLLOW' && doctorId) {
      const session = await getSession();
      if (!session?.userId) {
        return NextResponse.json({ success: false, error: 'ফলো করতে অনুগ্রহ করে লগইন করুন।' }, { status: 401 });
      }

      const existing = await db.doctorFollow.findUnique({
        where: { userId_doctorId: { userId: session.userId, doctorId } },
      });

      if (!existing) {
        const [, updatedDoc] = await db.$transaction([
          db.doctorFollow.create({
            data: { userId: session.userId, doctorId },
          }),
          db.doctor.update({
            where: { id: doctorId },
            data: { followersCount: { increment: 1 } },
            select: { followersCount: true },
          }),
        ]);
        return NextResponse.json({
          success: true,
          isFollowing: true,
          followersCount: updatedDoc.followersCount,
        });
      }

      const currentDoc = await db.doctor.findUnique({
        where: { id: doctorId },
        select: { followersCount: true },
      });
      return NextResponse.json({
        success: true,
        isFollowing: true,
        followersCount: currentDoc?.followersCount ?? 0,
      });
    }

    if (action === 'UNFOLLOW' && doctorId) {
      const session = await getSession();
      if (!session?.userId) {
        return NextResponse.json({ success: false, error: 'অনুগ্রহ করে লগইন করুন।' }, { status: 401 });
      }

      const existing = await db.doctorFollow.findUnique({
        where: { userId_doctorId: { userId: session.userId, doctorId } },
      });

      const doc = await db.doctor.findUnique({
        where: { id: doctorId },
        select: { followersCount: true },
      });

      if (existing) {
        const newCount = Math.max(0, (doc?.followersCount || 1) - 1);
        const [, updatedDoc] = await db.$transaction([
          db.doctorFollow.delete({
            where: { userId_doctorId: { userId: session.userId, doctorId } },
          }),
          db.doctor.update({
            where: { id: doctorId },
            data: { followersCount: newCount },
            select: { followersCount: true },
          }),
        ]);
        return NextResponse.json({
          success: true,
          isFollowing: false,
          followersCount: updatedDoc.followersCount,
        });
      }

      return NextResponse.json({
        success: true,
        isFollowing: false,
        followersCount: doc?.followersCount ?? 0,
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error updating doctor reaction:', error);
    return NextResponse.json({ success: false, error: 'অ্যাকশন সম্পন্ন করা যায়নি।' }, { status: 500 });
  }
}
