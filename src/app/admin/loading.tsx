export default function AdminLoading() {
  return (
    <div className="max-w-6xl mx-auto space-y-5 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200/80 rounded-xl" />
          <div className="h-3.5 w-32 bg-slate-200/60 rounded-lg" />
        </div>
        <div className="h-9 w-28 bg-slate-200/80 rounded-xl" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-4 h-24" />
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
        <div className="h-4 w-40 bg-slate-200/70 rounded" />
        <div className="h-12 w-full bg-slate-100 rounded-xl" />
        <div className="h-12 w-full bg-slate-100 rounded-xl" />
        <div className="h-12 w-full bg-slate-100 rounded-xl" />
      </div>
    </div>
  );
}
