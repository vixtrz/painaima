import { Globe } from 'iconoir-react';

export function CreatorFooter() {
  return (
    <footer className="mt-8 flex flex-col items-center gap-1.5 pb-6 text-center text-[13px] text-[#6B655F]">
      <p>สร้างสรรค์โดย vixtrz x Gemini</p>
      <a
        href="https://vixtrz.github.io/painaima/"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[#6B655F] transition-colors hover:bg-[#F3EFE8] hover:text-[#1C1917]"
      >
        <Globe className="h-4 w-4 shrink-0" strokeWidth={1.6} />
        <span>vixtrz.github.io/painaima</span>
      </a>
    </footer>
  );
}
