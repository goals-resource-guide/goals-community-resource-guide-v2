import React from 'react';
import { Bookmark } from 'lucide-react';

interface HeaderProps {
  packetCount: number;
  onOpenPacket: () => void;
  onOpenChat: () => void;
  onOpenGuidedMatch: () => void;
  onOpenCrisis: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  packetCount,
  onOpenPacket,
  onOpenChat,
  onOpenGuidedMatch,
  onOpenCrisis,
  onJumpToSection,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E4DDD4]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#directory"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-editorial text-xl font-semibold tracking-tight text-[#462269] border-b-2 border-[#D7B331] pb-0.5 whitespace-nowrap shrink-0"
        >
          GOALS Resource Guide
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5466]"
        >
          <button
            type="button"
            onClick={onOpenChat}
            className="text-[#462269] font-semibold hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Resource Chat
          </button>
          <a
            href="#directory"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('directory');
            }}
            className="hover:text-[#1F1A24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Directory
          </a>
          <button
            type="button"
            onClick={onOpenGuidedMatch}
            className="hover:text-[#1F1A24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Guided Match
          </button>
          <button
            type="button"
            onClick={onOpenCrisis}
            className="hover:text-[#9F1239] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Crisis Lines
          </button>
          <a
            href="#improvements"
            onClick={(e) => {
              e.preventDefault();
              onJumpToSection('improvements');
            }}
            className="hover:text-[#1F1A24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            What Changed
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenPacket}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#462269] hover:bg-[#331650] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>My Packet</span>
            {packetCount > 0 && (
              <span className="font-mono tabular-nums text-xs text-[#F4E19A] ml-0.5">
                ({packetCount})
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
