import {
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  MapPin,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

const STATUS_CARD_STYLES = {
  Applied: {
    active: 'border-sky-500 bg-sky-50/80 text-sky-800 ring-2 ring-sky-500/20',
    dot: 'bg-sky-500',
  },
  Interview: {
    active: 'border-amber-500 bg-amber-50/80 text-amber-800 ring-2 ring-amber-500/20',
    dot: 'bg-amber-500',
  },
  Offer: {
    active: 'border-emerald-500 bg-emerald-50/80 text-emerald-800 ring-2 ring-emerald-500/20',
    dot: 'bg-emerald-500',
  },
  Rejected: {
    active: 'border-rose-500 bg-rose-50/80 text-rose-800 ring-2 ring-rose-500/20',
    dot: 'bg-rose-500',
  },
};

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ApplicationModal({
  isOpen,
  initialData,
  onClose,
  onSubmit,
  isSubmitting,
}) {
  const isEditing = Boolean(initialData);

  const [form, setForm] = useState({
    company_name: '',
    job_role: '',
    location: '',
    salary: '',
    application_date: getTodayDateString(),
    job_status: 'Applied',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setServerError('');
    if (initialData) {
      setForm({
        company_name: initialData.company_name || '',
        job_role: initialData.job_role || '',
        location: initialData.location || '',
        salary: initialData.salary || '',
        application_date: initialData.application_date || getTodayDateString(),
        job_status: initialData.job_status || 'Applied',
      });
    } else {
      setForm({
        company_name: '',
        job_role: '',
        location: '',
        salary: '',
        application_date: getTodayDateString(),
        job_status: 'Applied',
      });
    }
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) setServerError('');
  }

  function validate() {
    const nextErrors = {};
    if (!form.company_name.trim()) {
      nextErrors.company_name = 'Company name is required.';
    }
    if (!form.job_role.trim()) {
      nextErrors.job_role = 'Job role is required.';
    }
    if (!form.location.trim()) {
      nextErrors.location = 'Location is required.';
    }
    if (!form.application_date) {
      nextErrors.application_date = 'Application date is required.';
    }
    if (!STATUSES.includes(form.job_status)) {
      nextErrors.job_status = 'Please choose a valid status.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    try {
      await onSubmit({
        company_name: form.company_name.trim(),
        job_role: form.job_role.trim(),
        location: form.location.trim(),
        salary: form.salary.trim(),
        application_date: form.application_date,
        job_status: form.job_status,
      });
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length > 0) {
        setErrors(err.errors);
      }
      setServerError(err.message || 'Failed to save application.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/15">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="application-modal-title"
                className="text-base font-semibold tracking-tight text-slate-900"
              >
                {isEditing ? 'Edit Job Application' : 'Add Job Application'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditing
                  ? 'Update role details, compensation, or interview status.'
                  : 'Capture a new role to track in your pipeline.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5" noValidate>
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="company_name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Company Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="company_name"
                  type="text"
                  value={form.company_name}
                  onChange={(e) => handleChange('company_name', e.target.value)}
                  placeholder="e.g. Stripe"
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-4 ${
                    errors.company_name
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
              </div>
              {errors.company_name && (
                <p className="mt-1 text-xs text-rose-600">{errors.company_name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="job_role"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Job Role <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="job_role"
                  type="text"
                  value={form.job_role}
                  onChange={(e) => handleChange('job_role', e.target.value)}
                  placeholder="e.g. Senior Backend Engineer"
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-4 ${
                    errors.job_role
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
              </div>
              {errors.job_role && (
                <p className="mt-1 text-xs text-rose-600">{errors.job_role}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="location"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Location <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="location"
                  type="text"
                  value={form.location}
                  onChange={(e) => handleChange('location', e.target.value)}
                  placeholder="e.g. Remote / San Francisco"
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-4 ${
                    errors.location
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
              </div>
              {errors.location && (
                <p className="mt-1 text-xs text-rose-600">{errors.location}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="salary"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Salary{' '}
                <span className="font-normal normal-case text-slate-400">
                  (optional)
                </span>
              </label>
              <div className="relative">
                <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="salary"
                  type="text"
                  value={form.salary}
                  onChange={(e) => handleChange('salary', e.target.value)}
                  placeholder="e.g. $140,000 - $165,000"
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-4 ${
                    errors.salary
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
              </div>
              {errors.salary && (
                <p className="mt-1 text-xs text-rose-600">{errors.salary}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="application_date"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Application Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="application_date"
                  type="date"
                  value={form.application_date}
                  onChange={(e) => handleChange('application_date', e.target.value)}
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm text-slate-900 transition focus:outline-none focus:ring-4 ${
                    errors.application_date
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
              </div>
              {errors.application_date && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.application_date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="job_status"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Job Status <span className="text-rose-500">*</span>
              </label>
              <select
                id="job_status"
                value={form.job_status}
                onChange={(e) => handleChange('job_status', e.target.value)}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 transition focus:outline-none focus:ring-4 ${
                  errors.job_status
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
                    : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                }`}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {errors.job_status && (
                <p className="mt-1 text-xs text-rose-600">{errors.job_status}</p>
              )}
            </div>
          </div>

          {/* Quick Status Selector Pills */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Status Select
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUSES.map((statusOption) => {
                const isSelected = form.job_status === statusOption;
                const style = STATUS_CARD_STYLES[statusOption];
                return (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => handleChange('job_status', statusOption)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                      isSelected
                        ? style.active
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                    <span>{statusOption}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60"
            >
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
