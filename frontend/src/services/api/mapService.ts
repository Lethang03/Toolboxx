// ==============================================================================
// REAL API MAP SERVICE IMPLEMENTATION (OpenFreeMap + MapLibre GL)
// Computes real GIS metrics from real submissions without fake demo markers
// ==============================================================================

import { IMapService } from '../types';
import { Submission, MapBounds, GisMetrics, MapProvider } from '../../types';
import { realSubmissionService as submissionService } from './submissionService';

export class ApiMapService implements IMapService {
  async getMapSubmissions(projectId: string): Promise<Submission[]> {
    try {
      const subs = await submissionService.getSubmissions(projectId);
      return subs.filter(
        (s) => s.location && typeof s.location.latitude === 'number' && typeof s.location.longitude === 'number'
      );
    } catch {
      return [];
    }
  }

  async getGisMetrics(projectId: string): Promise<GisMetrics> {
    try {
      const all = await submissionService.getSubmissions(projectId);
      const withGps = all.filter(
        (s) => s.location && typeof s.location.latitude === 'number' && typeof s.location.longitude === 'number'
      );
      const withoutGps = all.filter(
        (s) => !s.location || typeof s.location.latitude !== 'number' || typeof s.location.longitude !== 'number'
      );

      return {
        totalCount: all.length,
        withGpsCount: withGps.length,
        withoutGpsCount: withoutGps.length,
        approvedCount: withGps.filter((s) => s.validationStatus === 'approved').length,
        pendingCount: withGps.filter((s) => s.validationStatus === 'submitted').length,
        rejectedCount: withGps.filter((s) => s.validationStatus === 'rejected').length,
        flaggedCount: withGps.filter((s) => s.validationStatus === 'flagged').length,
      };
    } catch {
      return {
        totalCount: 0,
        withGpsCount: 0,
        withoutGpsCount: 0,
        approvedCount: 0,
        pendingCount: 0,
        rejectedCount: 0,
        flaggedCount: 0,
      };
    }
  }

  calculateBounds(submissions: Submission[]): MapBounds | null {
    const valid = submissions.filter(
      (s) => s.location && typeof s.location.latitude === 'number' && typeof s.location.longitude === 'number'
    );
    if (valid.length === 0) return null;

    let minLat = 90;
    let maxLat = -90;
    let minLng = 180;
    let maxLng = -180;

    valid.forEach((s) => {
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
    tileSource: string;
    attribution: string;
  } {
    return {
      provider: 'openfreemap',
      hasGoogleApiKey: false,
      defaultCenter: [16.0471, 107.5], // Vietnam Centroid
      defaultZoom: 6,
      tileSource: 'https://tiles.openfreemap.org/styles/bright',
      attribution: '© OpenFreeMap © OpenStreetMap contributors',
    };
  }
}

export const realMapService = new ApiMapService();
