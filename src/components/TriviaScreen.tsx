import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Car,
  CheckCircle,
  Clock,
  Globe,
  HomeSimpleDoor,
  Map,
  MapPin,
  XmarkCircle,
} from 'iconoir-react';
import type { TriviaQuestion } from '../lib/types';

interface TriviaScreenProps {
  questions: TriviaQuestion[];
  onComplete: (answers: boolean[]) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const BURST_PARTICLES = [
  { x: -58, y: -38, color: '#B84A32' },
  { x: -24, y: -56, color: '#2F6F54' },
  { x: 18, y: -54, color: '#C68B3E' },
  { x: 56, y: -36, color: '#B84A32' },
  { x: -46, y: 18, color: '#2F6F54' },
  { x: 48, y: 16, color: '#C68B3E' },
];

function CategoryIcon({ icon }: { icon: TriviaQuestion['icon'] }) {
  const cls = 'h-4 w-4 text-[#B84A32]';
  switch (icon) {
    case 'route':
      return <Map className={cls} strokeWidth={1.8} />;
    case 'car':
      return <Car className={cls} strokeWidth={1.8} />;
    case 'pin':
      return <MapPin className={cls} strokeWidth={1.8} />;
    case 'calendar':
      return <Calendar className={cls} strokeWidth={1.8} />;
    case 'globe':
      return <Globe className={cls} strokeWidth={1.8} />;
    case 'home':
      return <HomeSimpleDoor className={cls} strokeWidth={1.8} />;
    case 'clock':
      return <Clock className={cls} strokeWidth={1.8} />;
  }
}

export function TriviaScreen({ questions, onComplete }: TriviaScreenProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [burstKey, setBurstKey] = useState(0);

  const q = questions[index];
  const isRevealed = selected !== null;
  const isCorrect = selected === q.correctIndex;
  const isLast = index === questions.length - 1;
  const score = answers.filter(Boolean).length;

  const handlePick = (optIdx: number) => {
    if (isRevealed) return;
    setSelected(optIdx);
    const right = optIdx === q.correctIndex;
    setAnswers((prev) => [...prev, right]);
    if (right) {
      setBurstKey((k) => k + 1);
    }
  };

  const handleNext = () => {
    if (!isRevealed) return;
    if (isLast) {
      onComplete(answers);
    } else {
      setSelected(null);
      setIndex((i) => i + 1);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex min-h-dvh flex-col px-6 pt-8 pb-8"
    >
      {/* Top Progress Header */}
      <header>
        <div className="flex items-center justify-between text-[14px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#6B655F]">
            <CategoryIcon icon={q.icon} />
            <span className="tabular-nums">
              ข้อ {index + 1} จาก {questions.length}
            </span>
          </span>
          <span className="tabular-nums font-semibold text-[#1C1917]">ตอบถูก {score}</span>
        </div>

        {/* 5-segment horizontal progress bar */}
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {questions.map((item, i) => {
            const filled = i <= index;
            return (
              <div key={item.id} className="h-1.5 overflow-hidden rounded-full bg-[#E7E2D8]">
                <motion.div
                  className="h-full rounded-full bg-[#B84A32]"
                  initial={false}
                  animate={{ width: filled ? '100%' : '0%' }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                />
              </div>
            );
          })}
        </div>
      </header>

      {/* Question + Options Area */}
      <AnimatePresence mode="wait">
        <motion.main
          key={q.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="mt-8 flex-1"
        >
          <h1 className="text-[24px] font-extrabold leading-[1.4] text-[#1C1917]">{q.prompt}</h1>

          <div className="relative mt-6 space-y-3">
            {/* Subtle earth-tone micro-confetti burst on correct guess */}
            <AnimatePresence>
              {isRevealed && isCorrect && (
                <div
                  key={burstKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-6 left-1/2 z-20"
                >
                  {BURST_PARTICLES.map((p, pi) => (
                    <motion.span
                      key={pi}
                      initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                      animate={{ x: p.x, y: p.y, scale: 1, opacity: 0 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                      style={{ backgroundColor: p.color }}
                      className="absolute h-2 w-2 rounded-full"
                    />
                  ))}
                </div>
              )}
            </AnimatePresence>

            {q.options.map((opt, i) => {
              const picked = selected === i;
              const rightOpt = i === q.correctIndex;

              let stateStyle =
                'bg-white border-[#1C1917]/[0.09] text-[#1C1917] hover:border-[#1C1917]/25';
              if (isRevealed) {
                if (rightOpt) {
                  stateStyle = 'bg-[#EDF5F0] border-[#2F6F54] text-[#1C1917] border-[1.5px]';
                } else if (picked && !rightOpt) {
                  stateStyle = 'bg-[#FDF0EC] border-[#B84A32] text-[#1C1917] border-[1.5px]';
                } else {
                  stateStyle = 'bg-white/60 border-[#1C1917]/[0.06] text-[#6B655F]';
                }
              }

              return (
                <motion.button
                  key={`${q.id}-${opt}`}
                  type="button"
                  disabled={isRevealed}
                  onClick={() => handlePick(i)}
                  whileTap={isRevealed ? undefined : { scale: 0.985 }}
                  animate={
                    isRevealed && picked && !rightOpt
                      ? { x: [0, -6, 6, -4, 4, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.32 }}
                  className={`flex min-h-[58px] w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border px-4 py-3.5 text-left shadow-[0_2px_10px_rgba(28,25,23,0.03)] transition-colors disabled:cursor-default ${stateStyle}`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-5 shrink-0 text-[15px] font-bold ${
                        isRevealed && rightOpt
                          ? 'text-[#2F6F54]'
                          : isRevealed && picked && !rightOpt
                            ? 'text-[#B84A32]'
                            : 'text-[#6B655F]'
                      }`}
                    >
                      {OPTION_LETTERS[i]}
                    </span>
                    <span className="text-[16px] font-medium leading-[1.45]">{opt}</span>
                  </div>

                  {isRevealed && rightOpt && (
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="shrink-0 text-[#2F6F54]"
                    >
                      <CheckCircle className="h-5 w-5" strokeWidth={1.9} />
                    </motion.span>
                  )}
                  {isRevealed && picked && !rightOpt && (
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="shrink-0 text-[#B84A32]"
                    >
                      <XmarkCircle className="h-5 w-5" strokeWidth={1.9} />
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Inline Reveal Block */}
          <AnimatePresence>
            {isRevealed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="mt-5 rounded-[16px] bg-[#F3EFE8] px-4 py-3.5 text-[15px] leading-[1.55] text-[#1C1917]"
              >
                {isCorrect ? q.revealCorrect : q.revealWrong}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.main>
      </AnimatePresence>

      {/* Bottom Next CTA */}
      <div className="mt-6 pt-2">
        <motion.button
          type="button"
          disabled={!isRevealed}
          whileTap={isRevealed ? { scale: 0.98 } : undefined}
          onClick={handleNext}
          className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold transition-all ${
            isRevealed
              ? 'cursor-pointer bg-[#1C1917] text-white hover:bg-[#2F2A27]'
              : 'cursor-not-allowed bg-[#E7E2D8] text-[#6B655F]/70'
          }`}
        >
          <span>{isLast ? 'ดูสรุปทั้งปี' : 'ไปข้อต่อไป'}</span>
          <ArrowRight className="h-5 w-5" strokeWidth={1.8} />
        </motion.button>
      </div>
    </motion.div>
  );
}
