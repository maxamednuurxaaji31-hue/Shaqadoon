import { Briefcase } from 'lucide-react';
import { PageView } from '../types';

interface FooterProps {
  onNavigate: (page: PageView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0F2547] text-white border-t border-[#1C3053] py-10">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#F59E0B] flex items-center justify-center">
              <Briefcase className="w-4 h-4 text-[#2A1700]" aria-hidden="true" />
            </span>
            <span className="font-headline text-lg font-bold text-white">
              Shaqadoon
            </span>
          </div>
          <p className="text-sm text-[#ECF0FF] max-w-md leading-relaxed">
            Madal casri ah oo isku xirta xirfadlayaasha Soomaaliyeed iyo shirkadaha ugu waaweyn dalka iyo dibadda.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-[#F59E0B]">
            Bogagga Muhiimka ah
          </h4>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left text-sm text-[#ECF0FF] hover:text-white transition-colors"
          >
            Raadi Shaqooyin
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="text-left text-sm text-[#ECF0FF] hover:text-white transition-colors"
          >
            Warbixinada
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="text-left text-sm text-[#ECF0FF] hover:text-white transition-colors"
          >
            Maamulka
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-[#F59E0B]">Xiriirka</h4>
          <span className="text-sm text-[#ECF0FF]">xiriir@shaqadoon.so</span>
          <span className="text-sm text-[#ECF0FF]">
            Muqdisho · Hargeysa · Garoowe
          </span>
          <span className="text-xs font-semibold text-[#B3C7F1] pt-1">
            © 2026 Shaqadoon
          </span>
        </div>
      </div>
    </footer>
  );
}
