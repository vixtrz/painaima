export type TravelMode =
  | 'IN_PASSENGER_VEHICLE'
  | 'IN_SUBWAY'
  | 'MOTORCYCLING'
  | 'WALKING'
  | 'IN_BUS'
  | 'IN_TRAIN'
  | 'CYCLING'
  | 'FLYING'
  | 'OTHER';

export interface NormalizedVisit {
  startTime: number; // epoch ms
  endTime: number;
  durationHours: number;
  lat: number;
  lng: number;
  placeId: string;
  semanticType: string;
  hierarchyLevel: number;
  tzOffsetMinutes: number;
}

export interface NormalizedActivity {
  startTime: number;
  endTime: number;
  durationHours: number;
  distanceKm: number;
  mode: TravelMode;
  probability: number;
  startLat: number | null;
  startLng: number | null;
  endLat: number | null;
  endLng: number | null;
  tzOffsetMinutes: number;
}

export interface ParsedTimeline {
  sourceFormat: 'android' | 'ios';
  targetYear: number;
  availableYears: number[];
  visits: NormalizedVisit[];
  activities: NormalizedActivity[];
}

export interface GeoPlace {
  label: string; // e.g. "เขตพระโขนง", "อ.เมืองนครสวรรค์ จ.นครสวรรค์", "โตเกียว, ญี่ปุ่น"
  shortLabel: string; // e.g. "เขตพระโขนง", "นครสวรรค์", "โตเกียว"
  districtLabel: string; // e.g. "เขตพระโขนง", "อ.หางดง", "โตเกียว"
  region: string; // province in Thailand or country abroad
  country: string; // "ไทย" or foreign country name
  isThailand: boolean;
  isBangkok: boolean;
}

export interface AreaStat {
  key: string;
  label: string;
  shortLabel: string;
  districtLabel: string;
  region: string;
  country: string;
  isThailand: boolean;
  isBangkok: boolean;
  hours: number;
  days: number;
  visits: number;
}

export interface ModeStat {
  mode: TravelMode;
  labelTh: string;
  distanceKm: number;
  trips: number;
  sharePct: number;
}

export interface YearStats {
  year: number;
  sourceFormat: 'android' | 'ios';
  activeDays: number;
  daysOut: number;
  pureHomeDays: number;
  totalVisits: number;
  uniquePlaces: number;
  uniqueAreas: number;
  uniqueProvinces: number;
  provincesList: string[];
  totalDistanceKm: number;
  modes: ModeStat[];
  topModeByDistance: ModeStat;
  topModeByTrips: ModeStat;
  topAreas: AreaStat[]; // non-home, transit-filtered
  homeArea: GeoPlace | null;
  homeHours: number;
  homeSharePct: number;
  longestHomeStreakHours: number;
  monthlyDistanceKm: number[]; // 0..11
  peakMonthIndex: number; // 0..11
  quietMonthIndex: number; // 0..11
  weekendDistanceSharePct: number;
  nightTripSharePct: number;
  peakMovingHour: number; // 0..23
  top3ConcentrationPct: number;
  outOfTownTripsCount: number; // >50km clusters
  furthestFromHomeKm: number;
  furthestPlace: GeoPlace | null;
  // International travel signals
  countriesAbroad: string[]; // foreign countries visited
  abroadDays: number;
  flightCount: number;
  flightDistanceKm: number;
  topAbroadCountry: { country: string; days: number; hours: number; topCity: string } | null;
  isFrequentInternational: boolean;
  co2SavedByTransitKg: number;
}

export type CharacterId =
  | 'sky-nomad'
  | 'cozy-homebody'
  | 'two-wheel-ninja'
  | 'metro-speedrunner'
  | 'night-owl'
  | 'weekend-escaper'
  | 'map-explorer'
  | 'road-captain';

export interface CharacterProfile {
  id: CharacterId;
  nameTh: string;
  nameEn: string;
  tagline: string;
  bestMatchId: CharacterId;
  bestMatchNameTh: string;
  stickerPath: string;
}

export interface TriviaQuestion {
  id: string;
  category: string;
  icon: 'route' | 'car' | 'pin' | 'calendar' | 'globe' | 'home' | 'clock';
  prompt: string;
  options: string[];
  correctIndex: number;
  revealCorrect: string;
  revealWrong: string;
}

export interface AnalysisResult {
  stats: YearStats;
  character: CharacterProfile;
  questions: TriviaQuestion[];
}
