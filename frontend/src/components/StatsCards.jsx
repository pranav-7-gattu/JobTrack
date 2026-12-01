import { Award, Briefcase, CalendarCheck2, XCircle } from 'lucide-react';

export default function StatsCards({ stats, isLoading }) {
  const total = stats?.total ?? 0;
  const applied = stats?.applied ?? 0;
  const interviews = stats?.interviews ?? 0;
  const offers = stats?.offers ?? 0;
  const rejections = stats?.rejections ?? 0;

  const pct = (count) => (total > 0 ? Math.round((count / total) * 100) : 0);

  const cards = [
    {
      label: 'Total Applications',
      value: total,
      meta: total > 0 ? `${applied} awaiting response` : 'Ready to track your first role',
      badge: total > 0 ? `${pct(applied)}% Applied` : null,
      badgeTone: 'bg-sky-50 text-sky-700 ring-sky-600/15',
      icon: Briefcase,
      iconTone: 'bg-indigo-50 text-indigo-600 ring-indigo-600/15',
    },
    {
      label: 'Interviews',
      value: interviews,
      meta: total > 0 ? `${pct(interviews)}% interview rate` : 'No interviews scheduled yet',
      badge: total > 0 && interviews > 0 ? 'Active' : null,
      badgeTone: 'bg-amber-50 text-amber-700 ring-amber-600/15',
      icon: CalendarCheck2,
      iconTone: 'bg-amber-50 text-amber-600 ring-amber-600/15',
    },
    {
      label: 'Offers',
      value: offers,
      meta: total > 0 ? `${pct(offers)}% offer conversion` : 'No offers received yet',
      badge: total > 0 && offers > 0 ? 'Won' : null,
      badgeTone: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
      icon: Award,
      iconTone: 'bg-emerald-50 text-emerald-600 ring-emerald-600/15',
    },
    {
      label: 'Rejections',
      value: rejections,
      meta: total > 0 ? `${pct(rejections)}% of total` : 'No rejections logged',
      badge: null,
      badgeTone: '',
      icon: XCircle,
      iconTone: 'bg-rose-50 text-rose-600 ring-rose-600/15',
    },
  ];

  const segments = [
    { label: 'Applied', count: applied, color: 'bg-sky-500' },
    { label: 'Interview', count: interviews, color: 'bg-amber-500' },
    { label: 'Offer', count: offers, color: 'bg-emerald-500' },
    { label: 'Rejected', count: rejections, color: 'bg-rose-500' },
  ];

  return (
    <section aria-label="Application summary statistics" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300/90 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  {isLoading ? (
                    <div className="mt-2.5 h-8 w-16 animate-pulse rounded-lg bg-slate-200/80" />
                  ) : (
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {card.value}
                    </p>
                  )}
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105 ${card.iconTone}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="truncate text-xs text-slate-500">{card.meta}</p>
                {!isLoading && card.badge && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${card.badgeTone}`}
                  >
                    {card.badge}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Real Pipeline Distribution Bar */}
      {!isLoading && total > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-700">Pipeline Breakdown</span>
            <div className="flex flex-wrap items-center gap-4 text-slate-500">
              {segments.map((seg) => (
                <span key={seg.label} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${seg.color}`} />
                  <span>{seg.label}:</span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {seg.count}
                  </span>
                </span>
              ))}
            </div>
          </div>
          <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
            {segments.map((seg) => {
              const width = total > 0 ? (seg.count / total) * 100 : 0;
              if (width <= 0) return null;
              return (
                <div
                  key={seg.label}
                  style={{ width: `${width}%` }}
                  title={`${seg.label}: ${seg.count} (${Math.round(width)}%)`}
                  className={`${seg.color} transition-all duration-300`}
                />
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
