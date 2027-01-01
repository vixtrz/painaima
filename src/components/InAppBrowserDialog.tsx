import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, OpenNewWindow, WarningCircle, Xmark } from 'iconoir-react';
import {
  buildAndroidChromeIntentUrl,
  buildLineExternalUrl,
  copyTextToClipboard,
  getCleanShareUrl,
  type InAppBrowserInfo,
} from '../lib/inAppBrowser';

interface InAppBrowserDialogProps {
  info: InAppBrowserInfo;
  open: boolean;
  onClose: () => void;
}

export function InAppBrowserDialog({ info, open, onClose }: InAppBrowserDialogProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const targetBrowser = info.os === 'ios' ? 'Safari' : 'Chrome';
  const isLine = info.app === 'line';
  const isAndroidNonLine = info.os === 'android' && !isLine;
  const isIosNonLine = info.os === 'ios' && !isLine;

  const handleCopy = async () => {
    const cleanUrl = getCleanShareUrl(window.location.href);
    const ok = await copyTextToClipboard(cleanUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleOpenExternal = () => {
    const href = window.location.href;
    if (isLine) {
      window.location.href = buildLineExternalUrl(href);
    } else if (isAndroidNonLine) {
      window.location.href = buildAndroidChromeIntentUrl(href);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 px-5 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inapp-dialog-title"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[366px] rounded-[24px] border border-[#1C1917]/10 bg-[#FAF7F2] p-6 shadow-xl"
          >
            {/* Top Pill + Close */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE8] px-3 py-1 text-[12.5px] font-semibold text-[#1C1917]">
                <WarningCircle className="h-3.5 w-3.5 shrink-0 text-[#B84A32]" strokeWidth={2} />
                <span>เปิดใน {info.appLabel} อยู่</span>
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#6B655F] transition-colors hover:bg-[#F3EFE8] hover:text-[#1C1917]"
              >
                <Xmark className="h-4.5 w-4.5" strokeWidth={2} />
              </button>
            </div>

            {/* Heading & Explanation */}
            <h2
              id="inapp-dialog-title"
              className="mt-4 text-[21px] font-extrabold leading-[1.35] text-[#1C1917]"
            >
              เปิดใน {targetBrowser} เพื่อเลือกไฟล์ได้ครบ
            </h2>
            <p className="mt-2 text-[14.5px] leading-[1.6] text-[#6B655F]">
              บราวเซอร์ในแอป{info.appLabel === 'แอปนี้' ? '' : ` ${info.appLabel}`}{' '}
              มักบล็อกการเลือกไฟล์ .json และการเซฟรูปลงเครื่อง
            </p>

            {/* Case 1: LINE (iOS & Android) */}
            {isLine && (
              <div className="mt-5 flex flex-col gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleOpenExternal}
                  className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1C1917] px-5 text-[15.5px] font-semibold text-white transition-colors hover:bg-[#2F2A27]"
                >
                  <OpenNewWindow className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                  <span>เปิดใน {targetBrowser}</span>
                </motion.button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#1C1917]/15 bg-white px-5 text-[14.5px] font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 shrink-0 text-[#2F6F54]" strokeWidth={2.2} />
                      <span className="text-[#2F6F54]">คัดลอกลิงก์แล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                      <span>คัดลอกลิงก์</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Case 2: Android non-LINE (Messenger / FB / IG / TikTok / generic WebView) */}
            {isAndroidNonLine && (
              <div className="mt-5 flex flex-col gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleOpenExternal}
                  className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1C1917] px-5 text-[15.5px] font-semibold text-white transition-colors hover:bg-[#2F2A27]"
                >
                  <OpenNewWindow className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                  <span>เปิดใน Chrome</span>
                </motion.button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#1C1917]/15 bg-white px-5 text-[14.5px] font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 shrink-0 text-[#2F6F54]" strokeWidth={2.2} />
                      <span className="text-[#2F6F54]">คัดลอกลิงก์แล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                      <span>คัดลอกลิงก์</span>
                    </>
                  )}
                </button>

                <p className="mt-1 rounded-[16px] bg-[#F3EFE8] px-3.5 py-2.5 text-[13px] leading-[1.55] text-[#6B655F]">
                  ถ้ากดแล้วไม่เด้ง ให้แตะ <span className="font-semibold text-[#1C1917]">⋮</span>{' '}
                  มุมขวาบน แล้วเลือก &ldquo;เปิดใน Chrome&rdquo;
                </p>
              </div>
            )}

            {/* Case 3: iOS non-LINE (Messenger / FB / IG / TikTok) */}
            {isIosNonLine && (
              <div className="mt-5 flex flex-col gap-3">
                <div className="rounded-[16px] bg-[#F3EFE8] p-3.5 text-[13.5px] leading-[1.65] text-[#1C1917]">
                  <p>
                    1. แตะ <span className="font-bold">⋯</span> มุมขวาล่างหรือขวาบนของจอ
                  </p>
                  <p>2. เลือก &ldquo;เปิดใน Safari&rdquo; หรือคัดลอกลิงก์ไปวางใน Safari</p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCopy}
                  className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1C1917] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#2F2A27]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4.5 w-4.5 shrink-0 text-[#86EFAC]" strokeWidth={2.2} />
                      <span>คัดลอกแล้ว เอาไปวางใน Safari ได้เลย</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                      <span>คัดลอกลิงก์ไปเปิดใน Safari</span>
                    </>
                  )}
                </motion.button>
              </div>
            )}

            {/* Fallback for non-iOS/non-Android edge case */}
            {!isLine && !isAndroidNonLine && !isIosNonLine && (
              <div className="mt-5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCopy}
                  className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1C1917] px-5 text-[15.5px] font-semibold text-white transition-colors hover:bg-[#2F2A27]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4.5 w-4.5 shrink-0 text-[#86EFAC]" strokeWidth={2.2} />
                      <span>คัดลอกลิงก์แล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4.5 w-4.5 shrink-0" strokeWidth={1.9} />
                      <span>คัดลอกลิงก์</span>
                    </>
                  )}
                </motion.button>
              </div>
            )}

            {/* Quiet Dismiss Link */}
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer py-1 text-[13.5px] font-medium text-[#6B655F] transition-colors hover:text-[#1C1917]"
              >
                ลองใช้งานต่อในหน้านี้
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
