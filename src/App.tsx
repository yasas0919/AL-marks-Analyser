import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { NavTab, PaperEntry, PaperType } from './types';
import { useTrackerStore } from './hooks/useTrackerStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { AddEntryView } from './components/AddEntryView';
import { AnalyticsView } from './components/AnalyticsView';
import { HistoryView } from './components/HistoryView';
import { TargetsView } from './components/TargetsView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';

interface ToastState {
  message: string;
  tone: 'success' | 'error';
  id: number;
}

function PortalApp() {
  const {
    accounts,
    activeAccount,
    state,
    signInWithEmail,
    createAccount,
    signOutUser,
    setTheme,
    toggleTheme,
    addEntry,
    updateEntry,
    deleteEntry,
    updateThresholds,
    updateTargets,
    updateProfile,
    resetAllData,
    loadSampleData,
    importData,
    exportJson,
  } = useTrackerStore();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [editingEntry, setEditingEntry] = useState<PaperEntry | null>(null);
  const [addDefaultType, setAddDefaultType] = useState<PaperType>('past_paper');
  const [returnTabAfterEdit, setReturnTabAfterEdit] = useState<NavTab>('dashboard');
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Reset UI tab and draft editor immediately whenever account changes or signs out
  useEffect(() => {
    setActiveTab('dashboard');
    setEditingEntry(null);
  }, [activeAccount?.key]);

  const handleSelectTab = (tab: NavTab) => {
    if (tab !== 'add') {
      setEditingEntry(null);
    }
    setActiveTab(tab);
  };

  const handleQuickAdd = (paperType: PaperType = 'past_paper') => {
    setEditingEntry(null);
    setAddDefaultType(paperType);
    setActiveTab('add');
  };

  const handleEditEntry = (entry: PaperEntry, fromTab: NavTab) => {
    setEditingEntry(entry);
    setReturnTabAfterEdit(fromTab);
    setActiveTab('add');
  };

  const handleSaveEntry = (entry: PaperEntry, isEdit: boolean) => {
    if (isEdit) {
      updateEntry(entry);
      setEditingEntry(null);
      setActiveTab(returnTabAfterEdit);
      notify('Paper entry updated.', 'success');
    } else {
      addEntry(entry);
      notify('Paper marks saved privately on this browser.', 'success');
    }
  };

  const handleCancelEdit = () => {
    setEditingEntry(null);
    setActiveTab(returnTabAfterEdit);
  };

  const handleDeleteEntry = (id: string) => {
    deleteEntry(id);
    notify('Paper entry deleted.', 'success');
  };

  const handleSignOut = () => {
    setEditingEntry(null);
    setActiveTab('dashboard');
    signOutUser();
  };

  if (!activeAccount) {
    return (
      <AuthScreen
        theme={state.theme}
        accounts={accounts}
        onToggleTheme={toggleTheme}
        onSignIn={signInWithEmail}
        onCreateAccount={createAccount}
      />
    );
  }

  return (
    <>
      <Layout
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        theme={state.theme}
        onToggleTheme={toggleTheme}
        onQuickAdd={() => handleQuickAdd('past_paper')}
        onSignOut={handleSignOut}
        userEmail={activeAccount.email}
        isEditing={!!editingEntry}
        entryCount={state.entries.length}
        profile={state.profile}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            entries={state.entries}
            thresholds={state.thresholds}
            targets={state.targets}
            profile={state.profile}
            theme={state.theme}
            onUpdateTargets={updateTargets}
            onNavigate={handleSelectTab}
            onEditEntry={(entry) => handleEditEntry(entry, 'dashboard')}
            onDeleteEntry={handleDeleteEntry}
            onLoadSample={() => {
              loadSampleData();
              notify('Sample data added to your private account.', 'success');
            }}
          />
        )}

        {activeTab === 'add' && (
          <AddEntryView
            entries={state.entries}
            thresholds={state.thresholds}
            editingEntry={editingEntry}
            defaultPaperType={addDefaultType}
            onSave={handleSaveEntry}
            onCancelEdit={handleCancelEdit}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            entries={state.entries}
            thresholds={state.thresholds}
            targets={state.targets}
            theme={state.theme}
            onAddNew={() => handleQuickAdd('past_paper')}
          />
        )}

        {activeTab === 'past_papers' && (
          <HistoryView
            mode="past_papers"
            entries={state.entries}
            thresholds={state.thresholds}
            targets={state.targets}
            onEdit={(entry) => handleEditEntry(entry, 'past_papers')}
            onDelete={handleDeleteEntry}
            onAddNew={handleQuickAdd}
          />
        )}

        {activeTab === 'teacher_papers' && (
          <HistoryView
            mode="teacher_papers"
            entries={state.entries}
            thresholds={state.thresholds}
            targets={state.targets}
            onEdit={(entry) => handleEditEntry(entry, 'teacher_papers')}
            onDelete={handleDeleteEntry}
            onAddNew={handleQuickAdd}
          />
        )}

        {activeTab === 'targets' && (
          <TargetsView
            entries={state.entries}
            targets={state.targets}
            thresholds={state.thresholds}
            onUpdateTargets={updateTargets}
            onEditEntry={(entry) => handleEditEntry(entry, 'targets')}
            onNotify={notify}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            account={activeAccount}
            profile={state.profile}
            entries={state.entries}
            thresholds={state.thresholds}
            targets={state.targets}
            onUpdateProfile={updateProfile}
            onExportJson={exportJson}
            onImportJson={importData}
            onSignOut={handleSignOut}
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            theme={state.theme}
            thresholds={state.thresholds}
            entryCount={state.entries.length}
            onSetTheme={setTheme}
            onUpdateThresholds={updateThresholds}
            onExportJson={exportJson}
            onImportJson={importData}
            onLoadSample={loadSampleData}
            onResetAll={resetAllData}
            onNotify={notify}
          />
        )}
      </Layout>

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg border transition-all ${
            toast.tone === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-slate-900 text-white border-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-200'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 dark:text-emerald-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
