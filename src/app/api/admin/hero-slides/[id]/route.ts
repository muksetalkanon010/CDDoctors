import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    const id = params.id;
    const body = await request.json();

    const data: Record<string, any> = {};
    if (typeof body.category === 'string') data.category = body.category.trim();
    if (typeof body.headlineWhite === 'string') data.headlineWhite = body.headlineWhite.trim();
    if (typeof body.headlineCyan === 'string') data.headlineCyan = body.headlineCyan.trim();
    if (typeof body.description === 'string') data.description = body.description.trim();
    if (typeof body.ctaText === 'string') data.ctaText = body.ctaText.trim();
    if (typeof body.ctaHref === 'string') data.ctaHref = body.ctaHref.trim();
    if (typeof body.bgImage === 'string' && body.bgImage.trim()) data.bgImage = body.bgImage.trim();
    if (typeof body.theme === 'string' && ['SKY', 'ROSE', 'EMERALD'].includes(body.theme)) {
      data.theme = body.theme;
    }
    if (typeof body.objectPosition === 'string') data.objectPosition = body.objectPosition.trim();
    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
    if (body.orderIndex !== undefined && Number.isFinite(Number(body.orderIndex))) {
      data.orderIndex = Number(body.orderIndex);
    }

    const slide = await (db as any).heroSlide.update({
      where: { id },
      data,
    });

    try {
      revalidateTag('home-data');
      revalidatePath('/');
    } catch {}

    return NextResponse.json({ success: true, slide, message: 'Hero slide updated.' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error updating hero slide:', error);
    return NextResponse.json({ success: false, error: 'Failed to update hero slide.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuth(['SUPER_ADMIN', 'OWNER_ADMIN']);
    await (db as any).heroSlide.delete({ where: { id: params.id } });

    try {
      revalidateTag('home-data');
      revalidatePath('/');
    } catch {}

    return NextResponse.json({ success: true, message: 'Hero slide deleted.' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error deleting hero slide:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete hero slide.' }, { status: 500 });
  }
}
