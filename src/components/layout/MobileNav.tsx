import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Globe,
  BookOpen,
  PenTool,
  BarChart3,
} from 'lucide-react';
import { MoreMenu } from './MoreMenu';

const mobileNavItems = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/languages', icon: Globe, label: 'Languages' },
  { to: '/vocabulary', icon: BookOpen, label: 'Vocab' },
  { to: '/practice', icon: PenTool, label: 'Practice' },
  { to: '/progress', icon: BarChart3, label: 'Progress' },
];

export function MobileNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-30 lg:hidden">
      <div className="flex items-center justify-around py-2">
        {mobileNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 px-1.5 py-1.5 rounded-lg text-xs transition-colors ${
                isActive
                  ? 'text-accent'
                  : 'text-primary-text-secondary'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
        <MoreMenu />
      </div>
    </nav>
  );
}
