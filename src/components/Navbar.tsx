import { useState } from 'react';
import { Briefcase, LogOut, Menu, UserCheck, X } from 'lucide-react';
import { PageView } from '../types';

interface NavbarProps {
  currentPage: PageView;
  onNavigate: (page: PageView) => void;
  isSignedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: PageView; label: string }[] = [
  { id: 'home', label: 'Shaqooyinka' },
  { id: 'reports', label: 'Warbixinada' },
  { id: 'admin', label: 'Maamulka' },
];

export function Navbar({
  currentPage,
  onNavigate,
  isSignedIn,
  onSignIn,
  onSignOut,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isJobsActive = currentPage === 'home' || currentPage === 'detail';

  const handleNavClick = (page: PageView) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FDFCFF] border-b border-[#C5C6CF]">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 h-[60px] md:h-[68px] flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap text-left rounded min-h-[44px] focus-visible:outline-2"
        >
          <span className="w-8 h-8 md:w-9 md:h-9 rounded-lg bg-[#0F2547] flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4 md:w-5 md:h-5 text-[#F59E0B]" aria-hidden="true" />
          </span>
          <span className="font-headline text-base md:text-lg font-bold tracking-tight text-[#0F2547]">
            Shaqadoon
          </span>
        </button>

        {/* Zone 2: Desktop single-line navigation links */}
        <nav aria-label="Hagidda guud" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active =
              item.id === 'home' ? isJobsActive : currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 pb-1 transition-colors duration-150 ${
                  active
                    ? 'text-[#0F2547] border-b-2 border-[#F59E0B]'
                    : 'text-[#44474E] hover:text-[#0F2547]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth action + Mobile website menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 md:px-4 py-2 min-h-[44px] md:min-h-10 rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0F2547] text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#ECF0FF] transition-colors duration-150"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Ka bax</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 md:px-4 py-2 min-h-[44px] md:min-h-10 rounded-lg bg-[#F59E0B] text-[#2A1700] text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity duration-150"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>Soo Gal</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Xir liiska bogagga' : 'Fur liiska bogagga'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0F2547] hover:bg-[#ECF0FF] transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Website Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Hagidda mobaylka"
          className="md:hidden border-t border-[#C5C6CF] bg-[#FDFCFF] px-4 py-3 flex flex-col gap-1.5 shadow-sm"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.id === 'home' ? isJobsActive : currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full text-left px-3.5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#ECF0FF] text-[#0F2547] border-l-4 border-[#F59E0B]'
                    : 'text-[#44474E] hover:bg-[#F4F7FC] hover:text-[#0F2547]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
