import React, { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Breadcrumbs } from './Breadcrumbs';
import { Button } from '../ui';
import { Menu, LogOut, ChevronDown } from 'lucide-react';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

const PAGE_TITLES: Record<string, string> = {
  '/': 'Submit Essay - Automated Essay Scoring',
  '/dashboard': 'Dashboard - Automated Essay Scoring',
  '/submit': 'Submit Essay - Automated Essay Scoring',
  '/essays': 'Essay Manager - Automated Essay Scoring',
  '/jobs': 'Inference Job Telemetry - Automated Essay Scoring',
  '/evaluation': 'Model Evaluation & QWK - Automated Essay Scoring',
  '/login': 'Sign In - Automated Essay Scoring',
  '/404': '404 Page Not Found - Automated Essay Scoring',
};

const PAGE_HEADINGS: Record<string, string> = {
  '/': 'Submit Essay for Assessment',
  '/dashboard': 'Dashboard Overview',
  '/submit': 'Submit Essay for Assessment',
  '/essays': 'Essay Manager & Submissions',
  '/jobs': 'Inference Job Telemetry',
  '/evaluation': 'Model Evaluation & QWK Metrics',
};

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState<boolean>(false);
  const userMenuRef = React.useRef<HTMLDivElement>(null);

  // Close user dropdown on click outside or Escape
  React.useEffect(() => {
    if (!isUserMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isUserMenuOpen]);

  // Dynamically update document title on route change
  useEffect(() => {
    const docTitle = PAGE_TITLES[location.pathname] ||
      (location.pathname.startsWith('/essays/')
        ? 'Essay Score Workspace - Automated Essay Scoring'
        : 'Automated Essay Scoring Platform');
    document.title = docTitle;
  }, [location.pathname]);

  const handleLogout = () => {
    setIsUserMenuOpen(false);
    logout();
    navigate('/login');
  };

  // Determine page heading
  let pageHeading = PAGE_HEADINGS[location.pathname];
  if (!pageHeading) {
    if (location.pathname.startsWith('/essays/')) {
      pageHeading = 'Essay Score Workspace';
    } else {
      pageHeading = 'Automated Essay Scoring';
    }
  }

  return (
    <header className="h-16 bg-white/95 dark:bg-[#09090b]/95 border-b border-zinc-200 dark:border-zinc-800 backdrop-blur sticky top-0 z-30 px-4 md:px-6 flex items-center justify-between transition-colors duration-150">
      {/* Left: Mobile Toggle & Page Heading & Breadcrumbs */}
      <div className="flex items-center gap-3 md:gap-4 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open mobile navigation menu"
          className="md:hidden w-10 h-10 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile brand monogram */}
        <Link
          to="/dashboard"
          className="md:hidden w-8 h-8 rounded-md bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-950 text-xs font-bold shrink-0"
          title="Dashboard"
        >
          AES
        </Link>

        <div className="flex flex-col min-w-0">
          <span className="text-xs md:text-sm font-bold text-zinc-900 dark:text-zinc-100 tracking-tight truncate">
            {pageHeading}
          </span>
          <div className="hidden sm:block">
            <Breadcrumbs />
          </div>
        </div>
      </div>

      {/* Right: User Menu */}
      <div className="flex items-center gap-2">
        {isAuthenticated && user ? (
          <div ref={userMenuRef} className="relative flex items-center pl-2 border-l border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              id="user-menu-button"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              aria-expanded={isUserMenuOpen}
              aria-haspopup="true"
              aria-label={`User menu for ${user.email}`}
              className="flex items-center gap-2 p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 text-left transition-colors"
            >
              <div className="w-8 h-8 rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center font-bold text-xs shrink-0">
                {user.email.charAt(0).toUpperCase()}
              </div>

              <div className="hidden lg:flex flex-col min-w-0 pr-1">
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-[140px]">
                  {user.email.split('@')[0]}
                </span>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono tracking-wider truncate">
                  {user.role.replace('_', ' ')}
                </span>
              </div>

              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            </button>

            {isUserMenuOpen && (
              <div
                role="menu"
                aria-orientation="vertical"
                aria-labelledby="user-menu-button"
                className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-zinc-900 rounded-md border border-zinc-200 dark:border-zinc-800 shadow-md py-1.5 z-50 animate-fade-in"
              >
                <div className="px-3 py-2 border-b border-zinc-100 dark:border-zinc-800">
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {user.email}
                  </p>
                  <p className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Role: {user.role.replace('_', ' ')}
                  </p>
                </div>

                <div className="p-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/login')}
          >
            Sign In
          </Button>
        )}
      </div>
    </header>
  );
};
