import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { applicationsApi } from '../api/client';
import ApplicationModal from '../components/ApplicationModal';
import ApplicationTable from '../components/ApplicationTable';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import Navbar from '../components/Navbar';
import SearchFilterBar from '../components/SearchFilterBar';
import Sidebar from '../components/Sidebar';
import StatsCards from '../components/StatsCards';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();

  const [activeView, setActiveView] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    applied: 0,
    interviews: 0,
    offers: 0,
    rejections: 0,
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortValue, setSortValue] = useState('application_date:DESC');

  const [isLoadingApps, setIsLoadingApps] = useState(true);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingApplication, setDeletingApplication] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const fetchStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const data = await applicationsApi.getStats();
      setStats(data.stats);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  const fetchApplications = useCallback(async () => {
    setIsLoadingApps(true);
    setErrorBanner('');
    const [sortBy, sortOrder] = sortValue.split(':');
    try {
      const data = await applicationsApi.getAll({
        search: debouncedSearch,
        status: statusFilter,
        sortBy,
        sortOrder,
      });
      setApplications(data.applications);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to load job applications.');
    } finally {
      setIsLoadingApps(false);
    }
  }, [debouncedSearch, statusFilter, sortValue]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'All' ||
    sortValue !== 'application_date:DESC';

  function handleResetFilters() {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('All');
    setSortValue('application_date:DESC');
  }

  function openCreateModal() {
    setEditingApplication(null);
    setIsModalOpen(true);
  }

  function openEditModal(app) {
    setEditingApplication(app);
    setIsModalOpen(true);
  }

  async function handleSaveApplication(payload) {
    setIsSaving(true);
    try {
      if (editingApplication) {
        await applicationsApi.update(editingApplication.id, payload);
        setToastMessage('Application updated successfully.');
      } else {
        await applicationsApi.create(payload);
        setToastMessage('Application added successfully.');
      }
      setIsModalOpen(false);
      setEditingApplication(null);
      await Promise.all([fetchApplications(), fetchStats()]);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingApplication) return;
    setIsDeleting(true);
    try {
      await applicationsApi.remove(deletingApplication.id);
      setDeletingApplication(null);
      setToastMessage('Application deleted.');
      await Promise.all([fetchApplications(), fetchStats()]);
    } catch (err) {
      setErrorBanner(err.message || 'Failed to delete application.');
      setDeletingApplication(null);
    } finally {
      setIsDeleting(false);
    }
  }

  const firstName = user?.name?.split(' ')[0] || 'there';
  const isApplicationsView = activeView === 'applications';

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        totalApplications={stats?.total}
        onAddClick={openCreateModal}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Navbar
          title={isApplicationsView ? 'My Applications' : 'Dashboard'}
          subtitle={
            isApplicationsView
              ? 'Search, filter, and manage every role in your job pipeline.'
              : `Welcome back, ${firstName} — here is your real-time application overview.`
          }
          resultCount={applications.length}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onAddClick={openCreateModal}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {toastMessage && (
            <div
              role="status"
              className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm font-medium text-emerald-800 shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{toastMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage('')}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-emerald-600 transition hover:bg-emerald-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {errorBanner && (
            <div
              role="alert"
              className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-800 shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner('')}
                aria-label="Dismiss error"
                className="rounded-lg p-1 text-rose-600 transition hover:bg-rose-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {!isApplicationsView && (
            <StatsCards stats={stats} isLoading={isLoadingStats} />
          )}

          <div className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  {isApplicationsView
                    ? 'All Job Applications'
                    : 'Recent & Active Applications'}
                </h2>
                <p className="text-xs text-slate-500">
                  Showing {applications.length}{' '}
                  {applications.length === 1 ? 'application' : 'applications'}
                  {statusFilter !== 'All' ? ` filtered by ${statusFilter}` : ''}
                </p>
              </div>
            </div>

            <SearchFilterBar
              search={search}
              onSearchChange={setSearch}
              status={statusFilter}
              onStatusChange={setStatusFilter}
              sortValue={sortValue}
              onSortChange={setSortValue}
              onReset={handleResetFilters}
              onAddClick={openCreateModal}
              hasActiveFilters={hasActiveFilters}
              stats={stats}
            />

            <ApplicationTable
              applications={applications}
              isLoading={isLoadingApps}
              hasActiveFilters={hasActiveFilters}
              onEdit={openEditModal}
              onDelete={setDeletingApplication}
              onAddClick={openCreateModal}
              onResetFilters={handleResetFilters}
            />
          </div>
        </main>
      </div>

      <ApplicationModal
        isOpen={isModalOpen}
        initialData={editingApplication}
        onClose={() => {
          setIsModalOpen(false);
          setEditingApplication(null);
        }}
        onSubmit={handleSaveApplication}
        isSubmitting={isSaving}
      />

      <DeleteConfirmModal
        application={deletingApplication}
        onCancel={() => setDeletingApplication(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}
