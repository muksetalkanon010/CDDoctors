export default function HospitalDetailLoading() {
  return (
    <div className="min-h-screen bg-[#F4F7FB] py-6 px-4 sm:px-6 animate-pulse">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-xs">
          <div className="h-48 sm:h-60 w-full bg-slate-200" />
          <div className="p-6 space-y-3">
            <div className="h-7 w-64 max-w-full bg-slate-200 rounded-lg" />
            <div className="h-4 w-48 bg-slate-100 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="h-5 w-40 bg-slate-200 rounded-lg" />
              <div className="h-16 w-full bg-slate-100 rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
