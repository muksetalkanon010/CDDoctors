import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const alt = 'Blood Donor Network — CD Doctors';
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

export default function BloodOpenGraphImage() {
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
          background: 'linear-gradient(135deg, #1b0a14 0%, #4c0519 52%, #9f1239 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Brand Row with Rounded Logo Card */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <div
              style={{
                width: '104px',
                height: '104px',
                borderRadius: '26px',
                backgroundColor: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '14px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontSize: '40px', fontWeight: 900, lineHeight: 1.1 }}>CD Doctors</div>
              <div style={{ fontSize: '21px', fontWeight: 600, color: '#fda4af' }}>
                Your Smartest Health Partner
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '12px 26px',
              borderRadius: '999px',
              backgroundColor: 'rgba(244, 63, 94, 0.25)',
              border: '1px solid rgba(253, 164, 175, 0.45)',
              fontSize: '22px',
              fontWeight: 800,
              color: '#ffe4e6',
            }}
          >
            64 Districts • Bangladesh
          </div>
        </div>

        {/* Main Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '960px' }}>
          <div style={{ fontSize: '56px', fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
            Blood Donor Network
          </div>
          <div style={{ fontSize: '27px', fontWeight: 500, color: '#fecdd3', lineHeight: 1.4 }}>
            Find verified voluntary blood donors near you in seconds, or register to help save a life.
          </div>
        </div>

        {/* Blood Group Pills + Domain */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '12px' }}>
            {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
              <div
                key={bg}
                style={{
                  width: '62px',
                  height: '46px',
                  borderRadius: '14px',
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#ffffff',
                }}
              >
                {bg}
              </div>
            ))}
          </div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: '#fda4af' }}>
            cddoctors.online/blood
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
