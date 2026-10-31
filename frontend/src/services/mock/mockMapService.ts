import { IMapService } from '../types';
import { Submission, MapBounds, GisMetrics, MapProvider } from '../../types';
import { MockStore } from './mockData';

export class MockMapService implements IMapService {
  async getMapSubmissions(projectId: string): Promise<Submission[]> {
    const all = MockStore.getSubmissions(projectId);
    return all;
  }

  async getGisMetrics(projectId: string): Promise<GisMetrics> {
    const all = MockStore.getSubmissions(projectId);
    const withGps = all.filter((s: Submission) => s.location && typeof s.location.latitude === 'number' && typeof s.location.longitude === 'number');
    const withoutGps = all.filter((s: Submission) => !s.location || typeof s.location.latitude !== 'number' || typeof s.location.longitude !== 'number');

    return {
      totalCount: all.length,
      withGpsCount: withGps.length,
      withoutGpsCount: withoutGps.length,
      approvedCount: withGps.filter((s: Submission) => s.validationStatus === 'approved').length,
      pendingCount: withGps.filter((s: Submission) => s.validationStatus === 'submitted').length,
      rejectedCount: withGps.filter((s: Submission) => s.validationStatus === 'rejected').length,
      flaggedCount: withGps.filter((s: Submission) => s.validationStatus === 'flagged').length,
    };
  }

  calculateBounds(submissions: Submission[]): MapBounds | null {
    const valid = submissions.filter((s: Submission) => s.location && typeof s.location.latitude === 'number' && typeof s.location.longitude === 'number');
    if (valid.length === 0) return null;

    let minLat = 90;
    let maxLat = -90;
    let minLng = 180;
    let maxLng = -180;

    valid.forEach((s: Submission) => {
      const lat = s.location!.latitude;
      const lng = s.location!.longitude;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    });

    return {
      southWest: [minLat, minLng],
      northEast: [maxLat, maxLng],
    };
  }

  getDirectionsUrl(latitude: number, longitude: number): string {
    return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  }

  getProviderConfig(): {
    provider: MapProvider;
    hasGoogleApiKey: boolean;
    googleMapsApiKey?: string;
    googleMapsMapId?: string;
    defaultCenter: [number, number];
    defaultZoom: number;
  } {
    const apiKey = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) : undefined;
    const mapId = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined) : undefined;
    const hasKey = Boolean(apiKey && apiKey.trim().length > 0 && !apiKey.includes('YOUR_'));

    return {
      provider: hasKey ? 'google-maps' : 'openfreemap',
      hasGoogleApiKey: hasKey,
      googleMapsApiKey: apiKey,
      googleMapsMapId: mapId,
      defaultCenter: [16.04, 107.50], // Center of Vietnam (country-level fallback)
      defaultZoom: 6,
    };
  }
}

export const mockMapService = new MockMapService();
