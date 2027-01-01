import { motion } from 'framer-motion';
import { CheckCircle, Compass, Spark } from 'iconoir-react';

interface LoadingScreenProps {
  stage: 1 | 2 | 3;
  percent: number;
}

const CHECKLIST = [
  { id: 1, label: 'อ่านเส้นทางกับระยะทางทั้งปี' },
  { id: 2, label: 'คัดพื้นที่ที่ไปบ่อยกับตั้งคำถาม 5 ข้อ' },
  { id: 3, label: 'เตรียมการ์ดสรุปไว้แชร์' },
] as const;

export function LoadingScreen({ stage, percent }: LoadingScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="flex min-h-dvh flex-col items-center justify-center px-6 py-10"
    >
      <div className="flex h-44 w-44 items-center justify-center rounded-[28px] bg-[#F3EFE8] p-4">
        <motion.img
          src={`${import.meta.env.BASE_URL}stickers/hero-suitcase.png`}
          alt="กำลังอ่านไฟล์ Timeline"
          className="sticker-shadow h-full w-full object-contain select-none"
          animate={{ y: [0, -7, 0], rotate: [-1.5, 1.5, -1.5] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <h2 className="mt-7 text-center text-[24px] font-extrabold text-[#1C1917]">
        กำลังไล่ดูปีล่าสุดของคุณอยู่
      </h2>
      <p className="mt-1.5 text-center text-[15px] text-[#6B655F]">
        ข้อมูลเยอะหน่อย รอแป๊บเดียว
      </p>

      <div className="paper-card mt-7 w-full rounded-[22px] p-5">
        <div className="flex items-center justify-between text-[14px]">
          <span className="font-medium text-[#6B655F]">กำลังอ่านไฟล์</span>
          <span className="tabular-nums font-bold text-[#1C1917]">{percent}%</span>
        </div>

        {/* Slim Terracotta Progress Bar */}
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F3EFE8]">
          <motion.div
            className="h-full rounded-full bg-[#B84A32]"
            initial={{ width: '8%' }}
            animate={{ width: `${Math.max(8, percent)}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        </div>

        <ul className="mt-5 space-y-3">
          {CHECKLIST.map((item) => {
            const done = stage > item.id;
            const active = stage === item.id;
            return (
              <li
                key={item.id}
                className={`flex items-center gap-3 text-[15px] transition-colors ${
                  done || active ? 'text-[#1C1917]' : 'text-[#6B655F]/75'
                }`}
              >
                {done ? (
                  <motion.span
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-[#2F6F54]"
                  >
                    <CheckCircle className="h-5 w-5" strokeWidth={1.8} />
                  </motion.span>
                ) : active ? (
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
                    className="text-[#B84A32]"
                  >
                    <Compass className="h-5 w-5" strokeWidth={1.8} />
                  </motion.span>
                ) : (
                  <Spark className="h-5 w-5 text-[#6B655F]/60" strokeWidth={1.6} />
                )}
                <span className={active ? 'font-semibold' : ''}>{item.label}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </motion.div>
  );
}
