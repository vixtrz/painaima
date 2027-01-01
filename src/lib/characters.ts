import type { CharacterId, CharacterProfile, YearStats } from './types';

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  'sky-nomad': {
    id: 'sky-nomad',
    nameTh: 'นักล่าไมล์สะสม',
    nameEn: 'Sky Nomad',
    tagline: 'พาสปอร์ตแทบไม่เคยเย็น ปีนี้บินข้ามฟ้าจนสนามบินกลายเป็นบ้านหลังที่สองไปแล้ว',
    bestMatchId: 'map-explorer',
    bestMatchNameTh: 'นักเปิดแผนที่',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-sky-nomad.png`,
  },
  'cozy-homebody': {
    id: 'cozy-homebody',
    nameTh: 'เจ้าแห่งรังนอน',
    nameEn: 'Cozy Homebody',
    tagline: 'ข้างนอกมันร้อน บ้านเรานี่แหละสบายสุด ปีนี้เก็บแต้มอยู่บ้านได้แบบเต็มแม็กซ์',
    bestMatchId: 'night-owl',
    bestMatchNameTh: 'นกฮูกกลางคืน',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-cozy-homebody.png`,
  },
  'two-wheel-ninja': {
    id: 'two-wheel-ninja',
    nameTh: 'นินจาสองล้อ',
    nameEn: 'Two-Wheel Ninja',
    tagline: 'รถติดไม่ใช่ปัญหา ซอกแซกคล่องตัวทุกซอย ถึงไวกว่าเพื่อนทุกนัดแบบไม่ต้องลุ้น',
    bestMatchId: 'metro-speedrunner',
    bestMatchNameTh: 'นักรบรถไฟฟ้า',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-two-wheel-ninja.png`,
  },
  'metro-speedrunner': {
    id: 'metro-speedrunner',
    nameTh: 'นักรบรถไฟฟ้า',
    nameEn: 'Metro Speedrunner',
    tagline: 'แตะบัตรคล่องกว่าหายใจ รู้ทุกประตูทางออกที่ใกล้บันไดเลื่อนและช่วยลดคาร์บอนไปเยอะเลย',
    bestMatchId: 'two-wheel-ninja',
    bestMatchNameTh: 'นินจาสองล้อ',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-metro-speedrunner.png`,
  },
  'night-owl': {
    id: 'night-owl',
    nameTh: 'นกฮูกกลางคืน',
    nameEn: 'Night Owl Wanderer',
    tagline: 'คนอื่นเตรียมเข้านอน แต่ของคุณเพิ่งเริ่มขยับ เส้นทางยามดึกนี่แหละช่วงเวลาประจำ',
    bestMatchId: 'cozy-homebody',
    bestMatchNameTh: 'เจ้าแห่งรังนอน',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-night-owl.png`,
  },
  'weekend-escaper': {
    id: 'weekend-escaper',
    nameTh: 'นักหนีกรุงวันหยุด',
    nameEn: 'Weekend Escaper',
    tagline: 'วันธรรมดาอยู่ในกรอบ พอถึงเสาร์อาทิตย์ก็วาร์ปออกต่างจังหวัดทันที ไม่มีคำว่าอยู่เฉย',
    bestMatchId: 'road-captain',
    bestMatchNameTh: 'นักซิ่งทางไกล',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-weekend-escaper.png`,
  },
  'map-explorer': {
    id: 'map-explorer',
    nameTh: 'นักเปิดแผนที่',
    nameEn: 'Map Explorer',
    tagline: 'ไม่ชอบวนอยู่แต่ที่เดิม ปีนี้ปักหมุดจุดใหม่กระจายไปทั่ว เหมือนกำลังเปิดแมปให้ครบทุกโซน',
    bestMatchId: 'sky-nomad',
    bestMatchNameTh: 'นักล่าไมล์สะสม',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-map-explorer.png`,
  },
  'road-captain': {
    id: 'road-captain',
    nameTh: 'นักซิ่งทางไกล',
    nameEn: 'Road Captain',
    tagline: 'ปีนี้ใช้ชีวิตหลังพวงมาลัยเป็นหลัก ขับสะสมระยะทางยาวเหยียดเหมือนรถเป็นบ้านหลังที่สอง',
    bestMatchId: 'weekend-escaper',
    bestMatchNameTh: 'นักหนีกรุงวันหยุด',
    stickerPath: `${import.meta.env.BASE_URL}stickers/char-road-captain.png`,
  },
};

export function classifyCharacter(stats: YearStats): CharacterProfile {
  const modeShare = (modes: string[]) =>
    stats.modes
      .filter((m) => modes.includes(m.mode))
      .reduce((acc, m) => acc + m.sharePct, 0);

  const modeTrips = (modes: string[]) =>
    stats.modes
      .filter((m) => modes.includes(m.mode))
      .reduce((acc, m) => acc + m.trips, 0);

  const totalTrips = Math.max(
    1,
    stats.modes.reduce((acc, m) => acc + m.trips, 0),
  );

  const carShare = modeShare(['IN_PASSENGER_VEHICLE']);
  const railShare = modeShare(['IN_SUBWAY', 'IN_TRAIN']);
  const twoWheelShare = modeShare(['MOTORCYCLING', 'CYCLING']);
  const twoWheelTripShare = (modeTrips(['MOTORCYCLING', 'CYCLING']) / totalTrips) * 100;

  // Score each archetype cleanly so distinct lifestyles win decisively
  const scores: Record<CharacterId, number> = {
    'sky-nomad': 0,
    'cozy-homebody': 0,
    'two-wheel-ninja': 0,
    'metro-speedrunner': 0,
    'night-owl': 0,
    'weekend-escaper': 0,
    'map-explorer': 0,
    'road-captain': 0,
  };

  // 1. Sky Nomad (frequent international / flights)
  if (stats.countriesAbroad.length >= 1) {
    scores['sky-nomad'] += 55 + stats.countriesAbroad.length * 18;
  }
  if (stats.flightCount >= 2) scores['sky-nomad'] += 35 + Math.min(30, stats.flightCount * 5);
  if (stats.furthestFromHomeKm > 900) scores['sky-nomad'] += 25;
  if (stats.abroadDays >= 7) scores['sky-nomad'] += 20;

  // 2. Cozy Homebody
  if (stats.homeSharePct >= 75) scores['cozy-homebody'] += 55 + (stats.homeSharePct - 75) * 2;
  if (stats.pureHomeDays >= 90) scores['cozy-homebody'] += 30;
  if (stats.longestHomeStreakHours >= 72) scores['cozy-homebody'] += 20;
  if (stats.totalDistanceKm < 2500) scores['cozy-homebody'] += 25;

  // 3. Two-Wheel Ninja
  if (twoWheelShare >= 22) scores['two-wheel-ninja'] += 50 + twoWheelShare;
  if (twoWheelTripShare >= 30) scores['two-wheel-ninja'] += 40;

  // 4. Metro Speedrunner
  if (railShare >= 25) scores['metro-speedrunner'] += 45 + railShare * 1.1;
  if (railShare >= 40) scores['metro-speedrunner'] += 25;

  // 5. Night Owl
  if (stats.nightTripSharePct >= 12) {
    scores['night-owl'] += 55 + (stats.nightTripSharePct - 12) * 3;
  }
  if (stats.peakMovingHour >= 21 || stats.peakMovingHour < 4) {
    scores['night-owl'] += 30;
  }

  // 6. Weekend Escaper
  if (stats.weekendDistanceSharePct >= 38 && stats.outOfTownTripsCount >= 3) {
    scores['weekend-escaper'] += 60 + (stats.weekendDistanceSharePct - 35) * 1.5;
  } else if (stats.weekendDistanceSharePct >= 45) {
    scores['weekend-escaper'] += 45;
  }

  // 7. Map Explorer
  if (stats.uniqueProvinces >= 6) scores['map-explorer'] += 35 + stats.uniqueProvinces * 3;
  if (stats.uniquePlaces >= 160 && stats.top3ConcentrationPct < 55) {
    scores['map-explorer'] += 45;
  }

  // 8. Road Captain
  if (carShare >= 50) scores['road-captain'] += 45 + (carShare - 45) * 0.8;
  if (stats.totalDistanceKm >= 6000 && carShare >= 45) scores['road-captain'] += 25;

  // Pick highest scoring archetype (deterministic tie-break)
  const ordered = (Object.keys(scores) as CharacterId[]).sort((a, b) => scores[b] - scores[a]);
  const winnerId = scores[ordered[0]] > 0 ? ordered[0] : 'road-captain';
  const base = { ...CHARACTERS[winnerId] };

  // Personalize tagline subtly when we have standout real numbers
  if (winnerId === 'sky-nomad' && stats.countriesAbroad.length >= 2) {
    base.tagline = `ปีนี้เก็บไป ${stats.countriesAbroad.length} ประเทศ อยู่ต่างแดนรวม ${stats.abroadDays} วัน พาสปอร์ตแทบไม่เคยว่างเลย`;
  } else if (winnerId === 'road-captain' && stats.totalDistanceKm >= 5000) {
    base.tagline = `ปีนี้ใช้ชีวิตหลังพวงมาลัยเป็นหลัก ขับรวม ${stats.totalDistanceKm.toLocaleString('th-TH')} กม. เหมือนรถเป็นบ้านหลังที่สอง`;
  } else if (winnerId === 'metro-speedrunner' && stats.co2SavedByTransitKg >= 100) {
    base.tagline = `แตะบัตรรถไฟฟ้าคล่องกว่าหายใจ ปีนี้ช่วยลดคาร์บอนไปราว ${stats.co2SavedByTransitKg.toLocaleString('th-TH')} กก. เลย`;
  }

  return base;
}
