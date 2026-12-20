import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const DEFAULT_DOCTOR_PHOTO =
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&auto=format&fit=crop&q=80';
const DEFAULT_HOSPITAL_COVER =
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&auto=format&fit=crop&q=80';
const DEFAULT_HOSPITAL_LOGO =
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=300&auto=format&fit=crop&q=80';

function serveDataUrlOrRedirect(rawUrl: string | null | undefined, fallbackUrl: string) {
  const val = (rawUrl || '').trim();
  if (!val) {
    return NextResponse.redirect(fallbackUrl, 307);
  }

  if (val.startsWith('data:image/')) {
    const match = val.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/i);
    if (match) {
      const mimeType = match[1].toLowerCase();
      const buffer = Buffer.from(match[2], 'base64');
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    }
  }

  if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/')) {
    return NextResponse.redirect(val, 307);
  }

  return NextResponse.redirect(fallbackUrl, 307);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const id = searchParams.get('id');

    if (!type || !id) {
      return NextResponse.json({ error: 'Missing type or id' }, { status: 400 });
    }

    if (type === 'doctor-photo') {
      const doc = await db.doctor
        .findUnique({ where: { id }, select: { photoUrl: true } })
        .catch(() => null);
      return serveDataUrlOrRedirect(doc?.photoUrl, DEFAULT_DOCTOR_PHOTO);
    }

    if (type === 'hospital-logo') {
      const hosp = await db.hospital
        .findUnique({ where: { id }, select: { logoUrl: true, coverUrl: true } })
        .catch(() => null);
      return serveDataUrlOrRedirect(hosp?.logoUrl || hosp?.coverUrl, DEFAULT_HOSPITAL_LOGO);
    }

    if (type === 'hospital-cover') {
      const hosp = await db.hospital
        .findUnique({ where: { id }, select: { coverUrl: true, logoUrl: true } })
        .catch(() => null);
      return serveDataUrlOrRedirect(hosp?.coverUrl || hosp?.logoUrl, DEFAULT_HOSPITAL_COVER);
    }

    return NextResponse.json({ error: 'Unsupported media type' }, { status: 400 });
  } catch {
    return NextResponse.redirect(DEFAULT_HOSPITAL_COVER, 307);
  }
}
