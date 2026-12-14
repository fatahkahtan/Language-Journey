import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Globe,
  BookOpen,
  Library,
  PenTool,
  BarChart3,
  LogOut,
  BookMarked,
  CalendarClock,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/schedule', icon: CalendarClock, label: 'My Schedule' },
  { to: '/languages', icon: Globe, label: 'My Languages' },
  { to: '/vocabulary', icon: BookOpen, label: 'Vocabulary Bank' },
  { to: '/resources', icon: Library, label: 'Learning Resources' },
  { to: '/practice', icon: PenTool, label: 'Practice Studio' },
  { to: '/progress', icon: BarChart3, label: 'Progress & Analytics' },
];

export function Sidebar() {
  const { user, signOut } = useAuth();

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-gray-100 flex flex-col z-30 hidden lg:flex">
      {/* Logo */}
      <div className="p-6 border-b border-gray-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center">
            <BookMarked className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-primary-text text-sm">Language Journey</h1>
            <p className="text-xs text-primary-text-secondary">One Day. One Language.</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent-light text-accent-hover'
                  : 'text-primary-text-secondary hover:bg-gray-50 hover:text-primary-text'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="p-4 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-accent-light rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-accent">
                {user?.user_metadata?.display_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <span className="text-sm text-primary-text-secondary truncate max-w-[140px]">
              {user?.user_metadata?.display_name || user?.email || 'User'}
            </span>
          </div>
          <button
            onClick={signOut}
            className="p-1.5 text-primary-text-secondary hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
