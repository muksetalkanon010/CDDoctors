export default function HospitalsLoading() {
  return (
    <div className="min-h-screen bg-[#F4F7FB] py-6 px-4 sm:px-6 animate-pulse">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="h-6 w-52 bg-slate-200 rounded-lg" />
          <div className="h-11 w-full bg-slate-100 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
              <div className="h-40 w-full bg-slate-200 rounded-2xl" />
              <div className="h-5 w-3/4 bg-slate-200 rounded-lg" />
              <div className="h-3.5 w-1/2 bg-slate-100 rounded-full" />
              <div className="h-10 w-full bg-sky-100 rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
