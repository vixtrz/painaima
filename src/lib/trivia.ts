import type { TriviaQuestion, YearStats } from './types';

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = Math.abs(Math.floor(seed)) || 1337;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function roundNice(val: number): number {
  if (val <= 20) return Math.max(1, Math.round(val));
  if (val <= 100) return Math.round(val / 5) * 5;
  if (val <= 1000) return Math.round(val / 50) * 50;
  if (val <= 10000) return Math.round(val / 250) * 250;
  return Math.round(val / 500) * 500;
}

export function formatDistanceComparison(km: number): string {
  if (km >= 35000) {
    const laps = (km / 40075).toFixed(1);
    return `เทียบเท่าวนรอบโลก ${laps} รอบ`;
  }
  if (km >= 14000) {
    const trips = Math.round(km / 4600);
    return `กทม.–โตเกียว ~${trips} เที่ยว`;
  }
  if (km >= 1400) {
    const trips = Math.round(km / 700);
    return `กทม.–เชียงใหม่ ~${trips} เที่ยว`;
  }
  if (km >= 200) {
    const trips = Math.max(1, Math.round(km / 145));
    return `กทม.–พัทยา ~${trips} เที่ยว`;
  }
  return `เดินวนสนามหลวง ~${Math.max(1, Math.round(km / 1.2))} รอบ`;
}

function buildNumericChoices(
  actual: number,
  multipliers: number[],
  unit: string,
  seed: number,
): { options: string[]; correctIndex: number } {
  const actualNice = actual < 50 ? Math.max(1, Math.round(actual)) : roundNice(actual);
  const set = new Set<number>([actualNice]);

  for (const m of multipliers) {
    const candidate = actual < 50 ? Math.max(1, Math.round(actual * m)) : roundNice(actual * m);
    if (candidate > 0 && candidate !== actualNice) {
      set.add(candidate);
    }
    if (set.size >= 4) break;
  }

  // Fallback increments if tiny numbers collided
  let step = actual < 50 ? 3 : Math.max(50, roundNice(actual * 0.25));
  let tries = 1;
  while (set.size < 4) {
    const c = actualNice + step * tries;
    if (c > 0) set.add(c);
    tries += 1;
  }

  const nums = Array.from(set).slice(0, 4).sort((a, b) => a - b);
  const shuffled = deterministicShuffle(nums, seed);
  const options = shuffled.map((n) => `${n.toLocaleString('th-TH')} ${unit}`);
  return {
    options,
    correctIndex: shuffled.indexOf(actualNice),
  };
}

export function getScoreBadgeText(score: number): string {
  if (score >= 5) return 'จำได้ทุกก้าว ไม่มีหลุดสักข้อ';
  if (score === 4) return 'แม่นอยู่ จำเส้นทางตัวเองได้เกือบหมด';
  if (score === 3) return 'พอจำได้อยู่ว่าปีนี้ไปไหนมาบ้าง';
  if (score >= 1) return 'ความจำเริ่มเลือนๆ นิดหน่อย';
  return 'อยู่กับตัวเองทั้งปีแต่เดาไม่ถูกเลย';
}

export function generateTrivia(stats: YearStats): TriviaQuestion[] {
  const year = stats.year;
  const seedBase = stats.totalDistanceKm + stats.totalVisits * 17 + year;
  const questions: TriviaQuestion[] = [];

  // Q1: Total Distance
  {
    const actualKm = Math.max(10, stats.totalDistanceKm);
    const { options, correctIndex } = buildNumericChoices(
      actualKm,
      [0.58, 1.42, 1.85, 0.35, 2.3],
      'กม.',
      seedBase + 1,
    );
    const exactStr = `${actualKm.toLocaleString('th-TH')} กม.`;
    const comp = formatDistanceComparison(actualKm);
    questions.push({
      id: 'distance',
      category: 'ระยะทางทั้งปี',
      icon: 'route',
      prompt: `ปี ${year} คุณออกเดินทางรวมทั้งหมดประมาณกี่กิโลเมตร`,
      options,
      correctIndex,
      revealCorrect: `แม่นอยู่ ปีนี้เก็บระยะไป ${exactStr} (${comp})`,
      revealWrong: `จริงๆ ปีนี้คุณเดินทางไป ${exactStr} เลยนะ (${comp})`,
    });
  }

  // Q2: Top Transport Mode
  {
    const top = stats.topModeByDistance;
    const pool = stats.modes.map((m) => m.labelTh);
    const fallbackModes = ['รถยนต์', 'รถไฟฟ้า', 'มอเตอร์ไซค์', 'เดิน', 'เครื่องบิน', 'รถเมล์'];
    const distinct = new Set<string>([top.labelTh]);
    for (const m of pool) {
      if (distinct.size < 4) distinct.add(m);
    }
    for (const m of fallbackModes) {
      if (distinct.size < 4) distinct.add(m);
    }
    const opts = deterministicShuffle(Array.from(distinct).slice(0, 4), seedBase + 2);
    const second = stats.modes[1];
    const extra = second ? ` รองลงมาคือ${second.labelTh} ${second.sharePct}%` : '';
    questions.push({
      id: 'mode',
      category: 'พาหนะคู่ใจ',
      icon: 'car',
      prompt: `พาหนะไหนพาคุณไปได้ไกลสุดในปี ${year}`,
      options: opts,
      correctIndex: opts.indexOf(top.labelTh),
      revealCorrect: `ใช่เลย ${top.labelTh}กินระยะไปถึง ${top.sharePct}% (${Math.round(top.distanceKm).toLocaleString('th-TH')} กม.)${extra}`,
      revealWrong: `จริงๆ คือ${top.labelTh}ที่พาไปไกลสุด ${top.sharePct}% (${Math.round(top.distanceKm).toLocaleString('th-TH')} กม.)${extra}`,
    });
  }

  // Q3: Most-Visited Non-Home Area (works for Bangkok Khet, provincial Amphoe, AND abroad!)
  {
    const topArea = stats.topAreas[0];
    if (topArea) {
      const choicesSet = new Set<string>([topArea.label]);
      for (const a of stats.topAreas.slice(1)) {
        if (choicesSet.size < 4) choicesSet.add(a.label);
      }
      const fillerAreas = [
        'เขตปทุมวัน',
        'เขตวัฒนา',
        'อ.เมืองเชียงใหม่ จ.เชียงใหม่',
        'อ.บางละมุง จ.ชลบุรี',
        'โตเกียว, ญี่ปุ่น',
      ];
      for (const f of fillerAreas) {
        if (choicesSet.size < 4) choicesSet.add(f);
      }
      const opts = deterministicShuffle(Array.from(choicesSet).slice(0, 4), seedBase + 3);
      const hrs = Math.round(topArea.hours);
      questions.push({
        id: 'top-area',
        category: 'พื้นที่ที่ไปบ่อยสุด',
        icon: 'pin',
        prompt: `นอกจากแถวบ้าน ปี ${year} คุณไปอยู่แถวไหนนานสุด`,
        options: opts,
        correctIndex: opts.indexOf(topArea.label),
        revealCorrect: `แม่นอยู่ ไป${topArea.label}มา ${topArea.days} วัน รวม ${hrs.toLocaleString('th-TH')} ชั่วโมง`,
        revealWrong: `เฉียดไปนิด จริงๆ อยู่${topArea.label}นานสุด ${topArea.days} วัน รวม ${hrs.toLocaleString('th-TH')} ชั่วโมง`,
      });
    } else {
      // Fallback if timeline has very few visit records
      const { options, correctIndex } = buildNumericChoices(
        Math.max(5, stats.uniquePlaces),
        [0.5, 1.5, 2.1],
        'แห่ง',
        seedBase + 3,
      );
      questions.push({
        id: 'unique-places',
        category: 'จุดเช็กอิน',
        icon: 'pin',
        prompt: `ตลอดปี ${year} คุณแวะเช็กอินไปกี่สถานที่แล้ว`,
        options,
        correctIndex,
        revealCorrect: `ตรงเป๊ะ ปีนี้แวะไปทั้งหมด ${stats.uniquePlaces} สถานที่`,
        revealWrong: `ปีนี้คุณแวะไปทั้งหมด ${stats.uniquePlaces} สถานที่เลย`,
      });
    }
  }

  // Q4: Peak Month (OR International Abroad Days if frequent international traveler!)
  if (stats.isFrequentInternational && stats.abroadDays >= 4) {
    const { options, correctIndex } = buildNumericChoices(
      stats.abroadDays,
      [0.55, 1.5, 2.1, 0.3],
      'วัน',
      seedBase + 4,
    );
    const countriesText = stats.countriesAbroad.slice(0, 3).join(', ');
    questions.push({
      id: 'abroad-days',
      category: 'สายเที่ยวต่างประเทศ',
      icon: 'globe',
      prompt: `ปี ${year} คุณใช้ชีวิตอยู่ต่างประเทศรวมกันกี่วัน`,
      options,
      correctIndex,
      revealCorrect: `จำแม่นมาก อยู่ต่างประเทศรวม ${stats.abroadDays} วัน (${countriesText})`,
      revealWrong: `ปีนี้คุณอยู่ต่างประเทศตั้ง ${stats.abroadDays} วันแน่ะ (${countriesText})`,
    });
  } else {
    const peakIdx = stats.peakMonthIndex;
    const quietIdx = stats.quietMonthIndex;
    const peakName = THAI_MONTHS_FULL[peakIdx];
    const monthPool = new Set<string>([peakName]);
    if (quietIdx !== peakIdx) monthPool.add(THAI_MONTHS_FULL[quietIdx]);
    // Add 2 other active months
    const byDist = stats.monthlyDistanceKm
      .map((km, idx) => ({ km, idx }))
      .sort((a, b) => b.km - a.km);
    for (const item of byDist) {
      if (monthPool.size < 4) monthPool.add(THAI_MONTHS_FULL[item.idx]);
    }
    for (let m = 0; m < 12 && monthPool.size < 4; m++) {
      monthPool.add(THAI_MONTHS_FULL[m]);
    }
    const opts = deterministicShuffle(Array.from(monthPool).slice(0, 4), seedBase + 4);
    const peakKm = stats.monthlyDistanceKm[peakIdx].toLocaleString('th-TH');
    const quietKm = stats.monthlyDistanceKm[quietIdx].toLocaleString('th-TH');
    const compare =
      quietIdx !== peakIdx && stats.monthlyDistanceKm[quietIdx] > 0
        ? ` ส่วนเดือนที่นิ่งสุดคือ ${THAI_MONTHS_SHORT[quietIdx]} (${quietKm} กม.)`
        : '';
    questions.push({
      id: 'peak-month',
      category: 'เดือนที่วิ่งหนักสุด',
      icon: 'calendar',
      prompt: `เดือนไหนของปี ${year} ที่คุณเดินทางไกลที่สุด`,
      options: opts,
      correctIndex: opts.indexOf(peakName),
      revealCorrect: `ถูกเลย เดือน${peakName}วิ่งไปตั้ง ${peakKm} กม.${compare}`,
      revealWrong: `เดือนที่เดินทางหนักสุดคือ${peakName} (${peakKm} กม.)${compare}`,
    });
  }

  // Q5: Wildcard / Plot Twist (International Furthest Point -> Home Streak -> Peak Hour)
  if (stats.isFrequentInternational && stats.furthestPlace && !stats.furthestPlace.isThailand) {
    const farLabel = stats.furthestPlace.label;
    const farKm = stats.furthestFromHomeKm.toLocaleString('th-TH');
    const choices = new Set<string>([farLabel]);
    for (const a of stats.topAreas) {
      if (!a.isThailand && choices.size < 4) choices.add(a.label);
    }
    const intlDistractors = [
      'โตเกียว, ญี่ปุ่น',
      'โซล, เกาหลีใต้',
      'สิงคโปร์',
      'ลอนดอน, สหราชอาณาจักร',
      'ไทเป, ไต้หวัน',
      'ซิดนีย์, ออสเตรเลีย',
    ];
    for (const d of intlDistractors) {
      if (choices.size < 4) choices.add(d);
    }
    const opts = deterministicShuffle(Array.from(choices).slice(0, 4), seedBase + 5);
    questions.push({
      id: 'furthest-abroad',
      category: 'จุดไกลบ้านสุด',
      icon: 'globe',
      prompt: `จุดที่ไกลบ้านที่สุดในปี ${year} ของคุณอยู่ที่ไหน`,
      options: opts,
      correctIndex: opts.indexOf(farLabel),
      revealCorrect: `เป๊ะเลย ไกลสุดคือ ${farLabel} ห่างจากบ้านตั้ง ${farKm} กม.`,
      revealWrong: `จุดที่ไกลบ้านสุดคือ ${farLabel} ห่างออกไป ${farKm} กม. เลย`,
    });
  } else if (stats.longestHomeStreakHours >= 24) {
    const hrs = stats.longestHomeStreakHours;
    const { options, correctIndex } = buildNumericChoices(
      hrs,
      [0.55, 1.45, 2.0, 0.35],
      'ชั่วโมง',
      seedBase + 5,
    );
    const daysApprox = (hrs / 24).toFixed(1);
    questions.push({
      id: 'home-streak',
      category: 'สถิติสายติดบ้าน',
      icon: 'home',
      prompt: `สถิติไม่ออกจากบ้านติดต่อกันนานสุดในปี ${year} ของคุณคือกี่ชั่วโมง`,
      options,
      correctIndex,
      revealCorrect: `จำตัวเองได้แม่น เคยอยู่บ้านยาวติดกัน ${hrs} ชั่วโมง (~${daysApprox} วันเต็ม)`,
      revealWrong: `คุณเคยอยู่บ้านยาวติดกันถึง ${hrs} ชั่วโมง (~${daysApprox} วันเต็ม) เลยนะ`,
    });
  } else {
    const h = stats.peakMovingHour;
    const slotOf = (hour: number) => {
      if (hour >= 6 && hour < 11) return 'ช่วงเช้า (06:00–11:00)';
      if (hour >= 11 && hour < 16) return 'ช่วงกลางวัน (11:00–16:00)';
      if (hour >= 16 && hour < 21) return 'ช่วงเย็น (16:00–21:00)';
      return 'ช่วงดึก (21:00–06:00)';
    };
    const correctSlot = slotOf(h);
    const opts = [
      'ช่วงเช้า (06:00–11:00)',
      'ช่วงกลางวัน (11:00–16:00)',
      'ช่วงเย็น (16:00–21:00)',
      'ช่วงดึก (21:00–06:00)',
    ];
    const hh = `${String(h).padStart(2, '0')}:00`;
    questions.push({
      id: 'peak-hour',
      category: 'เวลาออกรบประจำ',
      icon: 'clock',
      prompt: `ช่วงเวลาไหนของวันที่คุณอยู่บนถนนบ่อยที่สุด`,
      options: opts,
      correctIndex: opts.indexOf(correctSlot),
      revealCorrect: `ตรงเป๊ะ พีคสุดคือตอน ${hh} น. อยู่บนถนนประจำ`,
      revealWrong: `จริงๆ ช่วงที่ออกเดินทางบ่อยสุดคือ ${correctSlot} (พีคตอน ${hh} น.)`,
    });
  }

  return questions;
}
