import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const slides = await (db as any).heroSlide.findMany({
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
    });
    return NextResponse.json({ success: true, slides });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error fetching hero slides:', error);
    return NextResponse.json({ success: false, error: 'Failed to load hero slides.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const body = await request.json();

    const {
      category = 'CD DOCTORS',
      headlineWhite,
      headlineCyan,
      description,
      ctaText = 'বিস্তারিত দেখুন',
      ctaHref = '/doctors',
      bgImage,
      theme = 'SKY',
      objectPosition = 'center center',
      isActive = true,
      orderIndex = 0,
    } = body || {};

    if (!headlineWhite?.trim() || !headlineCyan?.trim() || !description?.trim() || !bgImage?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Headline, description, and image are required.' },
        { status: 400 }
      );
    }

    const slide = await (db as any).heroSlide.create({
      data: {
        category: String(category).trim() || 'CD DOCTORS',
        headlineWhite: String(headlineWhite).trim(),
        headlineCyan: String(headlineCyan).trim(),
        description: String(description).trim(),
        ctaText: String(ctaText).trim() || 'বিস্তারিত দেখুন',
        ctaHref: String(ctaHref).trim() || '/doctors',
        bgImage: String(bgImage).trim(),
        theme: ['SKY', 'ROSE', 'EMERALD'].includes(theme) ? theme : 'SKY',
        objectPosition: String(objectPosition || 'center center').trim(),
        isActive: Boolean(isActive),
        orderIndex: Number.isFinite(Number(orderIndex)) ? Number(orderIndex) : 0,
      },
    });

    try {
      revalidateTag('home-data');
      revalidatePath('/');
    } catch {}

    return NextResponse.json({ success: true, slide, message: 'Hero slide added successfully.' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error creating hero slide:', error);
    return NextResponse.json({ success: false, error: 'Failed to create hero slide.' }, { status: 500 });
  }
}
