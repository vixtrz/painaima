import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { analyzeTimeline } from '../analyzer';
import { classifyCharacter } from '../characters';
import { resolveGeoPlace } from '../geo';
import { parseTimelineJson } from '../parser';
import { formatDistanceComparison, generateTrivia } from '../trivia';
import type { YearStats } from '../types';

describe('Offline Geo Resolver (Thailand + World)', () => {
  it('resolves Bangkok districts as เขต and provincial districts as อ.', () => {
    const phraKhanong = resolveGeoPlace(13.68518, 100.61133);
    expect(phraKhanong.isThailand).toBe(true);
    expect(phraKhanong.isBangkok).toBe(true);
    expect(phraKhanong.label).toBe('เขตพระโขนง');

    const nakhonSawan = resolveGeoPlace(15.7162, 100.0899);
    expect(nakhonSawan.isThailand).toBe(true);
    expect(nakhonSawan.isBangkok).toBe(false);
    expect(nakhonSawan.region).toBe('นครสวรรค์');
    expect(nakhonSawan.districtLabel).toBe('อ.เมืองนครสวรรค์');
    expect(nakhonSawan.label).toContain('อ.เมืองนครสวรรค์');

    const hangDong = resolveGeoPlace(18.685, 98.92);
    expect(hangDong.region).toBe('เชียงใหม่');
    expect(hangDong.districtLabel).toBe('อ.หางดง');
    expect(formatDistanceComparison(20082)).toBe('กทม.–โตเกียว ~4 เที่ยว');
  });

  it('resolves international cities and countries in Thai', () => {
    const tokyo = resolveGeoPlace(35.6895, 139.6917);
    expect(tokyo.isThailand).toBe(false);
    expect(tokyo.country).toBe('ญี่ปุ่น');
    expect(tokyo.label).toBe('โตเกียว, ญี่ปุ่น');

    const singapore = resolveGeoPlace(1.2834, 103.8607);
    expect(singapore.isThailand).toBe(false);
    expect(singapore.country).toBe('สิงคโปร์');
    expect(singapore.label).toBe('สิงคโปร์');
  });
});

describe('Unified Android & iOS Timeline Parser', () => {
  it('parses iOS array format with geo: coords and string numbers', () => {
    const iosMock = [
      {
        startTime: '2026-03-01T00:00:00+07:00',
        endTime: '2026-03-02T12:00:00+07:00',
        visit: {
          probability: '0.91',
          topCandidate: {
            placeId: 'home_1',
            semanticType: 'HOME',
            placeLocation: 'geo:13.7975,100.5570',
          },
        },
      },
      {
        startTime: '2026-03-02T12:00:00+07:00',
        endTime: '2026-03-02T18:00:00+07:00',
        activity: {
          start: 'geo:13.7975,100.5570',
          end: 'geo:35.6762,139.6503',
          distanceMeters: '4605000',
          topCandidate: { type: 'FLYING', probability: '0.99' },
        },
      },
      {
        startTime: '2026-03-02T18:30:00+07:00',
        endTime: '2026-03-08T10:00:00+07:00',
        visit: {
          topCandidate: {
            placeId: 'tokyo_1',
            semanticType: 'UNKNOWN',
            placeLocation: 'geo:35.6762,139.6503',
          },
        },
      },
      {
        startTime: '2026-05-10T09:00:00+07:00',
        endTime: '2026-05-14T15:00:00+07:00',
        visit: {
          topCandidate: {
            placeId: 'seoul_1',
            semanticType: 'UNKNOWN',
            placeLocation: 'geo:37.5665,126.9780',
          },
        },
      },
    ];

    const parsed = parseTimelineJson(iosMock);
    expect(parsed.sourceFormat).toBe('ios');
    expect(parsed.targetYear).toBe(2026);

    const stats = analyzeTimeline(parsed);
    expect(stats.isFrequentInternational).toBe(true);
    expect(stats.countriesAbroad).toContain('ญี่ปุ่น');
    expect(stats.countriesAbroad).toContain('เกาหลีใต้');

    const char = classifyCharacter(stats);
    expect(char.id).toBe('sky-nomad');

    const questions = generateTrivia(stats);
    expect(questions).toHaveLength(5);
    expect(questions.some((q) => q.id === 'abroad-days' || q.id === 'furthest-abroad')).toBe(true);
    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
    }
  });
});

describe('Character Classifier Coverage', () => {
  const baseStats: YearStats = {
    year: 2026,
    sourceFormat: 'android',
    activeDays: 340,
    daysOut: 280,
    pureHomeDays: 60,
    totalVisits: 900,
    uniquePlaces: 120,
    uniqueAreas: 18,
    uniqueProvinces: 3,
    provincesList: ['กรุงเทพมหานคร', 'ชลบุรี', 'นครสวรรค์'],
    totalDistanceKm: 8000,
    modes: [{ mode: 'IN_PASSENGER_VEHICLE', labelTh: 'รถยนต์', distanceKm: 6400, trips: 300, sharePct: 80 }],
    topModeByDistance: { mode: 'IN_PASSENGER_VEHICLE', labelTh: 'รถยนต์', distanceKm: 6400, trips: 300, sharePct: 80 },
    topModeByTrips: { mode: 'IN_PASSENGER_VEHICLE', labelTh: 'รถยนต์', distanceKm: 6400, trips: 300, sharePct: 80 },
    topAreas: [],
    homeArea: null,
    homeHours: 5000,
    homeSharePct: 60,
    longestHomeStreakHours: 36,
    monthlyDistanceKm: [600, 500, 700, 800, 650, 700, 900, 700, 600, 650, 600, 600],
    peakMonthIndex: 6,
    quietMonthIndex: 1,
    weekendDistanceSharePct: 25,
    nightTripSharePct: 5,
    peakMovingHour: 8,
    top3ConcentrationPct: 65,
    outOfTownTripsCount: 2,
    furthestFromHomeKm: 200,
    furthestPlace: null,
    countriesAbroad: [],
    abroadDays: 0,
    flightCount: 0,
    flightDistanceKm: 0,
    topAbroadCountry: null,
    isFrequentInternational: false,
    co2SavedByTransitKg: 0,
  };

  it('classifies distinct travel personas accurately', () => {
    expect(classifyCharacter(baseStats).id).toBe('road-captain');
    expect(
      classifyCharacter({
        ...baseStats,
        homeSharePct: 84,
        pureHomeDays: 140,
        totalDistanceKm: 1200,
        modes: [{ mode: 'WALKING', labelTh: 'เดิน', distanceKm: 400, trips: 150, sharePct: 33 }],
      }).id,
    ).toBe('cozy-homebody');
    expect(
      classifyCharacter({
        ...baseStats,
        modes: [{ mode: 'IN_SUBWAY', labelTh: 'รถไฟฟ้า', distanceKm: 4200, trips: 320, sharePct: 70 }],
      }).id,
    ).toBe('metro-speedrunner');
    expect(
      classifyCharacter({
        ...baseStats,
        modes: [{ mode: 'MOTORCYCLING', labelTh: 'มอเตอร์ไซค์', distanceKm: 3500, trips: 400, sharePct: 75 }],
      }).id,
    ).toBe('two-wheel-ninja');
    expect(
      classifyCharacter({
        ...baseStats,
        nightTripSharePct: 28,
        peakMovingHour: 23,
        modes: [{ mode: 'WALKING', labelTh: 'เดิน', distanceKm: 300, trips: 100, sharePct: 30 }],
      }).id,
    ).toBe('night-owl');
    expect(
      classifyCharacter({
        ...baseStats,
        weekendDistanceSharePct: 52,
        outOfTownTripsCount: 8,
        modes: [{ mode: 'IN_PASSENGER_VEHICLE', labelTh: 'รถยนต์', distanceKm: 3000, trips: 120, sharePct: 40 }],
      }).id,
    ).toBe('weekend-escaper');
    expect(
      classifyCharacter({
        ...baseStats,
        uniqueProvinces: 14,
        uniquePlaces: 240,
        top3ConcentrationPct: 35,
        modes: [{ mode: 'IN_PASSENGER_VEHICLE', labelTh: 'รถยนต์', distanceKm: 3000, trips: 120, sharePct: 40 }],
      }).id,
    ).toBe('map-explorer');
  });
});

describe('Real 61MB Timeline.json Smoke Test', () => {
  const realPath = '/home/ottery/workspace/maps-timeline/Timeline.json';
  it.skipIf(!existsSync(realPath))('analyzes real 2026 Timeline.json accurately', () => {
    const raw = JSON.parse(readFileSync(realPath, 'utf-8'));
    const parsed = parseTimelineJson(raw);
    expect(parsed.sourceFormat).toBe('android');
    expect(parsed.targetYear).toBe(2026);

    const stats = analyzeTimeline(parsed);
    expect(stats.totalDistanceKm).toBeGreaterThan(10000);
    expect(stats.topModeByDistance.mode).toBe('IN_PASSENGER_VEHICLE');
    expect(stats.topAreas[0]?.label).toBe('เขตพระโขนง');
    expect(stats.peakMonthIndex).toBe(6); // July
    expect(stats.longestHomeStreakHours).toBeGreaterThanOrEqual(55);

    const questions = generateTrivia(stats);
    expect(questions).toHaveLength(5);
    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
    }
  });
});
