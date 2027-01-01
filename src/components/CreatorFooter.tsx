import { Github } from 'iconoir-react';

export function CreatorFooter() {
  return (
    <footer className="mt-8 flex flex-col items-center gap-1.5 pb-6 text-center text-[13px] text-[#6B655F]">
      <p>สร้างสรรค์โดย vixtrz x Gemini</p>
      <a
        href="https://github.com/vixtrz"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[#6B655F] transition-colors hover:bg-[#F3EFE8] hover:text-[#1C1917]"
      >
        <Github className="h-4 w-4" strokeWidth={1.6} />
        <span>github.com/vixtrz</span>
      </a>
    </footer>
  );
}
