import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CalendarClock, Library, MoreHorizontal, X } from 'lucide-react';

/** Secondary destinations on mobile. Add future pages here instead of growing the bottom bar. */
const moreItems = [
  { to: '/schedule', icon: CalendarClock, label: 'My Schedule' },
  { to: '/resources', icon: Library, label: 'Learning Resources' },
];

export function MoreMenu() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isActive = moreItems.some((i) => pathname.startsWith(i.to));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex flex-1 flex-col items-center gap-1 px-1.5 py-1.5 rounded-lg text-xs transition-colors ${
          isActive || open ? 'text-accent' : 'text-primary-text-secondary'
        }`}
      >
        <MoreHorizontal className="w-5 h-5" />
        <span>More</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-label="More">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 bottom-16 mx-3 bg-white rounded-xl border border-gray-100 shadow-xl p-2">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-sm font-semibold text-primary-text">More</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {moreItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive: a }) =>
                  `flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                    a ? 'bg-accent-light text-accent-hover' : 'text-primary-text hover:bg-gray-50'
                  }`
                }
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
