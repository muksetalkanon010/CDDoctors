# Project Rules & Design Preferences

## Doctor Profile Card Standard Structure & Preferences
All doctor profile cards across the platform (e.g. Doctor Directory, Hospital Detail pages, Doctor Booking, Telemedicine) MUST strictly adhere to this exact structure and design:

1. **Top Section (Photo on Left + Credentials on Right)**:
   - **Doctor Photo**: Left side 1:1 square ratio (`aspect-square w-[110px] sm:w-[130px] md:w-[140px] shrink-0 rounded-2xl overflow-hidden shadow-xs border-2 border-white bg-slate-100 cursor-pointer`), zoomable on click (opens Lightbox modal). No badges on photo (verified badge stays beside doctor name).
   - **Credentials (Beside Photo)**:
     - **Doctor Name & Verified Badge**: Bold, navy title (`font-black text-base sm:text-lg text-nuvicaNavy-950 leading-snug`). The official verified badge (`<OfficialVerifiedBadge />`) MUST always be pinned to the right of the first line of the doctor's name using `flex items-start gap-1.5` so it stays beside the first line even if the name wraps.
     - **Degrees**: Clean subtitle with degrees (`text-[11.5px] sm:text-xs text-slate-400 font-medium line-clamp-2`).
     - **Specialization**: Clean text (`text-xs sm:text-[13.5px] font-black text-sky-700 leading-snug`).

2. **Official Verified Badge Standard**:
   - The website's official verified badge is the 12-point scalloped starburst blue badge with a crisp white checkmark (`/icons/official_verified_badge.png`).
   - Reusable component: `src/components/OfficialVerifiedBadge.tsx`.
   - Never use generic Lucide `BadgeCheck` or ad-hoc SVG icons for verified doctor badges.

3. **Bottom Section (2 Action Buttons Side-by-Side)**:
   - **Left Button**: `🏢 চেম্বার ও সময়` (or `📹 টেলিমেডিসিন` on telemedicine page) (`bg-gradient-to-r from-sky-600 to-sky-700 text-white font-black rounded-2xl`): Shows chamber schedule / booking modal.
   - **Right Button**: `👤 প্রোফাইল` (`bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-900 border border-slate-200/80 font-black rounded-2xl`): Direct link to doctor detail profile page.

4. **Color Palette & Theme Integrity**:
   - Card container must retain `bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all duration-300`.
   - Navy text (`text-nuvicaNavy-950`), Sky-blue accents (`bg-sky-50`, `text-sky-700`, `bg-sky-600`), and soft slate borders.

## Codebase Cleanliness, Architecture & Zero-Regression Rules
1. **No Clutter / Modular Architecture**: Keep components, API routes, and helpers clean, modular, and strictly single-purpose. Avoid growing any new file past ~400–500 lines — extract reusable UI or logic into dedicated files under `src/components/` or `src/lib/`.
2. **Never Leave Dead Code or Demo Fallbacks**: Never add hardcoded mock/demo/fallback doctors, hospitals, donors, phone numbers, or sample comments into live production code. Handle empty or failed DB queries cleanly (`[]`, `404`, or `500`), and never cache error/empty responses inside `unstable_cache`.
3. **Strict Security & Data Isolation**:
   - Public API routes and Server Components MUST use explicit Prisma `select` projections and NEVER leak `passwordHash`, private emails, or wallet balances.
   - Multi-tenant / protected APIs MUST verify session & ownership (`requireAuth`, `requireHospitalAccess`, `getDoctorSessionId`) BEFORE reading any cache or mutating data, and use `Cache-Control: private, no-store`.
4. **Always Verify & Avoid Unrequested Pushes**:
   - Keep image payloads lightweight using `/api/media/image` instead of returning raw Base64 blobs in list APIs.
   - Use shared helpers (e.g., `src/lib/textNormalize.ts` for Bengali/English Unicode-safe matching) instead of duplicating logic across pages.
   - Always run `npx tsc --noEmit --project tsconfig.json` after code edits to ensure zero regressions (`TSC_EXIT=0`).
   - Do not run `git push` until explicitly instructed by the user.


