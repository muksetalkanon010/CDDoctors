'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  ArrowRight, 
  ChevronLeft, 
  ChevronRight 
} from 'lucide-react';

interface Hospital {
  id: string;
  name: string;
  slug: string;
  hospitalType: string;
  address: string;
  phone: string;
  emergencyPhone?: string | null;
  description: string;
  logoUrl?: string | null;
  coverUrl?: string | null;
  isFeatured?: boolean;
  facilities?: { id: string; facilityName: string }[];
  _count?: {
    doctors: number;
  };
}

export interface CustomHeroSlide {
  id: string;
  category: string;
  headlineWhite: string;
  headlineCyan: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  bgImage: string;
  theme?: string;
  objectPosition?: string;
}

interface HeroHospitalSliderProps {
  hospitals?: Hospital[];
  customSlides?: CustomHeroSlide[];
}

function getThemeClasses(theme?: string) {
  if (theme === 'ROSE') {
    return {
      accentTextColor: 'text-rose-500',
      badgeTextColor: 'text-rose-300',
      badgeBorderColor: 'border-rose-500/30',
      badgeBgColor: 'bg-rose-950/80',
      badgeDotColor: 'bg-rose-500',
      ctaBgColor: 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30',
      progressGradient: 'from-rose-400 to-rose-500 shadow-rose-400/50',
      arrowHoverBgColor: 'hover:bg-rose-500',
    };
  }
  if (theme === 'EMERALD') {
    return {
      accentTextColor: 'text-emerald-400',
      badgeTextColor: 'text-emerald-300',
      badgeBorderColor: 'border-emerald-400/30',
      badgeBgColor: 'bg-emerald-950/80',
      badgeDotColor: 'bg-emerald-400',
      ctaBgColor: 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30',
      progressGradient: 'from-emerald-400 to-emerald-500 shadow-emerald-400/50',
      arrowHoverBgColor: 'hover:bg-emerald-500',
    };
  }
  return {
    accentTextColor: 'text-sky-400',
    badgeTextColor: 'text-sky-300',
    badgeBorderColor: 'border-sky-400/30',
    badgeBgColor: 'bg-sky-950/80',
    badgeDotColor: 'bg-sky-400',
    ctaBgColor: 'bg-sky-600 hover:bg-sky-500 shadow-sky-600/30',
    progressGradient: 'from-sky-400 to-sky-500 shadow-sky-400/50',
    arrowHoverBgColor: 'hover:bg-sky-500',
  };
}

export default function HeroHospitalSlider({ hospitals = [], customSlides = [] }: HeroHospitalSliderProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);

  const defaultSlides = [
    // SLIDE 01 — CD DOCTORS (BRAND INTRO)
    {
      id: 0,
      category: "CD DOCTORS",
      headlineWhite: "বিস্তারিত তথ্য",
      headlineCyan: "এখন এক প্ল্যাটফর্মে",
      description: "হাসপাতাল, চিকিৎসক, রক্তদাতা ও জরুরি স্বাস্থ্যসেবার তথ্য—একটি সহজ ও সংযুক্ত প্ল্যাটফর্মে।",
      ctaText: "স্বাস্থ্যসেবা খুঁজুন",
      ctaHref: "/hospitals",
      bgImage: "/images/brand-hero-banner.jpg",
      objectPosition: "right center",
      mobileObjectPosition: "right center",
      accentTextColor: "text-sky-400",
      badgeTextColor: "text-sky-300",
      badgeBorderColor: "border-sky-400/30",
      badgeBgColor: "bg-sky-950/80",
      badgeDotColor: "bg-sky-400",
      ctaBgColor: "bg-sky-600 hover:bg-sky-500 shadow-sky-600/30",
      progressGradient: "from-sky-400 to-sky-500 shadow-sky-400/50",
      arrowHoverBgColor: "hover:bg-sky-500"
    },

    // SLIDE 02 — HOSPITALS
    {
      id: 1,
      category: "HOSPITALS",
      headlineWhite: "হাসপাতালের",
      headlineCyan: "বিস্তারিত তথ্য",
      description: "চুয়াডাঙ্গার হাসপাতাল ও ক্লিনিকের গুরুত্বপূর্ণ তথ্য এক জায়গায় দেখুন।",
      ctaText: "হাসপাতাল দেখুন",
      ctaHref: "/hospitals",
      bgImage: "/images/hospital-hero-banner.jpg",
      objectPosition: "65% center",
      mobileObjectPosition: "center center",
      accentTextColor: "text-sky-400",
      badgeTextColor: "text-sky-300",
      badgeBorderColor: "border-sky-400/30",
      badgeBgColor: "bg-sky-950/80",
      badgeDotColor: "bg-sky-400",
      ctaBgColor: "bg-sky-600 hover:bg-sky-500 shadow-sky-600/30",
      progressGradient: "from-sky-400 to-sky-500 shadow-sky-400/50",
      arrowHoverBgColor: "hover:bg-sky-500"
    },

    // SLIDE 03 — DOCTORS
    {
      id: 2,
      category: "DOCTORS",
      headlineWhite: "বিশেষজ্ঞ",
      headlineCyan: "চিকিৎসক খুঁজুন",
      description: "বিশেষজ্ঞতা, চেম্বার ও যোগাযোগের তথ্য দেখে প্রয়োজন অনুযায়ী চিকিৎসক খুঁজে নিন।",
      ctaText: "চিকিৎসক দেখুন",
      ctaHref: "/doctors",
      bgImage: "/images/doctor-hero-banner.jpg",
      objectPosition: "70% center",
      mobileObjectPosition: "right center",
      accentTextColor: "text-sky-400",
      badgeTextColor: "text-sky-300",
      badgeBorderColor: "border-sky-400/30",
      badgeBgColor: "bg-sky-950/80",
      badgeDotColor: "bg-sky-400",
      ctaBgColor: "bg-sky-600 hover:bg-sky-500 shadow-sky-600/30",
      progressGradient: "from-sky-400 to-sky-500 shadow-sky-400/50",
      arrowHoverBgColor: "hover:bg-sky-500"
    },

    // SLIDE 04 — BLOOD DONORS (RED THEME)
    {
      id: 3,
      category: "BLOOD DONORS",
      headlineWhite: "জরুরি",
      headlineCyan: "রক্তদাতা খুঁজুন",
      description: "রক্তের গ্রুপ অনুযায়ী রক্তদাতার তথ্য খুঁজে সরাসরি যোগাযোগ করুন।",
      ctaText: "রক্তদাতা খুঁজুন",
      ctaHref: "/blood",
      bgImage: "/images/blood-hero-banner.jpg",
      objectPosition: "center center",
      mobileObjectPosition: "center center",
      accentTextColor: "text-rose-500",
      badgeTextColor: "text-rose-300",
      badgeBorderColor: "border-rose-500/30",
      badgeBgColor: "bg-rose-950/80",
      badgeDotColor: "bg-rose-500",
      ctaBgColor: "bg-rose-600 hover:bg-rose-500 shadow-rose-600/30",
      progressGradient: "from-rose-500 to-rose-600 shadow-rose-500/50",
      arrowHoverBgColor: "hover:bg-rose-600"
    },

    // SLIDE 05 — EMERGENCY (RED THEME)
    {
      id: 4,
      category: "EMERGENCY",
      headlineWhite: "জরুরি মুহূর্তে",
      headlineCyan: "যোগাযোগ",
      description: "জরুরি স্বাস্থ্যসেবা ও গুরুত্বপূর্ণ যোগাযোগের তথ্য দ্রুত খুঁজে নিন।",
      ctaText: "জরুরি তথ্য দেখুন",
      ctaHref: "/ambulance",
      bgImage: "/images/emergency-hero-banner.jpg",
      objectPosition: "center center",
      mobileObjectPosition: "center center",
      accentTextColor: "text-rose-500",
      badgeTextColor: "text-rose-300",
      badgeBorderColor: "border-rose-500/30",
      badgeBgColor: "bg-rose-950/80",
      badgeDotColor: "bg-rose-500",
      ctaBgColor: "bg-rose-600 hover:bg-rose-500 shadow-rose-600/30",
      progressGradient: "from-rose-500 to-rose-600 shadow-rose-500/50",
      arrowHoverBgColor: "hover:bg-rose-600"
    }
  ];

  const slides =
    customSlides && customSlides.length > 0
      ? customSlides.map((s) => ({
          id: s.id,
          category: s.category || 'CD DOCTORS',
          headlineWhite: s.headlineWhite,
          headlineCyan: s.headlineCyan,
          description: s.description,
          ctaText: s.ctaText || 'বিস্তারিত দেখুন',
          ctaHref: s.ctaHref || '/doctors',
          bgImage: s.bgImage,
          objectPosition: s.objectPosition || 'center center',
          mobileObjectPosition: s.objectPosition || 'center center',
          ...getThemeClasses(s.theme),
        }))
      : defaultSlides;

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  // Touch Swipe Handlers for Mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEndX(null);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStartX === null || touchEndX === null) return;
    const distance = touchStartX - touchEndX;
    if (distance > 40) {
      nextSlide();
    } else if (distance < -40) {
      prevSlide();
    }
  };

  // Autoplay Effect (5.5 seconds)
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      nextSlide();
    }, 5500);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide]);

  const activeSlide = slides[currentSlide];

  return (
    <section 
      className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2 font-bengali"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="CD Doctors Hero Slider"
    >
      {/* ========================================================================= */}
      {/* MOBILE HERO CONTAINER (< 768px): LANDSCAPE 19:9 CLEAN MINIMAL VIEW        */}
      {/* ========================================================================= */}
      <div 
        className="block md:hidden relative w-full aspect-[19/9] min-h-[165px] max-h-[340px] rounded-[18px] xs:rounded-[22px] overflow-hidden shadow-md bg-nuvicaNavy-950 group select-none border-0 outline-none ring-0"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        
        {/* Layer 1: Mobile Background Images (Pure Smooth Fade) */}
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === currentSlide ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
            }`}
          >
            <img
              src={slide.bgImage}
              alt={slide.headlineWhite}
              style={{ objectPosition: slide.mobileObjectPosition || slide.objectPosition }}
              className="w-full h-full object-cover"
            />
          </div>
        ))}

        {/* Layer 2: Mobile Gradient Overlay (Horizontal Cinematic for Landscape 17:9) */}
        <div 
          className="absolute inset-0 z-10 pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, rgba(4, 16, 35, 0.94) 0%, rgba(4, 16, 35, 0.82) 44%, rgba(4, 16, 35, 0.45) 70%, rgba(4, 16, 35, 0.15) 100%)'
          }}
        />

        {/* Layer 3: Mobile Text Content Blocks (Tappable Card without Badge, CTA, or Arrows) */}
        {slides.map((slide, idx) => (
          <Link
            key={slide.id}
            href={slide.ctaHref}
            className={`absolute inset-0 z-20 p-4 xs:p-5 pb-5 xs:pb-6 flex flex-col justify-end transition-opacity duration-800 ease-in-out cursor-pointer ${
              idx === currentSlide ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Lower Section: Clean Prominent Headline & Description */}
            <div className="space-y-1 xs:space-y-1.5 text-left max-w-[72%] sm:max-w-[75%]">
              {/* Headline */}
              <h1 
                className="text-[16px] xs:text-[18px] sm:text-[22px] font-extrabold tracking-tight font-noto-bengali-heading leading-tight space-y-0.5"
                style={{ fontFamily: 'var(--font-noto-sans-bengali), "Noto Sans Bengali", sans-serif', fontWeight: 800 }}
              >
                <span className="block text-white leading-tight">{slide.headlineWhite}</span>
                <span className={`block ${slide.accentTextColor} font-extrabold leading-tight`}>{slide.headlineCyan}</span>
              </h1>

              {/* Short Description (Break to new line after 5 words) */}
              <div className="text-[11px] xs:text-[12px] sm:text-[13px] text-white/85 font-medium leading-snug">
                {(() => {
                  const words = slide.description.trim().split(/\s+/);
                  if (words.length > 5) {
                    return (
                      <>
                        <span className="block">{words.slice(0, 5).join(' ')}</span>
                        <span className="block">{words.slice(5).join(' ')}</span>
                      </>
                    );
                  }
                  return slide.description;
                })()}
              </div>
            </div>
          </Link>
        ))}

        {/* Layer 4: Mobile Step Progress Indicators (Just Dots, No Outline/Capsule) */}
        <div 
          className="absolute bottom-2 xs:bottom-2.5 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCurrentSlide(i);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 drop-shadow-sm ${
                currentSlide === i 
                  ? `w-5 xs:w-6 bg-gradient-to-r ${slides[i].progressGradient}` 
                  : 'w-1.5 bg-white/40 hover:bg-white/70'
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

      </div>


      {/* ========================================================================= */}
      {/* DESKTOP / TABLET HERO CONTAINER (>= 768px): UNTOUCHED DESKTOP COMPOSITION */}
      {/* ========================================================================= */}
      <div className="hidden md:block relative w-full aspect-[16/9] min-h-[520px] max-h-[620px] rounded-[24px] overflow-hidden shadow-[0_12px_40px_rgba(5,20,40,0.12)] border-0 outline-none ring-0 bg-nuvicaNavy-950 group">
        
        {/* LAYER 1: FULL-BLEED BACKGROUND PHOTOGRAPHS WITH PURE SMOOTH FADE */}
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === currentSlide ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
            }`}
          >
            <img
              src={slide.bgImage}
              alt={slide.headlineWhite}
              style={{ objectPosition: slide.objectPosition }}
              className="w-full h-full object-cover"
            />
          </div>
        ))}

        {/* LAYER 2: CINEMATIC OVERLAY GRADIENTS */}
        <div 
          className="absolute inset-0 z-10 pointer-events-none" 
          style={{
            background: 'linear-gradient(90deg, rgba(4, 16, 35, 0.85) 0%, rgba(4, 16, 35, 0.70) 30%, rgba(4, 16, 35, 0.35) 58%, rgba(4, 16, 35, 0.10) 82%, rgba(4, 16, 35, 0.02) 100%)'
          }}
        />

        {/* Subtle Overall Dark Vignette */}
        <div className="absolute inset-0 z-10 bg-nuvicaNavy-950/10 pointer-events-none" />

        {/* LAYER 3 & 4: DESKTOP CONTENT BLOCKS (Pure Simultaneous Opacity Crossfade) */}
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 z-20 p-8 lg:p-14 flex flex-col justify-between transition-opacity duration-800 ease-in-out ${
              idx === currentSlide ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            
            {/* EDITORIAL CONTENT BLOCK */}
            <div className="my-auto space-y-5 max-w-[540px] text-left">
              
              {/* Minimal Editorial Category Label */}
              <div className="flex items-center gap-2">
                <span className={`w-1 h-3.5 ${slide.badgeDotColor} rounded-full shrink-0`} />
                <span className="text-xs font-extrabold tracking-[0.14em] uppercase text-white/85">
                  {slide.category}
                </span>
              </div>

              {/* Main Headline */}
              <h1 
                className="text-[clamp(26px,4vw,48px)] lg:text-[42px] font-bold tracking-normal font-noto-bengali-heading space-y-0.5 sm:space-y-1"
                style={{ fontFamily: 'var(--font-noto-sans-bengali), "Noto Sans Bengali", sans-serif', fontWeight: 700 }}
              >
                <span className="block leading-[1.1] text-white">{slide.headlineWhite}</span>
                <span className={`block leading-[1.1] ${slide.accentTextColor} font-bold`}>{slide.headlineCyan}</span>
              </h1>

              {/* Description */}
              <p className="text-[16px] text-white/80 font-medium leading-relaxed max-w-[500px]">
                {slide.description}
              </p>

              {/* Single CTA Button (Left Aligned, Fixed Consistent Width) */}
              <div className="pt-2">
                <Link
                  href={slide.ctaHref}
                  className={`inline-flex items-center justify-between min-w-[175px] h-[44px] px-5 rounded-[12px] ${slide.ctaBgColor} text-white font-semibold text-sm shadow-lg group/btn`}
                >
                  <span>{slide.ctaText}</span>
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform ml-2" />
                </Link>
              </div>

            </div>

            {/* ULTRA-AESTHETIC DESKTOP GLASSMORPHIC NAVIGATION BAR */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
              
              {/* Step Progress Pills */}
              <div className="flex items-center gap-2 bg-slate-900/60 backdrop-blur-md px-4 py-2.5 rounded-full border border-white/10">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => setCurrentSlide(i)}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      currentSlide === i ? `w-10 bg-gradient-to-r ${slides[i].progressGradient}` : 'w-3 bg-white/20 hover:bg-white/50'
                    }`}
                    aria-label={`Go to slide ${i + 1}`}
                  />
                ))}
              </div>

              {/* Circular Glass Arrow Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={prevSlide}
                  aria-label="Previous Slide"
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 ${slide.arrowHoverBgColor} text-white border border-white/15 backdrop-blur-md flex items-center justify-center transition-all active:scale-95 hover:scale-105 shadow-md`}
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  onClick={nextSlide}
                  aria-label="Next Slide"
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 ${slide.arrowHoverBgColor} text-white border border-white/15 backdrop-blur-md flex items-center justify-center transition-all active:scale-95 hover:scale-105 shadow-md`}
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

            </div>

          </div>
        ))}

      </div>
    </section>
  );
}
