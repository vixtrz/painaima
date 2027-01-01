import type {
  NormalizedActivity,
  NormalizedVisit,
  ParsedTimeline,
  TravelMode,
} from './types';

function parseCoordString(raw: unknown): [number, number] | null {
  if (!raw) return null;
  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.latLng === 'string') return parseCoordString(obj.latLng);
    if (typeof obj.latitude === 'number' && typeof obj.longitude === 'number') {
      return [obj.latitude, obj.longitude];
    }
    if (typeof obj.latitudeE7 === 'number' && typeof obj.longitudeE7 === 'number') {
      return [obj.latitudeE7 / 1e7, obj.longitudeE7 / 1e7];
    }
    return null;
  }
  if (typeof raw !== 'string') return null;

  const cleaned = raw.trim().replace(/^geo:/i, '').replace(/°/g, '');
  const parts = cleaned.split(',');
  if (parts.length !== 2) return null;
  const lat = Number.parseFloat(parts[0].trim());
  const lng = Number.parseFloat(parts[1].trim());
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [lat, lng];
}

function toNum(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number.parseFloat(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function parseTzOffset(iso: string, explicitMinutes?: unknown): number {
  if (typeof explicitMinutes === 'number' && Number.isFinite(explicitMinutes)) {
    return explicitMinutes;
  }
  // Extract +07:00 or -05:00 from ISO string
  const m = iso.match(/([+-])(\d{2}):(\d{2})$/);
  if (m) {
    const sign = m[1] === '-' ? -1 : 1;
    return sign * (Number.parseInt(m[2], 10) * 60 + Number.parseInt(m[3], 10));
  }
  return 420; // Default ICT (+07:00)
}

function normalizeMode(raw: unknown): TravelMode {
  if (typeof raw !== 'string') return 'OTHER';
  const upper = raw.trim().toUpperCase().replace(/\s+/g, '_');
  switch (upper) {
    case 'IN_PASSENGER_VEHICLE':
    case 'IN_VEHICLE':
    case 'DRIVING':
    case 'IN_TAXI':
      return 'IN_PASSENGER_VEHICLE';
    case 'IN_SUBWAY':
    case 'SUBWAY':
    case 'IN_TRAM':
      return 'IN_SUBWAY';
    case 'MOTORCYCLING':
    case 'IN_MOTORCYCLE':
      return 'MOTORCYCLING';
    case 'WALKING':
    case 'ON_FOOT':
    case 'RUNNING':
      return 'WALKING';
    case 'IN_BUS':
    case 'BUS':
      return 'IN_BUS';
    case 'IN_TRAIN':
    case 'TRAIN':
      return 'IN_TRAIN';
    case 'CYCLING':
    case 'ON_BICYCLE':
      return 'CYCLING';
    case 'FLYING':
    case 'IN_PLANE':
      return 'FLYING';
    default:
      return 'OTHER';
  }
}

export function getLocalYear(epochMs: number, tzOffsetMinutes: number): number {
  return new Date(epochMs + tzOffsetMinutes * 60_000).getUTCFullYear();
}

export function getLocalParts(epochMs: number, tzOffsetMinutes: number) {
  const d = new Date(epochMs + tzOffsetMinutes * 60_000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(), // 0..11
    day: d.getUTCDate(),
    dayOfWeek: d.getUTCDay(), // 0=Sun..6=Sat
    hour: d.getUTCHours(),
    dateKey: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
      d.getUTCDate(),
    ).padStart(2, '0')}`,
  };
}

export function parseTimelineJson(raw: unknown): ParsedTimeline {
  let segments: unknown[] = [];
  let sourceFormat: 'android' | 'ios' = 'android';

  if (Array.isArray(raw)) {
    segments = raw;
    sourceFormat = 'ios';
  } else if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.semanticSegments)) {
      segments = obj.semanticSegments;
      sourceFormat = 'android';
    } else if (Array.isArray(obj.timelineObjects)) {
      // Legacy Google Takeout Semantic Location History fallback
      segments = obj.timelineObjects;
      sourceFormat = 'android';
    } else {
      throw new Error(
        'ไม่พบข้อมูลเส้นทางในไฟล์นี้ ลองเช็กว่าเป็นไฟล์ Timeline.json หรือ location-history.json จาก Google Maps ไหม',
      );
    }
  } else {
    throw new Error('ไฟล์นี้ไม่ใช่รูปแบบ JSON ที่รองรับ ลองเลือกไฟล์ .json ใหม่อีกครั้ง');
  }

  const allVisits: NormalizedVisit[] = [];
  const allActivities: NormalizedActivity[] = [];
  const daysPerYear = new Map<number, Set<string>>();

  const recordDay = (year: number, dateKey: string) => {
    let set = daysPerYear.get(year);
    if (!set) {
      set = new Set<string>();
      daysPerYear.set(year, set);
    }
    set.add(dateKey);
  };

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!seg || typeof seg !== 'object') continue;
    const s = seg as Record<string, unknown>;

    const stStr = typeof s.startTime === 'string' ? s.startTime : null;
    const etStr = typeof s.endTime === 'string' ? s.endTime : null;
    if (!stStr || !etStr) continue;

    const startTime = Date.parse(stStr);
    const endTime = Date.parse(etStr);
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime < startTime) {
      continue;
    }

    const tzOffsetMinutes = parseTzOffset(stStr, s.startTimeTimezoneUtcOffsetMinutes);
    const local = getLocalParts(startTime, tzOffsetMinutes);
    const durationHours = (endTime - startTime) / 3_600_000;

    if (s.visit && typeof s.visit === 'object') {
      const v = s.visit as Record<string, unknown>;
      const tc = (v.topCandidate as Record<string, unknown>) || {};
      const coords =
        parseCoordString(tc.placeLocation) ||
        parseCoordString(v.placeLocation) ||
        parseCoordString(tc.location);
      if (!coords) continue;

      const placeId =
        typeof tc.placeId === 'string' && tc.placeId
          ? tc.placeId
          : `${coords[0].toFixed(4)},${coords[1].toFixed(4)}`;
      const semanticType =
        typeof tc.semanticType === 'string' ? tc.semanticType.toUpperCase() : 'UNKNOWN';
      const hierarchyLevel = toNum(v.hierarchyLevel, 0);

      allVisits.push({
        startTime,
        endTime,
        durationHours,
        lat: coords[0],
        lng: coords[1],
        placeId,
        semanticType,
        hierarchyLevel,
        tzOffsetMinutes,
      });
      recordDay(local.year, local.dateKey);
    } else if (s.activity && typeof s.activity === 'object') {
      const a = s.activity as Record<string, unknown>;
      const tc = (a.topCandidate as Record<string, unknown>) || {};
      const distMeters = toNum(a.distanceMeters, 0);
      const startCoords = parseCoordString(a.start);
      const endCoords = parseCoordString(a.end);

      allActivities.push({
        startTime,
        endTime,
        durationHours,
        distanceKm: Math.max(0, distMeters / 1000),
        mode: normalizeMode(tc.type),
        probability: toNum(tc.probability ?? a.probability, 0.5),
        startLat: startCoords ? startCoords[0] : null,
        startLng: startCoords ? startCoords[1] : null,
        endLat: endCoords ? endCoords[0] : null,
        endLng: endCoords ? endCoords[1] : null,
        tzOffsetMinutes,
      });
      recordDay(local.year, local.dateKey);
    }
  }

  const availableYears = Array.from(daysPerYear.keys()).sort((a, b) => b - a);
  if (availableYears.length === 0) {
    throw new Error(
      'ไม่พบบันทึกการเดินทางในไฟล์นี้ ลองเช็กว่าเปิดบันทึก Google Maps Timeline ไว้หรือเปล่า',
    );
  }

  // Pick the latest year that has meaningful coverage (>= 14 active days), falling back to latest year
  let targetYear = availableYears[0];
  for (const y of availableYears) {
    const count = daysPerYear.get(y)?.size ?? 0;
    if (count >= 14) {
      targetYear = y;
      break;
    }
  }

  const visits = allVisits.filter(
    (v) => getLocalYear(v.startTime, v.tzOffsetMinutes) === targetYear,
  );
  const activities = allActivities.filter(
    (a) => getLocalYear(a.startTime, a.tzOffsetMinutes) === targetYear,
  );

  return {
    sourceFormat,
    targetYear,
    availableYears,
    visits,
    activities,
  };
}
