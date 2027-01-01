import thaiGeoRaw from '../data/thailand-geo.json';
import worldCitiesRaw from '../data/world-cities.json';
import type { GeoPlace } from './types';

interface ThailandGeoData {
  provinces: string[];
  districts: [string, number][]; // [districtLabel, provinceIdx]
  points: [number, number, number][]; // [lat, lng, districtIdx]
}

type WorldCityTuple = [number, number, string, string]; // [lat, lng, cityTh, countryTh]

const thaiGeo = thaiGeoRaw as unknown as ThailandGeoData;
const worldCities = worldCitiesRaw as unknown as WorldCityTuple[];

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

const lookupCache = new Map<string, GeoPlace>();

export function resolveGeoPlace(lat: number, lng: number): GeoPlace {
  // ~110m grid cache so repeated points resolve instantaneously
  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = lookupCache.get(cacheKey);
  if (cached) return cached;

  let result: GeoPlace | null = null;

  // Check Thailand bounding box first (with generous margin)
  if (lat >= 5.4 && lat <= 20.7 && lng >= 97.2 && lng <= 105.8) {
    const cosLat = Math.cos((lat * Math.PI) / 180);
    let bestSq = Infinity;
    let bestIdx = -1;
    let bestLat = 0;
    let bestLng = 0;
    const pts = thaiGeo.points;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const dLat = p[0] - lat;
      const dLng = (p[1] - lng) * cosLat;
      const sq = dLat * dLat + dLng * dLng;
      if (sq < bestSq) {
        bestSq = sq;
        bestIdx = p[2];
        bestLat = p[0];
        bestLng = p[1];
      }
    }

    if (bestIdx >= 0) {
      const distToThai = haversineKm(lat, lng, bestLat, bestLng);
      // Also check if a foreign neighbor city (e.g. Vientiane, Siem Reap, Langkawi, Penang) is much closer
      let closerForeign: WorldCityTuple | null = null;
      let bestForeignKm = distToThai;
      if (distToThai > 12) {
        for (let i = 0; i < worldCities.length; i++) {
          const c = worldCities[i];
          const km = haversineKm(lat, lng, c[0], c[1]);
          if (km < bestForeignKm && km < 45) {
            bestForeignKm = km;
            closerForeign = c;
          }
        }
      }

      if (!closerForeign && distToThai <= 38) {
        const [districtLabel, provIdx] = thaiGeo.districts[bestIdx];
        const province = thaiGeo.provinces[provIdx];
        const isBangkok = province === 'กรุงเทพมหานคร';
        result = {
          label: isBangkok ? districtLabel : `${districtLabel} จ.${province}`,
          shortLabel: isBangkok ? districtLabel : province,
          districtLabel,
          region: province,
          country: 'ไทย',
          isThailand: true,
          isBangkok,
        };
      }
    }
  }

  // World cities / countries fallback for international coordinates
  if (!result) {
    let bestKm = Infinity;
    let bestCity: WorldCityTuple | null = null;
    for (let i = 0; i < worldCities.length; i++) {
      const c = worldCities[i];
      const km = haversineKm(lat, lng, c[0], c[1]);
      if (km < bestKm) {
        bestKm = km;
        bestCity = c;
      }
    }

    if (bestCity && bestKm <= 650) {
      const [, , cityTh, countryTh] = bestCity;
      const sameName = cityTh === countryTh;
      result = {
        label: sameName ? countryTh : `${cityTh}, ${countryTh}`,
        shortLabel: sameName ? countryTh : cityTh,
        districtLabel: sameName ? countryTh : cityTh,
        region: countryTh,
        country: countryTh,
        isThailand: false,
        isBangkok: false,
      };
    } else if (bestCity && bestKm <= 1800) {
      const [, , , countryTh] = bestCity;
      result = {
        label: countryTh,
        shortLabel: countryTh,
        districtLabel: countryTh,
        region: countryTh,
        country: countryTh,
        isThailand: false,
        isBangkok: false,
      };
    } else {
      result = {
        label: 'ต่างประเทศ',
        shortLabel: 'ต่างประเทศ',
        districtLabel: 'ต่างประเทศ',
        region: 'ต่างประเทศ',
        country: 'ต่างประเทศ',
        isThailand: false,
        isBangkok: false,
      };
    }
  }

  lookupCache.set(cacheKey, result);
  return result;
}
