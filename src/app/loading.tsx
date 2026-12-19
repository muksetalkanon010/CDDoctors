export default function RootLoading() {
  return (
    <div className="min-h-[70vh] bg-[#F4F7FB] py-6 px-4 sm:px-6 animate-pulse">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
          <div className="h-5 w-44 bg-slate-200 rounded-lg" />
          <div className="h-3.5 w-72 max-w-full bg-slate-100 rounded-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="h-5 w-40 bg-slate-200 rounded-lg" />
              <div className="h-3.5 w-full bg-slate-100 rounded-full" />
              <div className="h-3.5 w-2/3 bg-slate-100 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
