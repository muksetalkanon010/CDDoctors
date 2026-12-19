export default function DoctorProfileLoading() {
  return (
    <div className="min-h-screen bg-[#F4F7FB] py-6 px-4 sm:px-6 animate-pulse">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-5">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-slate-200 shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-6 w-56 bg-slate-200 rounded-lg" />
            <div className="h-4 w-72 max-w-full bg-slate-100 rounded-full" />
            <div className="h-4 w-44 bg-sky-100 rounded-full" />
            <div className="flex gap-2.5 pt-2">
              <div className="h-10 w-36 bg-sky-100 rounded-2xl" />
              <div className="h-10 w-28 bg-slate-100 rounded-2xl" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
          <div className="h-5 w-40 bg-slate-200 rounded-lg" />
          <div className="h-20 w-full bg-slate-100 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
