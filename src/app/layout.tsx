import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Inter, Noto_Sans_Bengali, Hind_Siliguri } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import Navbar from '@/components/Navbar';
import MobileBottomNav from '@/components/MobileBottomNav';
import Footer from '@/components/Footer';
import InitialLoadingScreen from '@/components/InitialLoadingScreen';
import AiAssistantChat from '@/components/AiAssistantChat';
import NavigationProgress from '@/components/NavigationProgress';
import PushNotificationPrompt from '@/components/PushNotificationPrompt';

const shurjo = localFont({
  src: [
    {
      path: '../../public/fonts/ShurjoWeb_400_v5_1.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../public/fonts/ShurjoWeb_700_v5_1.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-shurjo',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const notoSansBengali = Noto_Sans_Bengali({
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  subsets: ['bengali'],
  variable: '--font-noto-sans-bengali',
  display: 'swap',
});

const hindSiliguri = Hind_Siliguri({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['bengali', 'latin'],
  variable: '--font-hind-siliguri',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.cddoctors.online'),
  title: {
    default: 'CD Doctors — Your Smartest Health Partner',
    template: '%s | CD Doctors',
  },
  description:
    'Find verified specialist doctors, hospitals, live chamber serials, emergency ambulances, and blood donors across all 64 districts of Bangladesh.',
  keywords: [
    'CD Doctors',
    'ডাক্তার বাংলাদেশ',
    'বাংলাদেশের ডাক্তার',
    'Doctor Appointment Bangladesh',
    'বাংলাদেশের বিশেষজ্ঞ ডাক্তার তালিকা',
    'ঢাকা বিশেষজ্ঞ ডাক্তার',
    'চট্টগ্রাম ডাক্তার তালিকা',
    'খুলনা বিশেষজ্ঞ ডাক্তার',
    'রাজশাহী ডাক্তার চেম্বার',
    'সিলেট ডাক্তার তালিকা',
    'বরিশাল ডাক্তার',
    'রংপুর ডাক্তার',
    'ময়মনসিংহ ডাক্তার',
    'ডাক্তার চেম্বার ও সময়সূচি',
    'অনলাইন ডাক্তার সিরিয়াল',
    'টেলিমেডিসিন সেবা বাংলাদেশ',
    'Telemedicine Bangladesh',
    'Bangladesh Hospital Directory',
    'Online Doctor Consultation BD',
    'Best Doctors in Bangladesh',
  ],
  alternates: {
    canonical: 'https://www.cddoctors.online',
  },
  openGraph: {
    title: 'CD Doctors — Your Smartest Health Partner',
    description:
      'Verified specialist doctors, hospitals, live chamber serials, medicine routine & blood donor network across all 64 districts of Bangladesh.',
    url: 'https://www.cddoctors.online',
    siteName: 'CD Doctors',
    locale: 'bn_BD',
    type: 'website',
  },
  icons: {
    icon: [
      { url: '/logo.png', type: 'image/png' },
    ],
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};




export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn" className={`${inter.variable} ${notoSansBengali.variable} ${hindSiliguri.variable} ${shurjo.variable}`}>
      <body className={`${inter.className} min-h-screen flex flex-col bg-white text-slate-900 antialiased font-bengali overflow-x-hidden`}>
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <InitialLoadingScreen />
        <Navbar />
        <main className="flex-1 relative z-10">{children}</main>
        <Footer />
        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
        <PushNotificationPrompt />
        <AiAssistantChat />
      </body>
    </html>
  );
}
