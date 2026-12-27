import React, { useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  PlusCircle,
  Settings,
  Sun,
  Target,
  User,
  X,
} from 'lucide-react';
import { NavTab, StudentProfile, ThemeMode } from '../types';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onQuickAdd: () => void;
  onSignOut: () => void;
  userEmail: string;
  isEditing: boolean;
  entryCount: number;
  profile: StudentProfile;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'add', label: 'Add Marks', icon: PlusCircle },
  { id: 'analytics', label: 'Analytics & Graphs', icon: BarChart3 },
  { id: 'past_papers', label: 'Past Papers Log', icon: BookOpenCheck },
  { id: 'teacher_papers', label: 'Teacher Papers', icon: GraduationCap },
  { id: 'targets', label: 'Targets & Weaknesses', icon: Target },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Student Portal',
  add: 'Add Marks',
  analytics: 'Analytics & Graphs',
  past_papers: 'Past Papers Log',
  teacher_papers: 'Teacher Papers',
  targets: 'Targets & Weaknesses',
  profile: 'Student Profile',
  settings: 'Settings & Backup',
};

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onQuickAdd,
  onSignOut,
  userEmail,
  isEditing,
  entryCount,
  profile,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const pageTitle = activeTab === 'add' && isEditing ? 'Edit Paper Entry' : TAB_TITLES[activeTab];
  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'YP';

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  const renderSidebarContent = (onClose?: () => void) => (
    <div className="flex flex-col h-full">
      {/* Brand Lockup */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 via-sky-500 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2.2 11.6L6.1 4.4L9.3 9.4L13.8 3.2"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[14px] tracking-tight text-slate-900 dark:text-slate-100 truncate">
              A/L Paper Tracker
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Student Portal
            </div>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Sidebar navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-cyan-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-sky-600 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Theme Switcher & Mini Profile */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          aria-label={`Switch to ${theme === 'dark' ? 'Portal Light' : 'Portal Dark'} Mode`}
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Moon className="w-4 h-4 text-violet-600 shrink-0" />
            )}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </span>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {theme === 'dark' ? 'DARK' : 'LIGHT'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleNav('profile')}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors text-left"
        >
          <div className="w-8 h-8 rounded-full bg-slate-900 text-white dark:bg-cyan-500/20 dark:text-cyan-300 dark:border dark:border-cyan-500/30 flex items-center justify-center text-xs font-semibold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {profile.name}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {userEmail || `${entryCount} papers logged`}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign Out / Switch Account</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f4f6fa] text-slate-900 dark:bg-[#0f172a] dark:text-slate-100">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#131c31] border-r border-slate-200 dark:border-slate-800/90">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-white dark:bg-[#131c31] border-r border-slate-200 dark:border-slate-800 shadow-2xl">
            {renderSidebarContent(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-15 md:h-16 px-4 md:px-7 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#0f172a]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm md:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {pageTitle}
            </h1>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate">
              {profile.stream}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131c31] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-violet-600" />
              )}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {activeTab !== 'add' && (
              <button
                type="button"
                onClick={onQuickAdd}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs md:text-sm font-medium bg-sky-600 text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Log New Paper</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 md:px-7 py-5 md:py-7 pb-12">
          {children}
        </main>
      </div>
    </div>
  );
};
