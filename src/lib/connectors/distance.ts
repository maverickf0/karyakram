export interface LocationRef {
  id: number;
  nameHi: string;
  nameEn: string;
  latitude: number | null;
  longitude: number | null;
}

export interface DistanceResult {
  distanceKm: number;
  durationMin: number | null;
  source: 'manual' | 'haversine' | 'osrm' | 'google_maps';
  isApproximate: boolean;
}

export interface DistanceConnector {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly requiresNetwork: boolean;
  readonly isPaid: boolean;
  isConfigured(): boolean;
  calculate(
    from: LocationRef,
    to: LocationRef,
    manualLookup?: (fromId: number, toId: number) => { distanceKm: number; durationMin: number | null } | null
  ): Promise<DistanceResult | null>;
}

const EARTH_RADIUS_KM = 6371;
const ROAD_DETOUR_FACTOR = 1.25;
const AVG_SPEED_KMPH = 40;

export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  roadFactor = ROAD_DETOUR_FACTOR
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * roadFactor * 10) / 10;
}

/**
 * Default V1 Connector: Honest offline manual distances entered by staff.
 * Never guesses numbers unless the user switches to Haversine or plugs in OSRM/Google.
 */
export class ManualDistanceConnector implements DistanceConnector {
  readonly id = 'manual';
  readonly label = 'Manual Distances (Offline)';
  readonly description = 'Uses exact km and drive minutes entered manually in Locations.';
  readonly requiresNetwork = false;
  readonly isPaid = false;

  isConfigured(): boolean {
    return true;
  }

  async calculate(
    from: LocationRef,
    to: LocationRef,
    manualLookup?: (fromId: number, toId: number) => { distanceKm: number; durationMin: number | null } | null
  ): Promise<DistanceResult | null> {
    if (from.id === to.id) {
      return { distanceKm: 0, durationMin: 0, source: 'manual', isApproximate: false };
    }
    const found = manualLookup?.(from.id, to.id) ?? manualLookup?.(to.id, from.id);
    if (!found) return null;
    return {
      distanceKm: found.distanceKm,
      durationMin: found.durationMin,
      source: 'manual',
      isApproximate: false,
    };
  }
}

/**
 * Built-in Offline Optional Connector: Haversine straight-line estimate (x1.25 road factor).
 * Manual entries always take priority over estimates.
 */
export class HaversineConnector implements DistanceConnector {
  readonly id = 'haversine';
  readonly label = 'Offline Approx. Estimate (Haversine)';
  readonly description = 'Uses manual values first, falling back to coordinate-based estimate (marked Approx.).';
  readonly requiresNetwork = false;
  readonly isPaid = false;

  isConfigured(): boolean {
    return true;
  }

  async calculate(
    from: LocationRef,
    to: LocationRef,
    manualLookup?: (fromId: number, toId: number) => { distanceKm: number; durationMin: number | null } | null
  ): Promise<DistanceResult | null> {
    if (from.id === to.id) {
      return { distanceKm: 0, durationMin: 0, source: 'manual', isApproximate: false };
    }
    const manual = manualLookup?.(from.id, to.id) ?? manualLookup?.(to.id, from.id);
    if (manual) {
      return {
        distanceKm: manual.distanceKm,
        durationMin: manual.durationMin,
        source: 'manual',
        isApproximate: false,
      };
    }
    if (
      from.latitude == null ||
      from.longitude == null ||
      to.latitude == null ||
      to.longitude == null
    ) {
      return null;
    }
    const km = calculateHaversineKm(from.latitude, from.longitude, to.latitude, to.longitude);
    const min = Math.max(5, Math.round((km / AVG_SPEED_KMPH) * 60));
    return {
      distanceKm: km,
      durationMin: min,
      source: 'haversine',
      isApproximate: true,
    };
  }
}

/**
 * Plugin slot: OSRM (free open-source road routing)
 */
export class OSRMConnector implements DistanceConnector {
  readonly id = 'osrm';
  readonly label = 'OSRM Road Routing (Plugin Slot)';
  readonly description = 'Optional free open-source road distance API. Set OSRM_BASE_URL to activate.';
  readonly requiresNetwork = true;
  readonly isPaid = false;

  isConfigured(): boolean {
    return Boolean(process.env.OSRM_BASE_URL);
  }

  async calculate(): Promise<DistanceResult | null> {
    throw new Error('OSRM connector is not yet enabled.');
  }
}

/**
 * Plugin slot: Google Maps Distance Matrix (paid live traffic)
 */
export class GoogleMapsDistanceConnector implements DistanceConnector {
  readonly id = 'google_maps';
  readonly label = 'Google Maps Distance (Plugin Slot)';
  readonly description = 'Optional live traffic & road distance API. Set GOOGLE_MAPS_API_KEY to activate.';
  readonly requiresNetwork = true;
  readonly isPaid = true;

  isConfigured(): boolean {
    return Boolean(process.env.GOOGLE_MAPS_API_KEY);
  }

  async calculate(): Promise<DistanceResult | null> {
    throw new Error('Google Maps Distance connector is not yet enabled.');
  }
}

export function buildGoogleMapsLink(locationName: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationName)}`;
}
