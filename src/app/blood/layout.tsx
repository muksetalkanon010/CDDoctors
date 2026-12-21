import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Blood Donor Network',
  description:
    'Find verified blood donors across all 64 districts of Bangladesh in seconds, or register as a voluntary donor to save lives.',
  openGraph: {
    title: 'Blood Donor Network — CD Doctors',
    description:
      'Connect directly with verified voluntary blood donors across Bangladesh. Search by blood group and district in seconds.',
    url: 'https://www.cddoctors.online/blood',
    siteName: 'CD Doctors',
    type: 'website',
  },
};

export default function BloodLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
