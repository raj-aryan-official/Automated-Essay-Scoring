import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../api';
import { Tooltip, Badge } from '../ui';
import {
  LayoutDashboard,
  FileText,
  PenTool,
  Cpu,
  BarChart3,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export interface NavItemConfig {
  label: string;
  path: string;
  icon: React.ReactNode;
  allowedRoles: UserRole[];
  badgeText?: string;
  badgeVariant?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    allowedRoles: ['VIEWER', 'TEACHER', 'ML_ENGINEER', 'ADMIN'],
  },
  {
    label: 'Submit Essay',
    path: '/submit',
    icon: <PenTool className="w-4 h-4 shrink-0" />,
    allowedRoles: ['TEACHER', 'ADMIN'],
  },
  {
    label: 'Essay Manager',
    path: '/essays',
    icon: <FileText className="w-4 h-4 shrink-0" />,
    allowedRoles: ['VIEWER', 'TEACHER', 'ML_ENGINEER', 'ADMIN'],
  },
  {
    label: 'Inference Jobs',
    path: '/jobs',
    icon: <Cpu className="w-4 h-4 shrink-0" />,
    allowedRoles: ['ML_ENGINEER', 'ADMIN'],
  },
  {
    label: 'Model Evaluation',
    path: '/evaluation',
    icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    allowedRoles: ['ML_ENGINEER', 'ADMIN'],
  },
];

export interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onItemClick?: () => void;
  isMobileDrawer?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  onItemClick,
  isMobileDrawer = false,
}) => {
  const { user, hasRole } = useAuth();

  // Filter items based on active user role
  const visibleItems = NAV_ITEMS.filter((item) => hasRole(item.allowedRoles));

  return (
    <aside
      className={`h-full flex flex-col justify-between bg-white dark:bg-[#09090b] border-r border-zinc-200 dark:border-zinc-800 transition-all duration-200 select-none ${
        isMobileDrawer
          ? 'w-full'
          : isCollapsed
          ? 'w-[72px]'
          : 'w-64'
      }`}
    >
      {/* Top Branding Section with Clickable Logo */}
      <div>
        <div className="h-16 flex items-center justify-between px-4 border-b border-zinc-200 dark:border-zinc-800">
          <Link
            to="/dashboard"
            onClick={onItemClick}
            className="flex items-center gap-3 overflow-hidden group focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 rounded-md p-1 -m-1"
            title="Go to Dashboard"
          >
            <div className="w-8 h-8 rounded-md bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-950 shrink-0 font-bold text-xs tracking-wider group-hover:scale-105 transition-transform">
              AES
            </div>
            {(!isCollapsed || isMobileDrawer) && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 tracking-tight truncate group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
                  Essay Scoring
                </span>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono tracking-wider truncate">
                  BERT Regression
                </span>
              </div>
            )}
          </Link>

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Link List */}
        <nav
          className="p-3 space-y-1.5 focus:outline-none"
          aria-label="Sidebar Navigation"
        >
          {visibleItems.map((item) => {
            const navLink = (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onItemClick}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-colors duration-150 relative focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 min-h-[44px] ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold shadow-sm'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-950 dark:hover:text-white'
                  } ${isCollapsed && !isMobileDrawer ? 'justify-center px-0' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={isActive ? 'text-white dark:text-zinc-950' : 'text-zinc-500 dark:text-zinc-400'}>
                      {item.icon}
                    </span>

                    {(!isCollapsed || isMobileDrawer) && (
                      <span className="truncate flex-1 tracking-tight">{item.label}</span>
                    )}

                    {(!isCollapsed || isMobileDrawer) && item.badgeText && (
                      <Badge
                        variant={item.badgeVariant ?? 'default'}
                        size="sm"
                        className="ml-auto"
                      >
                        {item.badgeText}
                      </Badge>
                    )}
                  </>
                )}
              </NavLink>
            );

            if (isCollapsed && !isMobileDrawer) {
              return (
                <Tooltip key={item.path} content={item.label} position="right">
                  {navLink}
                </Tooltip>
              );
            }

            return navLink;
          })}
        </nav>
      </div>

      {/* Bottom User Role Summary Badge */}
      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
        <div
          className={`flex items-center gap-2.5 p-2 rounded-md bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800 ${
            isCollapsed && !isMobileDrawer ? 'justify-center p-1' : ''
          }`}
        >
          <div className="w-7 h-7 rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center font-bold text-xs shrink-0">
            {user?.email?.charAt(0).toUpperCase() ?? 'U'}
          </div>

          {(!isCollapsed || isMobileDrawer) && (
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {user?.email ?? 'Not signed in'}
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono tracking-wider truncate">
                {user?.role?.replace('_', ' ') ?? 'GUEST'}
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
