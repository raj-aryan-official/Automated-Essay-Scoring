import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { Drawer } from '../ui';
import { WifiOff, Mail, Phone, ExternalLink } from 'lucide-react';

export interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const location = useLocation();
  const currentYear = new Date().getFullYear();

  const [isCollapsed, setIsCollapsed] = React.useState<boolean>(() => {
    return window.innerWidth >= 768 && window.innerWidth < 1024;
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState<boolean>(false);
  const [isOnline, setIsOnline] = React.useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Auto-collapse on resize to tablet width & reset mobile menu on desktop
  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setIsCollapsed(true);
      } else if (window.innerWidth >= 1024) {
        setIsCollapsed(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Online / offline connection detection
  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-heading flex flex-col font-sans overflow-x-hidden max-w-full w-full">
      {/* Skip to Main Content Link for WCAG Keyboard Navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-zinc-900 focus:text-white focus:rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
      >
        Skip to main content
      </a>

      <div className="flex-1 flex overflow-hidden min-w-0 max-w-full">
        {/* Desktop & Tablet Sidebar */}
        <div className="hidden md:flex shrink-0 h-screen sticky top-0 z-20">
          <Sidebar
            isCollapsed={isCollapsed}
            onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
          />
        </div>

        {/* Mobile Slide-Over Drawer Navigation */}
        <Drawer
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          position="left"
          size="sm"
          title="Navigation Menu"
          description="AES Academic Platform"
        >
          <div className="h-full -m-5">
            <Sidebar
              isCollapsed={false}
              onToggleCollapse={() => {}}
              onItemClick={() => setIsMobileMenuOpen(false)}
              isMobileDrawer
            />
          </div>
        </Drawer>

        {/* Main Content Pane */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-y-auto overflow-x-hidden bg-surface-level">
          <TopBar onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none min-w-0 max-w-full">
            <div key={location.pathname} className="min-h-0 min-w-0 max-w-full">
              {children}
            </div>
          </main>

          {/* Offline Connection Banner */}
          {!isOnline && (
            <div className="border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 px-4 py-2 text-center text-xs font-medium">
              <span className="flex items-center justify-center gap-1.5">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                Network offline: Cached operations will synchronize when your connection is restored.
              </span>
            </div>
          )}

          {/* Clean Editorial Footer */}
          <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] text-zinc-600 dark:text-zinc-400 text-xs py-8 px-4 sm:px-6 lg:px-8 mt-auto">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
              {/* Brand and Copyright */}
              <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
                <div className="w-6 h-6 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center text-[10px] font-bold">
                  AES
                </div>
                <span>
                  &copy; {currentYear} Automated Essay Scoring Platform. All rights reserved.
                </span>
              </div>

              {/* Functional Navigation Links */}
              <nav aria-label="Footer Navigation" className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
                <Link to="/dashboard" className="text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors">
                  Dashboard
                </Link>
                <Link to="/submit" className="text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors">
                  Submit Essay
                </Link>
                <Link to="/essays" className="text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors">
                  Essay Manager
                </Link>
                <Link to="/jobs" className="text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors">
                  Jobs Telemetry
                </Link>
                <Link to="/evaluation" className="text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors">
                  Model Evaluation
                </Link>
                <a
                  href="/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors"
                >
                  <span>API Docs</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </nav>

              {/* Clickable Contact Email and Phone */}
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
                <a
                  href="mailto:support@aes.local"
                  className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors"
                  title="Contact Support via Email"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>support@aes.local</span>
                </a>
                <span className="text-zinc-300 dark:text-zinc-700 hidden sm:inline">|</span>
                <a
                  href="tel:+18005550199"
                  className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:underline transition-colors"
                  title="Contact Support via Phone"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>+1 (800) 555-0199</span>
                </a>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};
