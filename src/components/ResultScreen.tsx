import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Airplane,
  Bicycle,
  Bus,
  Car,
  Check,
  Compass,
  Download,
  EyeClosed,
  Globe,
  HomeSimpleDoor,
  Map,
  MapPin,
  Motorcycle,
  Refresh,
  ShareAndroid,
  Train,
  Tram,
  Walking,
} from 'iconoir-react';
import { renderShareCard } from '../lib/cardRenderer';
import { formatDistanceComparison, getScoreBadgeText } from '../lib/trivia';
import type { AnalysisResult, TravelMode } from '../lib/types';
import { CreatorFooter } from './CreatorFooter';

function ModeIcon({ mode, className }: { mode: TravelMode; className?: string }) {
  switch (mode) {
    case 'FLYING':
      return <Airplane className={className} strokeWidth={1.8} />;
    case 'IN_SUBWAY':
      return <Tram className={className} strokeWidth={1.8} />;
    case 'IN_TRAIN':
      return <Train className={className} strokeWidth={1.8} />;
    case 'MOTORCYCLING':
      return <Motorcycle className={className} strokeWidth={1.8} />;
    case 'CYCLING':
      return <Bicycle className={className} strokeWidth={1.8} />;
    case 'IN_BUS':
      return <Bus className={className} strokeWidth={1.8} />;
    case 'WALKING':
      return <Walking className={className} strokeWidth={1.8} />;
    default:
      return <Car className={className} strokeWidth={1.8} />;
  }
}

interface ResultScreenProps {
  result: AnalysisResult;
  answers: boolean[];
  onReset: () => void;
}

function useCountUp(target: number, durationMs = 950): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return val;
}

export function ResultScreen({ result, answers, onReset }: ResultScreenProps) {
  const { stats, character } = result;
  const score = answers.filter(Boolean).length;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hideLocation, setHideLocation] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const animatedKm = useCountUp(stats.totalDistanceKm, 950);

  // Pre-render the 1080x1920 IG share card quietly on the hidden canvas whenever toggle changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderShareCard(canvas, {
      result,
      answers,
      hideLocation,
      prodUrl: 'https://vixtrz.github.io/painaima/',
    });
  }, [result, answers, hideLocation]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const renderAndGetBlob = async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    await renderShareCard(canvas, {
      result,
      answers,
      hideLocation,
      prodUrl: 'https://vixtrz.github.io/painaima/',
    });
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1);
    });
  };

  const handleSave = async () => {
    setIsExporting(true);
    try {
      const blob = await renderAndGetBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `painaima-${stats.year}-${character.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('เซฟรูป 9:16 ลงเครื่องแล้ว');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    setIsExporting(true);
    try {
      const blob = await renderAndGetBlob();
      if (!blob) return;
      const file = new File([blob], `painaima-${stats.year}-${character.id}.png`, {
        type: 'image/png',
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: `ไปไหนมา ? ปี ${stats.year}`,
            text: `ปี ${stats.year} ฉันเป็นสาย "${character.nameTh}" ทายถูก ${score}/5 ข้อ`,
            files: [file],
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }
      await handleSave();
    } finally {
      setIsExporting(false);
    }
  };

  const secondMode = stats.modes[1];
  const topArea = stats.topAreas[0];

  const tile3 = hideLocation
    ? {
        label: 'จุดเช็กอินทั้งหมด',
        value: `${stats.uniquePlaces.toLocaleString('th-TH')} แห่ง`,
        sub:
          stats.countriesAbroad.length > 0
            ? `${stats.uniqueProvinces} จังหวัด · ${stats.countriesAbroad.length} ประเทศ`
            : `กระจายไป ${stats.uniqueProvinces} จังหวัด`,
      }
    : topArea
      ? {
          label: 'ไปบ่อยสุด',
          value: topArea.isBangkok
            ? topArea.label
            : topArea.isThailand &&
                stats.homeArea?.isThailand &&
                topArea.region === stats.homeArea.region
              ? topArea.districtLabel
              : topArea.shortLabel,
          sub: `${topArea.days} วัน · ${Math.round(topArea.hours).toLocaleString('th-TH')} ชม.`,
        }
      : {
          label: 'จุดเช็กอินทั้งหมด',
          value: `${stats.uniquePlaces.toLocaleString('th-TH')} แห่ง`,
          sub: `ออกบ้าน ${stats.daysOut} วัน`,
        };

  const tile4 = stats.isFrequentInternational
    ? {
        icon: 'globe' as const,
        label: 'ออกนอกประเทศ',
        value: `${stats.countriesAbroad.length} ประเทศ`,
        sub: hideLocation
          ? `อยู่ต่างแดนรวม ${stats.abroadDays} วัน`
          : stats.furthestPlace && !stats.furthestPlace.isThailand
            ? `ไกลสุด ${stats.furthestPlace.shortLabel} (${stats.furthestFromHomeKm.toLocaleString('th-TH')} กม.)`
            : `อยู่ต่างแดนรวม ${stats.abroadDays} วัน`,
      }
    : stats.longestHomeStreakHours >= 20
      ? {
          icon: 'home' as const,
          label: 'ติดบ้านยาวสุด',
          value: `${stats.longestHomeStreakHours} ชม.`,
          sub: 'ไม่ออกไปไหนเลย',
        }
      : {
          icon: 'globe' as const,
          label: 'ไกลบ้านสุด',
          value: `${stats.furthestFromHomeKm.toLocaleString('th-TH')} กม.`,
          sub:
            !hideLocation && stats.furthestPlace
              ? stats.furthestPlace.shortLabel
              : `${stats.outOfTownTripsCount} ทริปต่างจังหวัด`,
        };

  const paddedAnswers = Array.from({ length: 5 }, (_, i) => answers[i] ?? false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      className="flex min-h-dvh flex-col px-6 pt-6"
    >
      {/* Hidden 1080x1920 Export Canvas */}
      <canvas ref={canvasRef} className="sr-only" aria-hidden="true" />

      {/* Compact Top Bar */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src={`${import.meta.env.BASE_URL}stickers/painaima-logo.png`}
            alt=""
            aria-hidden="true"
            className="h-7 w-auto select-none"
          />
          <span className="text-[15px] font-bold text-[#1C1917]">ไปไหนมา ?</span>
          <span className="tabular-nums text-[14px] font-medium text-[#6B655F]">
            · {stats.year}
          </span>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[#6B655F] transition-colors hover:bg-[#F3EFE8] hover:text-[#1C1917]"
        >
          <Refresh className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>ลองไฟล์อื่น</span>
        </button>
      </header>

      {/* Hero Character Section (Full-Width Native Layout) */}
      <section className="mt-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.84, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 20 }}
          className="flex h-48 w-48 items-center justify-center rounded-[32px] bg-[#F3EFE8] p-4"
        >
          <motion.img
            src={character.stickerPath}
            alt={character.nameTh}
            className="sticker-shadow h-full w-full object-contain select-none"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.3 }}
          className="mt-5 text-[32px] font-extrabold leading-[1.2] text-[#1C1917]"
        >
          {character.nameTh}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.18, duration: 0.3 }}
          className="mt-1 text-[13px] font-bold tracking-[0.08em] text-[#B84A32] uppercase"
        >
          {character.nameEn}
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.3 }}
          className="mt-2.5 max-w-[320px] text-[15px] leading-[1.6] text-[#6B655F]"
        >
          {character.tagline}
        </motion.p>
      </section>

      {/* Dedicated Trivia Score Section */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28, duration: 0.32 }}
        className="paper-card mt-6 rounded-[20px] p-4"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[13px] font-semibold text-[#6B655F]">ผลทายใจตัวเอง 5 ข้อ</span>
          <span className="tabular-nums text-[18px] font-extrabold text-[#1C1917]">
            ทายถูก {score} / 5 ข้อ
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {paddedAnswers.map((ok, i) => (
            <motion.span
              key={i}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.34 + i * 0.06, type: 'spring', stiffness: 420, damping: 20 }}
              aria-label={`ข้อ ${i + 1} ${ok ? 'ถูก' : 'ผิด'}`}
              className={`flex h-7 w-7 items-center justify-center rounded-full ${
                ok ? 'bg-[#E4F1EA] text-[#2F6F54]' : 'bg-[#F3EFE8] text-[#B8B0A6]'
              }`}
            >
              {ok ? (
                <Check className="h-4 w-4" strokeWidth={2.4} />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
              )}
            </motion.span>
          ))}
        </div>

        <p className="mt-2.5 text-[14px] text-[#6B655F]">{getScoreBadgeText(score)}</p>
      </motion.section>

      {/* Native Full-Width 2x2 Stat Grid */}
      <section className="mt-4 grid grid-cols-2 gap-3">
        {/* Stat 1: Distance */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.36, duration: 0.3 }}
          className="paper-card rounded-[20px] p-4"
        >
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#6B655F]">
            <Map className="h-4 w-4 shrink-0 text-[#B84A32]" strokeWidth={1.8} />
            <span>ระยะทางทั้งปี</span>
          </div>
          <p className="tabular-nums mt-2.5 text-[21px] font-extrabold leading-[1.2] text-[#1C1917]">
            {animatedKm.toLocaleString('th-TH')} กม.
          </p>
          <p className="mt-1.5 text-[12.5px] leading-[1.4] text-[#6B655F]">
            {formatDistanceComparison(stats.totalDistanceKm)}
          </p>
        </motion.div>

        {/* Stat 2: Top Mode */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.42, duration: 0.3 }}
          className="paper-card rounded-[20px] p-4"
        >
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#6B655F]">
            <ModeIcon
              mode={stats.topModeByDistance.mode}
              className="h-4 w-4 shrink-0 text-[#B84A32]"
            />
            <span>เดินทางหลัก</span>
          </div>
          <p className="tabular-nums mt-2.5 text-[21px] font-extrabold leading-[1.2] text-[#1C1917]">
            {stats.topModeByDistance.labelTh} {stats.topModeByDistance.sharePct}%
          </p>
          <p className="mt-1.5 text-[12.5px] leading-[1.4] text-[#6B655F]">
            {secondMode
              ? `รองมา ${secondMode.labelTh} ${secondMode.sharePct}%`
              : `${stats.activeDays} วันที่บันทึกไว้`}
          </p>
        </motion.div>

        {/* Stat 3: Top Area (reacts live to Privacy Toggle!) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.48, duration: 0.3 }}
          className="paper-card rounded-[20px] p-4"
        >
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#6B655F]">
            <MapPin className="h-4 w-4 shrink-0 text-[#B84A32]" strokeWidth={1.8} />
            <span>{tile3.label}</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={tile3.label + tile3.value}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              <p className="mt-2.5 truncate text-[21px] font-extrabold leading-[1.25] text-[#1C1917]">
                {tile3.value}
              </p>
              <p className="mt-1.5 text-[12.5px] leading-[1.4] text-[#6B655F]">{tile3.sub}</p>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Stat 4: Standout / International */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.54, duration: 0.3 }}
          className="paper-card rounded-[20px] p-4"
        >
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#6B655F]">
            {tile4.icon === 'globe' ? (
              <Globe className="h-4 w-4 shrink-0 text-[#B84A32]" strokeWidth={1.8} />
            ) : (
              <HomeSimpleDoor className="h-4 w-4 shrink-0 text-[#B84A32]" strokeWidth={1.8} />
            )}
            <span>{tile4.label}</span>
          </div>
          <p className="tabular-nums mt-2.5 text-[21px] font-extrabold leading-[1.2] text-[#1C1917]">
            {tile4.value}
          </p>
          <p className="mt-1.5 text-[12.5px] leading-[1.4] text-[#6B655F]">{tile4.sub}</p>
        </motion.div>
      </section>

      {/* Best Match Row (left/right split + white pill badge) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.3 }}
        className="mt-4 flex items-center justify-between gap-3 rounded-[18px] bg-[#F3EFE8] px-4 py-3"
      >
        <div className="flex items-center gap-2 text-[14px] text-[#6B655F]">
          <Compass className="h-[18px] w-[18px] shrink-0 text-[#B84A32]" strokeWidth={1.7} />
          <span>สายเที่ยวที่เข้าขา</span>
        </div>
        <span className="shrink-0 rounded-full border border-[#1C1917]/10 bg-white px-3.5 py-1 text-[14px] font-bold text-[#1C1917]">
          {character.bestMatchNameTh}
        </span>
      </motion.div>

      {/* Privacy Toggle Card */}
      <motion.label
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.64, duration: 0.3 }}
        className="paper-card mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-[20px] px-4 py-3.5"
      >
        <div className="flex items-start gap-3">
          <EyeClosed className="mt-0.5 h-5 w-5 shrink-0 text-[#B84A32]" strokeWidth={1.7} />
          <div>
            <p className="text-[15px] font-bold text-[#1C1917]">ซ่อนชื่อสถานที่บนการ์ด</p>
            <p className="mt-0.5 text-[13px] leading-[1.45] text-[#6B655F]">
              เปลี่ยนเป็นจำนวนสถานที่ เอาไปลงสตอรี่เกร๋ ๆ
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hideLocation}
          aria-label="ซ่อนชื่อสถานที่บนการ์ด"
          onClick={() => setHideLocation((v) => !v)}
          className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors ${
            hideLocation ? 'bg-[#1C1917]' : 'bg-[#E3DDD3]'
          }`}
        >
          <motion.span
            layout
            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
            className={`block h-6 w-6 rounded-full bg-white shadow-xs ${
              hideLocation ? 'ml-auto' : 'mr-auto'
            }`}
          />
        </button>
      </motion.label>

      {/* Share & Save Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.68, duration: 0.3 }}
        className="mt-4 grid grid-cols-2 gap-3"
      >
        <motion.button
          type="button"
          disabled={isExporting}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1C1917] px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#2F2A27] disabled:opacity-70"
        >
          <Download className="h-4 w-4" strokeWidth={1.8} />
          <span>เซฟรูปแชร์ IG</span>
        </motion.button>

        <motion.button
          type="button"
          disabled={isExporting}
          whileTap={{ scale: 0.98 }}
          onClick={handleShare}
          className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#1C1917]/[0.14] bg-white px-4 text-[15px] font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8] disabled:opacity-70"
        >
          <ShareAndroid className="h-4 w-4" strokeWidth={1.8} />
          <span>แชร์สตอรี่</span>
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {toast && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            className="mt-3 text-center text-[13px] font-medium text-[#2F6F54]"
          >
            {toast}
          </motion.p>
        )}
      </AnimatePresence>

      <CreatorFooter />
    </motion.div>
  );
}
