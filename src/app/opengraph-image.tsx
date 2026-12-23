import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const alt = 'CD Doctors — Your Smartest Health Partner';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

function getLogoDataUri(): string {
  try {
    const logoPath = path.join(process.cwd(), 'public', 'logo.png');
    const buffer = fs.readFileSync(logoPath);
    return `data:image/png;base64,${buffer.toString('base64')}`;
  } catch {
    return '';
  }
}

export default function OpenGraphImage() {
  const logoSrc = getLogoDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #071932 0%, #0c2d57 55%, #0369a1 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Brand Row with Rounded Logo Card */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
          <div
            style={{
              width: '112px',
              height: '112px',
              borderRadius: '28px',
              backgroundColor: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.28)',
            }}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="CD Doctors"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            ) : null}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '46px', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              CD Doctors
            </div>
            <div style={{ fontSize: '24px', fontWeight: 600, color: '#7dd3fc' }}>
              Your Smartest Health Partner
            </div>
          </div>
        </div>

        {/* Center Value Proposition */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '960px' }}>
          <div style={{ fontSize: '52px', fontWeight: 800, lineHeight: 1.18, letterSpacing: '-0.02em' }}>
            Bangladesh&apos;s Best HealthTech Platform
          </div>
          <div style={{ fontSize: '26px', fontWeight: 500, color: '#cbd5e1', lineHeight: 1.4 }}>
            Verified specialist doctors, hospitals, live chamber serials, medicine routine &amp; blood donor network across all 64 districts.
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '14px' }}>
            {['64 Districts', 'Specialist Doctors', 'Live Serial', 'Blood Network'].map((pill) => (
              <div
                key={pill}
                style={{
                  padding: '10px 22px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                  fontSize: '20px',
                  fontWeight: 700,
                  color: '#e0f2fe',
                }}
              >
                {pill}
              </div>
            ))}
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#93c5fd' }}>
            cddoctors.online
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
