import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Folder, Lock, OpenNewWindow, WarningCircle } from 'iconoir-react';
import { detectInAppBrowser, getCleanShareUrl } from '../lib/inAppBrowser';
import { CreatorFooter } from './CreatorFooter';
import { InAppBrowserDialog } from './InAppBrowserDialog';

interface UploadScreenProps {
  onFileSelected: (file: File) => void;
  errorMessage: string | null;
}

type StepPart = string | { chip: string };

const IOS_STEPS: StepPart[][] = [
  ['เปิด Google Maps แตะ ', { chip: 'รูปโปรไฟล์' }, ' มุมขวาบน'],
  ['เข้าเมนู ', { chip: 'ไทม์ไลน์ของคุณ' }],
  ['กด ', { chip: '⋯' }, ' มุมขวาบน เลือก ', { chip: 'ส่งออกข้อมูลไทม์ไลน์' }],
  ['เซฟไฟล์ ', { chip: 'location-history.json' }, ' แล้วเอามาเปิดตรงนี้'],
];

const ANDROID_STEPS: StepPart[][] = [
  ['เข้า ', { chip: 'ตั้งค่า' }, ' มือถือ เลือก ', { chip: 'ตำแหน่ง' }, ' → ', { chip: 'บริการตำแหน่ง' }],
  ['แตะเมนู ', { chip: 'ไทม์ไลน์' }],
  ['กด ', { chip: 'ส่งออกข้อมูลไทม์ไลน์' }],
  ['เลือกไฟล์ ', { chip: 'Timeline.json' }, ' ที่เซฟไว้ในเครื่อง'],
];

function AppleLogoIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

function AndroidLogoIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M17.523 15.341a.857.857 0 110-1.714.857.857 0 010 1.714zm-11.046 0a.857.857 0 110-1.714.857.857 0 010 1.714zm11.405-6.02l1.997-3.46a.416.416 0 10-.721-.416l-2.022 3.503a12.31 12.31 0 00-5.136-1.09 12.31 12.31 0 00-5.136 1.09L4.842 5.445a.416.416 0 10-.721.416l1.997 3.46C2.688 11.186.343 14.658 0 18.761h24c-.343-4.103-2.688-7.575-6.118-9.44z" />
    </svg>
  );
}

const MAX_FILE_BYTES = 350 * 1024 * 1024; // 350 MB safety guard against browser OOM

export function UploadScreen({ onFileSelected, errorMessage }: UploadScreenProps) {
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inAppInfo = useMemo(() => detectInAppBrowser(), []);
  const [showInAppDialog, setShowInAppDialog] = useState(() => inAppInfo.isInApp);

  useEffect(() => {
    if (!inAppInfo.isInApp && window.location.search.includes('openExternalBrowser=')) {
      window.history.replaceState(null, '', getCleanShareUrl(window.location.href));
    }
  }, [inAppInfo.isInApp]);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setLocalError(null);
    const isJsonName = file.name.toLowerCase().endsWith('.json');
    const isJsonMime = file.type === 'application/json' || file.type === 'text/json' || file.type === '';
    if (!isJsonName && !isJsonMime) {
      setLocalError('รองรับเฉพาะไฟล์ .json จาก Google Maps Timeline เท่านั้น');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setLocalError('ไฟล์ใหญ่เกิน 350 MB ลองเช็กว่าเป็นไฟล์ Timeline.json ที่ถูกต้องไหม');
      return;
    }
    onFileSelected(file);
  };

  const displayError = localError ?? errorMessage;

  const steps = platform === 'ios' ? IOS_STEPS : ANDROID_STEPS;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="flex min-h-dvh flex-col px-6 pt-9"
    >
      {/* Cute Brand Lockup */}
      <header className="mb-6 flex flex-col items-center text-center">
        <div className="flex items-center justify-center gap-3">
          <motion.img
            src={`${import.meta.env.BASE_URL}stickers/painaima-logo.png`}
            alt="โลโก้ ไปไหนมา ?"
            className="sticker-shadow h-11 w-auto select-none"
            whileHover={{ rotate: -6, scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          />
          <h1 className="text-[32px] font-extrabold leading-[1.2] tracking-tight text-[#1C1917]">
            ไปไหนมา ?
          </h1>
        </div>
        <p className="mt-2.5 text-[16px] leading-[1.5] text-[#6B655F]">
          ลองเดาดูว่าปี 2026 ที่ผ่านมา
        </p>
        <p className="mt-0.5 text-[16px] font-medium leading-[1.5] text-[#1C1917]">
          คุณออกบ้านไปไหนบ่อยสุด
        </p>
      </header>

      {/* Dismissible In-App Browser Helper Banner */}
      {inAppInfo.isInApp && !showInAppDialog && (
        <button
          type="button"
          onClick={() => setShowInAppDialog(true)}
          className="mb-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-[#B84A32]/20 bg-[#FDF0EC] px-3.5 py-2.5 text-center text-[13px] font-medium leading-[1.45] text-[#B84A32] transition-colors hover:bg-[#FCE6DE]"
        >
          <WarningCircle className="h-4 w-4 shrink-0" strokeWidth={1.9} />
          <span>
            กำลังเปิดใน {inAppInfo.appLabel} · ถ้าเลือกไฟล์ไม่ได้ แตะเพื่อเปิดใน{' '}
            {inAppInfo.os === 'ios' ? 'Safari' : 'Chrome'}
          </span>
        </button>
      )}

      {/* Main Focal Upload Card */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`paper-card rounded-[24px] p-6 text-center transition-all duration-200 ${
          isDragging ? 'scale-[1.01] border-[#B84A32] bg-[#FFFDF9] ring-2 ring-[#B84A32]/20' : ''
        }`}
      >
        <div className="mx-auto mb-5 flex h-36 w-36 items-center justify-center rounded-[22px] bg-[#F3EFE8]/85 p-3">
          <motion.img
            src={`${import.meta.env.BASE_URL}stickers/hero-suitcase.png`}
            alt="สติกเกอร์กระเป๋าเดินทางวินเทจ"
            className="sticker-shadow h-full w-full object-contain select-none"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        <h2 className="text-[20px] font-bold text-[#1C1917]">วางไฟล์ Timeline ตรงนี้</h2>
        <p className="mt-1.5 text-[14px] leading-[1.55] text-[#6B655F]">
          รองรับทั้ง <span className="font-medium text-[#1C1917]">Timeline.json</span> (Android) กับ{' '}
          <span className="font-medium text-[#1C1917]">location-history.json</span> (iOS)
        </p>

        <motion.label
          whileTap={{ scale: 0.98 }}
          className="mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1C1917] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#2F2A27] focus-within:ring-2 focus-within:ring-[#B84A32]/40"
        >
          <input
            type="file"
            className="sr-only"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <Folder className="h-5 w-5" strokeWidth={1.7} />
          <span>เลือกไฟล์ .json</span>
        </motion.label>

        <AnimatePresence>
          {displayError && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              role="alert"
              className="mt-3.5 rounded-2xl bg-[#FDF0EC] px-4 py-2.5 text-left text-[13px] leading-[1.5] text-[#B84A32]"
            >
              {displayError}
            </motion.p>
          )}
        </AnimatePresence>
      </section>

      {/* Soft Sage-Green Privacy Banner */}
      <div className="mt-4 flex items-center justify-center gap-2.5 rounded-[16px] border border-[#2F6F54]/15 bg-[#EDF5F0] px-4 py-3 text-center">
        <Lock className="h-4 w-4 shrink-0 text-[#2F6F54]" strokeWidth={1.7} />
        <p className="text-[13.5px] leading-[1.55] text-[#1C1917]">
          ข้อมูลไม่มีการอัปโหลดขึ้นระบบ
          <br />
          <span className="font-semibold text-[#2F6F54]">ปลอดภัยและเป็นส่วนตัว 100%</span>
        </p>
      </div>

      {/* Quick Export Guide */}
      <section className="mt-8">
        <h3 className="text-[16px] font-bold text-[#1C1917]">
          ยังไม่มีไฟล์? ดึงจากมือถือได้ใน 30 วิ
        </h3>

        {/* Clean 2-tab pill switcher with real Apple & Android brand icons */}
        <div
          role="tablist"
          aria-label="เลือกระบบมือถือ"
          className="relative mt-3 grid grid-cols-2 rounded-full bg-[#F3EFE8] p-1"
        >
          {(['ios', 'android'] as const).map((tab) => {
            const active = platform === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPlatform(tab)}
                className={`relative z-10 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-colors ${
                  active ? 'text-[#1C1917]' : 'text-[#6B655F]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="platform-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-white shadow-xs"
                  />
                )}
                {tab === 'ios' ? (
                  <AppleLogoIcon className="h-[15px] w-[15px] -translate-y-[0.5px]" />
                ) : (
                  <AndroidLogoIcon className="h-[16px] w-[16px]" />
                )}
                <span>{tab === 'ios' ? 'iPhone' : 'Android'}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.ol
            key={platform}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-3 divide-y divide-[#1C1917]/[0.08]"
          >
            {steps.map((parts, i) => (
              <li
                key={i}
                className="flex items-start gap-3 py-3 text-[15px] leading-[1.7] text-[#1C1917]"
              >
                <span className="tabular-nums mt-0.5 w-4 shrink-0 text-[14px] font-semibold text-[#6B655F]">
                  {i + 1}.
                </span>
                <span className="flex-1">
                  {parts.map((part, pi) =>
                    typeof part === 'string' ? (
                      <span key={pi}>{part}</span>
                    ) : (
                      <span
                        key={pi}
                        className="mx-0.5 inline-block rounded-lg bg-[#F3EFE8] px-2 py-0.5 text-[13.5px] font-semibold text-[#1C1917]"
                      >
                        {part.chip}
                      </span>
                    ),
                  )}
                </span>
              </li>
            ))}
          </motion.ol>
        </AnimatePresence>

        {/* Official Google Maps Help Link */}
        <div className="mt-4 flex justify-center">
          <a
            href="https://support.google.com/maps/answer/6258979?hl=th"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#B84A32] transition-opacity hover:opacity-80"
          >
            <span>ดูวิธีส่งออกไฟล์แบบละเอียดจาก Google Maps</span>
            <OpenNewWindow className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          </a>
        </div>
      </section>

      <div className="mt-auto">
        <CreatorFooter />
      </div>

      <InAppBrowserDialog
        info={inAppInfo}
        open={showInAppDialog}
        onClose={() => setShowInAppDialog(false)}
      />
    </motion.div>
  );
}
