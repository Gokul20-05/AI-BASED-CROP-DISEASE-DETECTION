import type { AppPage, FarmerUser } from '../types';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
  user: FarmerUser | null;
}

export function Footer({ onNavigate, user }: FooterProps) {
  return (
    <footer className="bg-white border-t border-[#E2E8DF] py-10 text-sm text-[#4B5E52]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <p className="font-display text-lg font-bold text-[#14261C]">AgriGuard AI</p>
          <p className="mt-1 text-xs text-[#4B5E52]">
            Detect Early, Protect Crops, Save Agriculture.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
          <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#14261C] cursor-pointer">
            Home
          </button>
          <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#14261C] cursor-pointer">
            Dashboard &amp; History
          </button>
          <button type="button" onClick={() => onNavigate('detect')} className="hover:text-[#14261C] cursor-pointer">
            AI Disease Scan
          </button>
          <button type="button" onClick={() => onNavigate('weather')} className="hover:text-[#14261C] cursor-pointer">
            Weather &amp; Crops
          </button>
          <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#14261C] cursor-pointer">
            About &amp; Contact
          </button>
          {!user && (
            <button type="button" onClick={() => onNavigate('login')} className="text-[#166534] font-semibold hover:underline cursor-pointer">
              Farmer Login
            </button>
          )}
        </nav>

        <p className="text-xs text-[#4B5E52]">
          © {new Date().getFullYear()} AgriGuard AI
        </p>
      </div>
    </footer>
  );
}
