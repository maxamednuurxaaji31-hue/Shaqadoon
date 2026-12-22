import { useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { QuickApplyModal } from './components/QuickApplyModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useShaqadoonStore } from './hooks/useShaqadoonStore';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { JobDetailPage } from './pages/JobDetailPage';
import { ReportsPage } from './pages/ReportsPage';
import { JobListing, PageView } from './types';

function ShaqadoonShell() {
  const { user, authError, signingIn, signInWithGoogle, signOutUser } = useAuth();
  const {
    jobs,
    loadingJobs,
    applications,
    loadingApplications,
    applicationsError,
    savedJobIdSet,
    appliedJobIdSet,
    profile,
    isAdmin,
    toggleSaveJob,
    submitApplication,
    saveJob,
    deleteJob,
    updateApplicationStatus,
    deleteApplication,
    refreshAdminData,
  } = useShaqadoonStore();

  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [selectedJobId, setSelectedJobId] = useState<string>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalJob, setModalJob] = useState<JobListing | null>(null);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || jobs[0] || null,
    [jobs, selectedJobId]
  );

  const navigateTo = (page: PageView) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenJobDetail = (job: JobListing) => {
    setSelectedJobId(job.id);
    setCurrentPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenQuickApply = (job: JobListing) => {
    setModalJob(job);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFCFF] text-[#0B1C30]">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigateTo}
        isSignedIn={Boolean(user)}
        onSignOut={() => {
          void signOutUser();
        }}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            jobs={jobs}
            savedJobIdSet={savedJobIdSet}
            appliedJobIdSet={appliedJobIdSet}
            onSelectJob={handleOpenJobDetail}
            onQuickApply={handleOpenQuickApply}
            onToggleSave={(job) => {
              void toggleSaveJob(job);
            }}
          />
        )}

        {currentPage === 'detail' && selectedJob && (
          <JobDetailPage
            job={selectedJob}
            profile={profile}
            isSaved={savedJobIdSet.has(selectedJob.id)}
            onBack={() => navigateTo('home')}
            onToggleSave={(job) => {
              void toggleSaveJob(job);
            }}
            onSubmitApplication={async (payload) => {
              await submitApplication(payload);
            }}
          />
        )}

        {currentPage === 'reports' && (
          <ReportsPage onExploreJobs={() => navigateTo('home')} />
        )}

        {currentPage === 'admin' && (
          <AdminPage
            isSignedIn={Boolean(user)}
            isAdmin={isAdmin}
            userEmail={user?.email || ''}
            signingIn={signingIn}
            authError={authError}
            jobs={jobs}
            loadingJobs={loadingJobs}
            applications={applications}
            loadingApplications={loadingApplications}
            applicationsError={applicationsError}
            onSignIn={() => {
              void signInWithGoogle();
            }}
            onSignOut={() => {
              void signOutUser();
            }}
            onExploreJobs={() => navigateTo('home')}
            onRefreshDiwaanka={() => {
              void refreshAdminData();
            }}
            onSaveJob={saveJob}
            onDeleteJob={deleteJob}
            onUpdateApplicationStatus={updateApplicationStatus}
            onDeleteApplication={deleteApplication}
          />
        )}
      </main>

      <Footer onNavigate={navigateTo} />

      <QuickApplyModal
        isOpen={modalOpen}
        job={modalJob}
        profile={profile}
        onClose={() => setModalOpen(false)}
        onSubmitJobApply={async (payload) => {
          await submitApplication(payload);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ShaqadoonShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
