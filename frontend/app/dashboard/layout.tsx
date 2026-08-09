'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import {
  Sparkles, Menu, X, Sun, Moon, Search, Bell, LayoutDashboard, Upload,
  FolderOpen, BarChart3, LineChart, Brain, FileText, Settings, User, Lock,
} from 'lucide-react';
import { ThemeProvider, useTheme } from '@/components/theme-provider';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, locked: false },
  { href: '/dashboard/upload', label: 'Upload Dataset', icon: Upload, locked: false },
  { href: '/dashboard/datasets', label: 'My Datasets', icon: FolderOpen, locked: false },
  { href: '/dashboard/eda', label: 'EDA', icon: BarChart3, locked: true },
  { href: '/dashboard/visualizations', label: 'Visualizations', icon: LineChart, locked: true },
 // { href: '/dashboard/insights', label: 'AI Insights', icon: Brain, locked: false },
  { href: '/dashboard/reports', label: 'Reports', icon: FileText, locked: false },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings, locked: false },
  { href: '/dashboard/profile', label: 'Profile', icon: User, locked: false },
];

function DashboardShell({ children }: { children: ReactNode }) {
  const { isDark, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const bg = isDark ? 'bg-slate-950' : 'bg-slate-50';
  const text = isDark ? 'text-slate-50' : 'text-slate-900';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  const activeItem =
    NAV_ITEMS.find((n) => n.href === pathname) ??
    [...NAV_ITEMS].reverse().find((n) => n.href !== '/dashboard' && pathname.startsWith(n.href));

  return (
    <div className={`h-screen overflow-hidden flex ${bg} ${text}`}>
      <aside
        className={`fixed md:relative inset-y-0 left-0 z-50 w-64 h-full flex-shrink-0 border-r ${cardBorder} ${cardBg} backdrop-blur-xl flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
      >
        <div className={`flex items-center justify-between px-5 py-5 border-b ${cardBorder} flex-shrink-0`}>
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-blue-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-lg">Insight AI</span>
          </Link>
          <button className="md:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === activeItem?.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-gradient-to-r from-indigo-500/15 to-purple-500/15 text-indigo-400' : `${textMuted} hover:bg-slate-500/10`
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.locked && <Lock className="w-3 h-3 opacity-50" />}
              </Link>
            );
          })}
        </nav>
      </aside>

      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-black/50 z-40 md:hidden" />}

      <div className="flex-1 flex flex-col min-w-0">
        <header className={`flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b ${cardBorder} ${cardBg} backdrop-blur-xl flex-shrink-0`}>
          <div className="flex items-center gap-3 min-w-0">
            <button className="md:hidden flex-shrink-0" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-display font-semibold text-sm sm:text-base truncate">{activeItem?.label ?? 'Dashboard'}</h2>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <div className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border ${cardBorder} ${textMuted}`}>
              <Search className="w-3.5 h-3.5" />
              <span className="text-xs">Search\u2026</span>
            </div>
            <button onClick={toggleTheme} aria-label="Toggle theme" className={`p-2 rounded-lg border ${cardBorder} ${textMuted} hover:opacity-80 transition-opacity`}>
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button aria-label="Notifications" className={`p-2 rounded-lg border ${cardBorder} ${textMuted} hover:opacity-80 transition-opacity relative`}>
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500" />
            </button>
            {/* Real signed-in user menu, backed by the actual Clerk session --
                replaces the artifact's hardcoded "JD" initials avatar. */}
            <UserButton afterSignOutUrl="/" />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <DashboardShell>{children}</DashboardShell>
    </ThemeProvider>
  );
}
