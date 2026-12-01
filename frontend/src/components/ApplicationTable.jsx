import {
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

const AVATAR_TONES = [
  'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
  'bg-sky-50 text-sky-700 ring-sky-600/15',
  'bg-violet-50 text-violet-700 ring-violet-600/15',
  'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  'bg-amber-50 text-amber-700 ring-amber-600/15',
  'bg-slate-100 text-slate-700 ring-slate-600/15',
];

function getAvatarTone(name = '') {
  const code = name.charCodeAt(0) || 0;
  return AVATAR_TONES[code % AVATAR_TONES.length];
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ApplicationTable({
  applications,
  isLoading,
  hasActiveFilters,
  onEdit,
  onDelete,
  onAddClick,
  onResetFilters,
}) {
  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-3.5">
          <div className="h-3.5 w-48 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="divide-y divide-slate-100 p-6">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-200/80" />
                <div className="space-y-2">
                  <div className="h-3.5 w-36 animate-pulse rounded bg-slate-200/80" />
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
              <div className="hidden h-6 w-20 animate-pulse rounded-full bg-slate-100 sm:block" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/15">
          <Briefcase className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold tracking-tight text-slate-900">
          {hasActiveFilters
            ? 'No matching applications found'
            : 'No job applications yet'}
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-slate-500">
          {hasActiveFilters
            ? 'No records match your active search or status filter. Clear filters to view all applications.'
            : 'Build your career pipeline by logging your first application with role, compensation, and status.'}
        </p>
        <div className="mt-6">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Clear Filters</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddClick}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Application</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-slate-200/80">
          <thead className="bg-slate-50/80">
            <tr>
              <th
                scope="col"
                className="px-6 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Company & Role
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Location
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Compensation
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Applied Date
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {applications.map((app) => (
              <tr
                key={app.id}
                className="group transition-colors duration-150 hover:bg-slate-50/90"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ring-1 ring-inset ${getAvatarTone(app.company_name)}`}
                    >
                      {app.company_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {app.company_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {app.job_role}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{app.location}</span>
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-700 tabular-nums">
                  {app.salary || (
                    <span className="font-normal text-slate-400">Not listed</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600 tabular-nums">
                  {formatDate(app.application_date)}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  <StatusBadge status={app.job_status} />
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(app)}
                      aria-label={`Edit ${app.company_name} ${app.job_role}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(app)}
                      aria-label={`Delete ${app.company_name} ${app.job_role}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tablet & Mobile Card Layout */}
      <div className="divide-y divide-slate-100 md:hidden">
        {applications.map((app) => (
          <div
            key={app.id}
            className="space-y-3.5 p-4 transition-colors hover:bg-slate-50/70"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ring-1 ring-inset ${getAvatarTone(app.company_name)}`}
                >
                  {app.company_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900">
                    {app.job_role}
                  </h3>
                  <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{app.company_name}</span>
                  </p>
                </div>
              </div>
              <StatusBadge status={app.job_status} />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50/80 p-3 text-xs text-slate-600 ring-1 ring-inset ring-slate-200/60">
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{app.location}</span>
              </div>
              <div className="flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{formatDate(app.application_date)}</span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5 tabular-nums">
                <DollarSign className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{app.salary || 'Compensation not listed'}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => onEdit(app)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(app)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
