import { haversineKm, resolveGeoPlace } from './geo';
import { getLocalParts } from './parser';
import type {
  AreaStat,
  GeoPlace,
  ModeStat,
  NormalizedActivity,
  NormalizedVisit,
  ParsedTimeline,
  TravelMode,
  YearStats,
} from './types';

export const MODE_LABELS_TH: Record<TravelMode, string> = {
  IN_PASSENGER_VEHICLE: 'รถยนต์',
  IN_SUBWAY: 'รถไฟฟ้า',
  MOTORCYCLING: 'มอเตอร์ไซค์',
  WALKING: 'เดิน',
  IN_BUS: 'รถเมล์',
  IN_TRAIN: 'รถไฟ',
  CYCLING: 'จักรยาน',
  FLYING: 'เครื่องบิน',
  OTHER: 'อื่นๆ',
};

const CO2_KG_PER_KM: Record<TravelMode, number> = {
  IN_PASSENGER_VEHICLE: 0.17,
  MOTORCYCLING: 0.09,
  IN_SUBWAY: 0.04,
  IN_BUS: 0.08,
  IN_TRAIN: 0.04,
  WALKING: 0,
  CYCLING: 0,
  FLYING: 0.25,
  OTHER: 0.1,
};

function findHomeCoords(visits: NormalizedVisit[]): { lat: number; lng: number } | null {
  const homeCounts = new Map<string, { lat: number; lng: number; hours: number }>();
  for (const v of visits) {
    if (v.semanticType === 'HOME' || v.semanticType === 'INFERRED_HOME') {
      const k = `${v.lat.toFixed(3)},${v.lng.toFixed(3)}`;
      const cur = homeCounts.get(k);
      if (cur) cur.hours += v.durationHours;
      else homeCounts.set(k, { lat: v.lat, lng: v.lng, hours: v.durationHours });
    }
  }
  if (homeCounts.size > 0) {
    const best = Array.from(homeCounts.values()).sort((a, b) => b.hours - a.hours)[0];
    return { lat: best.lat, lng: best.lng };
  }

  // Fallback: place where user spends the most overnight/total hours
  const byPlace = new Map<string, { lat: number; lng: number; hours: number }>();
  for (const v of visits) {
    const cur = byPlace.get(v.placeId);
    if (cur) cur.hours += v.durationHours;
    else byPlace.set(v.placeId, { lat: v.lat, lng: v.lng, hours: v.durationHours });
  }
  if (byPlace.size === 0) return null;
  const best = Array.from(byPlace.values()).sort((a, b) => b.hours - a.hours)[0];
  return { lat: best.lat, lng: best.lng };
}

function isGpsDriftWalking(a: NormalizedActivity): boolean {
  if (a.mode !== 'WALKING') return false;
  if (a.durationHours > 4 && a.distanceKm / Math.max(0.01, a.durationHours) < 0.5) {
    return true;
  }
  return false;
}

export function analyzeTimeline(parsed: ParsedTimeline): YearStats {
  const { targetYear, sourceFormat, activities } = parsed;
  // Filter to top-level visits (hierarchyLevel === 0) to avoid double counting sub-venues
  const visits = parsed.visits.filter((v) => v.hierarchyLevel === 0);
  const homeCoords = findHomeCoords(visits);
  const homeArea = homeCoords ? resolveGeoPlace(homeCoords.lat, homeCoords.lng) : null;
  const homeCountry = homeArea?.country ?? 'ไทย';

  const isHomeVisit = (v: NormalizedVisit): boolean => {
    if (v.semanticType === 'HOME' || v.semanticType === 'INFERRED_HOME') return true;
    if (homeCoords && haversineKm(homeCoords.lat, homeCoords.lng, v.lat, v.lng) <= 0.18) {
      return true;
    }
    return false;
  };

  const activeDaySet = new Set<string>();
  const outDaySet = new Set<string>();
  const uniquePlaceSet = new Set<string>();
  const provincesSet = new Set<string>();
  const abroadCountriesMap = new Map<
    string,
    { days: Set<string>; hours: number; cityHours: Map<string, number> }
  >();
  const abroadDaySet = new Set<string>();
  const farTripDates = new Set<string>();

  let homeHours = 0;
  let longestHomeStreakHours = 0;
  let furthestFromHomeKm = 0;
  let furthestPlace: GeoPlace | null = null;

  // Group by individual placeId first so we can filter out short transit pass-throughs (<15 min avg)
  const placeBuckets = new Map<
    string,
    {
      lat: number;
      lng: number;
      visits: number;
      hours: number;
      days: Set<string>;
      isHome: boolean;
      geo: GeoPlace;
    }
  >();

  for (const v of visits) {
    const local = getLocalParts(v.startTime, v.tzOffsetMinutes);
    activeDaySet.add(local.dateKey);
    uniquePlaceSet.add(v.placeId);

    const geo = resolveGeoPlace(v.lat, v.lng);
    if (geo.isThailand) {
      provincesSet.add(geo.region);
    } else if (geo.country !== homeCountry) {
      abroadDaySet.add(local.dateKey);
      let entry = abroadCountriesMap.get(geo.country);
      if (!entry) {
        entry = { days: new Set<string>(), hours: 0, cityHours: new Map<string, number>() };
        abroadCountriesMap.set(geo.country, entry);
      }
      entry.days.add(local.dateKey);
      entry.hours += v.durationHours;
      entry.cityHours.set(
        geo.shortLabel,
        (entry.cityHours.get(geo.shortLabel) ?? 0) + v.durationHours,
      );
    }

    const home = isHomeVisit(v);
    if (home) {
      homeHours += v.durationHours;
      if (v.durationHours > longestHomeStreakHours) {
        longestHomeStreakHours = v.durationHours;
      }
    } else {
      outDaySet.add(local.dateKey);
      if (homeCoords) {
        const km = haversineKm(homeCoords.lat, homeCoords.lng, v.lat, v.lng);
        if (km > furthestFromHomeKm) {
          furthestFromHomeKm = km;
          furthestPlace = geo;
        }
        if (km > 50) {
          farTripDates.add(local.dateKey);
        }
      }
    }

    const existing = placeBuckets.get(v.placeId);
    if (existing) {
      existing.visits += 1;
      existing.hours += v.durationHours;
      existing.days.add(local.dateKey);
    } else {
      placeBuckets.set(v.placeId, {
        lat: v.lat,
        lng: v.lng,
        visits: 1,
        hours: v.durationHours,
        days: new Set([local.dateKey]),
        isHome: home,
        geo,
      });
    }
  }

  // Aggregate non-home, non-transit places into area stats (district in BKK / amphoe+province / foreign city)
  const areaBuckets = new Map<string, AreaStat & { daySet: Set<string> }>();
  const nonHomePlaceHours: number[] = [];
  let totalNonHomeHours = 0;

  for (const pb of placeBuckets.values()) {
    if (pb.isHome) continue;
    const avgMinutes = (pb.hours * 60) / Math.max(1, pb.visits);
    // Filter out short transit stops (e.g. BTS/MRT transfers averaging < 15 min)
    if (avgMinutes < 15 && pb.hours < 25) continue;

    nonHomePlaceHours.push(pb.hours);
    totalNonHomeHours += pb.hours;

    const areaKey = pb.geo.label;
    const cur = areaBuckets.get(areaKey);
    if (cur) {
      cur.hours += pb.hours;
      cur.visits += pb.visits;
      for (const d of pb.days) cur.daySet.add(d);
      cur.days = cur.daySet.size;
    } else {
      areaBuckets.set(areaKey, {
        key: areaKey,
        label: pb.geo.label,
        shortLabel: pb.geo.shortLabel,
        districtLabel: pb.geo.districtLabel,
        region: pb.geo.region,
        country: pb.geo.country,
        isThailand: pb.geo.isThailand,
        isBangkok: pb.geo.isBangkok,
        hours: pb.hours,
        days: pb.days.size,
        visits: pb.visits,
        daySet: new Set(pb.days),
      });
    }
  }

  const topAreas: AreaStat[] = Array.from(areaBuckets.values())
    .sort((a, b) => b.hours - a.hours)
    .map(({ daySet: _daySet, ...rest }) => rest);

  // Top-3 non-home places share of away time (routine concentration)
  nonHomePlaceHours.sort((a, b) => b - a);
  const top3Sum = nonHomePlaceHours.slice(0, 3).reduce((acc, h) => acc + h, 0);
  const top3ConcentrationPct =
    totalNonHomeHours > 0 ? Math.round((top3Sum / totalNonHomeHours) * 100) : 0;

  // Cluster consecutive farTripDates (>50km) into distinct trips
  const sortedFarDates = Array.from(farTripDates).sort();
  let outOfTownTripsCount = 0;
  let prevEpoch = -Infinity;
  for (const ds of sortedFarDates) {
    const ep = Date.parse(`${ds}T00:00:00Z`);
    if (ep - prevEpoch > 2 * 86_400_000) {
      outOfTownTripsCount += 1;
    }
    prevEpoch = ep;
  }

  // Analyze activities
  const modeMap = new Map<TravelMode, { km: number; trips: number }>();
  const monthlyDistanceKm = new Array<number>(12).fill(0);
  const hourCounts = new Array<number>(24).fill(0);

  let totalDistanceKm = 0;
  let weekendKm = 0;
  let totalMeaningfulTrips = 0;
  let nightTrips = 0;
  let flightCount = 0;
  let flightDistanceKm = 0;
  let co2SavedByTransitKg = 0;

  for (const a of activities) {
    const local = getLocalParts(a.startTime, a.tzOffsetMinutes);
    activeDaySet.add(local.dateKey);
    if (a.distanceKm > 0.5) {
      outDaySet.add(local.dateKey);
    }

    const drift = isGpsDriftWalking(a);
    const km = drift ? Math.min(a.distanceKm, 2) : a.distanceKm;

    // Infer flight if Google didn't tag FLYING on a very long rapid jump (>450 km, >250 km/h)
    let mode: TravelMode = a.mode;
    const speedKmh = a.durationHours > 0.1 ? km / a.durationHours : 0;
    if (mode !== 'FLYING' && km > 450 && speedKmh > 250) {
      mode = 'FLYING';
    }

    totalDistanceKm += km;
    monthlyDistanceKm[local.month] += km;
    if (local.dayOfWeek === 0 || local.dayOfWeek === 6) {
      weekendKm += km;
    }

    if (km > 0.3 && !drift) {
      totalMeaningfulTrips += 1;
      hourCounts[local.hour] += 1;
      if (local.hour >= 22 || local.hour < 4) {
        nightTrips += 1;
      }
    }

    if (mode === 'FLYING') {
      flightCount += 1;
      flightDistanceKm += km;
    }

    if (mode === 'IN_SUBWAY' || mode === 'IN_TRAIN') {
      co2SavedByTransitKg += km * (CO2_KG_PER_KM.IN_PASSENGER_VEHICLE - CO2_KG_PER_KM[mode]);
    }

    const cur = modeMap.get(mode);
    if (cur) {
      cur.km += km;
      cur.trips += 1;
    } else {
      modeMap.set(mode, { km, trips: 1 });
    }
  }

  // Also infer flight count from big jumps between consecutive visits if Google omitted FLYING activity
  if (flightCount === 0 && visits.length > 1) {
    const sortedVisits = [...visits].sort((a, b) => a.startTime - b.startTime);
    for (let i = 1; i < sortedVisits.length; i++) {
      const prev = sortedVisits[i - 1];
      const curr = sortedVisits[i];
      const jumpKm = haversineKm(prev.lat, prev.lng, curr.lat, curr.lng);
      const gapHours = Math.max(0.5, (curr.startTime - prev.endTime) / 3_600_000);
      if (jumpKm > 600 && gapHours < 36) {
        flightCount += 1;
        flightDistanceKm += jumpKm;
      }
    }
  }

  const modes: ModeStat[] = Array.from(modeMap.entries())
    .map(([mode, v]) => ({
      mode,
      labelTh: MODE_LABELS_TH[mode],
      distanceKm: Math.round(v.km * 10) / 10,
      trips: v.trips,
      sharePct: totalDistanceKm > 0 ? Math.round((v.km / totalDistanceKm) * 100) : 0,
    }))
    .sort((a, b) => b.distanceKm - a.distanceKm);

  const fallbackMode: ModeStat = {
    mode: 'WALKING',
    labelTh: 'เดิน',
    distanceKm: 0,
    trips: 0,
    sharePct: 100,
  };

  const topModeByDistance = modes[0] ?? fallbackMode;
  const topModeByTrips = [...modes].sort((a, b) => b.trips - a.trips)[0] ?? fallbackMode;

  let peakMonthIndex = 0;
  let quietMonthIndex = 0;
  let minPositiveKm = Infinity;
  for (let m = 0; m < 12; m++) {
    if (monthlyDistanceKm[m] > monthlyDistanceKm[peakMonthIndex]) {
      peakMonthIndex = m;
    }
    if (monthlyDistanceKm[m] > 0 && monthlyDistanceKm[m] < minPositiveKm) {
      minPositiveKm = monthlyDistanceKm[m];
      quietMonthIndex = m;
    }
  }

  let peakMovingHour = 8;
  for (let h = 0; h < 24; h++) {
    if (hourCounts[h] > hourCounts[peakMovingHour]) peakMovingHour = h;
  }

  const countriesAbroad = Array.from(abroadCountriesMap.entries())
    .filter(([, v]) => v.hours >= 1.5 || v.days.size >= 1)
    .sort((a, b) => b[1].hours - a[1].hours);

  const topAbroadEntry = countriesAbroad[0];
  let topAbroadCountry: YearStats['topAbroadCountry'] = null;
  if (topAbroadEntry) {
    const [country, info] = topAbroadEntry;
    const topCity =
      Array.from(info.cityHours.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? country;
    topAbroadCountry = {
      country,
      days: info.days.size,
      hours: Math.round(info.hours),
      topCity,
    };
  }

  const activeDays = activeDaySet.size;
  const daysOut = outDaySet.size;
  const pureHomeDays = Math.max(0, activeDays - daysOut);
  const yearHours = Math.max(24, activeDays * 24);
  const homeSharePct = Math.min(100, Math.round((homeHours / yearHours) * 100));

  const isFrequentInternational =
    countriesAbroad.length >= 1 &&
    (countriesAbroad.length >= 2 || abroadDaySet.size >= 4 || flightCount >= 2);

  return {
    year: targetYear,
    sourceFormat,
    activeDays,
    daysOut,
    pureHomeDays,
    totalVisits: visits.length,
    uniquePlaces: uniquePlaceSet.size,
    uniqueAreas: topAreas.length,
    uniqueProvinces: provincesSet.size,
    provincesList: Array.from(provincesSet),
    totalDistanceKm: Math.round(totalDistanceKm),
    modes,
    topModeByDistance,
    topModeByTrips,
    topAreas,
    homeArea,
    homeHours: Math.round(homeHours),
    homeSharePct,
    longestHomeStreakHours: Math.round(longestHomeStreakHours),
    monthlyDistanceKm: monthlyDistanceKm.map((v) => Math.round(v)),
    peakMonthIndex,
    quietMonthIndex,
    weekendDistanceSharePct:
      totalDistanceKm > 0 ? Math.round((weekendKm / totalDistanceKm) * 100) : 0,
    nightTripSharePct:
      totalMeaningfulTrips > 0 ? Math.round((nightTrips / totalMeaningfulTrips) * 100) : 0,
    peakMovingHour,
    top3ConcentrationPct,
    outOfTownTripsCount,
    furthestFromHomeKm: Math.round(furthestFromHomeKm),
    furthestPlace,
    countriesAbroad: countriesAbroad.map(([c]) => c),
    abroadDays: abroadDaySet.size,
    flightCount,
    flightDistanceKm: Math.round(flightDistanceKm),
    topAbroadCountry,
    isFrequentInternational,
    co2SavedByTransitKg: Math.round(co2SavedByTransitKg),
  };
}
