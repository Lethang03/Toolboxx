import { MapLayer, Submission, MapBounds } from '../types';
import { mockMapService } from './mock/mockMapService';

export interface MapLayerDef {
  id: MapLayer;
  name: string;
  iconName: string;
  styleUrl?: string; // MapLibre vector style URL or style object generator
  styleObject?: any;  // MapLibre raster/vector style spec
  rasterUrl: string; // Fallback / raster tile URL
  subdomains?: string[];
  maxZoom: number;
  attribution: string;
  overlayUrl?: string;
  description: string;
}

export const ESRI_SATELLITE_RASTER_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
export const ESRI_LABELS_RASTER_URL = 'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
export const OSM_STANDARD_RASTER_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OPENTOPO_RASTER_URL = 'https://tile.opentopomap.org/{z}/{x}/{y}.png';

export const MAP_LAYERS: Record<MapLayer, MapLayerDef> = {
  roadmap: {
    id: 'roadmap',
    name: 'Bản đồ (Liberty)',
    iconName: 'Map',
    styleUrl: 'https://tiles.openfreemap.org/styles/liberty',
    rasterUrl: OSM_STANDARD_RASTER_URL,
    maxZoom: 20,
    attribution: '&copy; <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
    description: 'Bản đồ vector hiện đại phong cách Google Maps, sắc nét, không cần API key, không watermark',
  },
  bright: {
    id: 'bright',
    name: 'Đường phố (Bright)',
    iconName: 'Compass',
    styleUrl: 'https://tiles.openfreemap.org/styles/bright',
    rasterUrl: OSM_STANDARD_RASTER_URL,
    maxZoom: 20,
    attribution: '&copy; <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; OpenStreetMap contributors',
    description: 'Bản đồ đường phố độ tương phản cao, phân cấp giao thông rõ ràng',
  },
  positron: {
    id: 'positron',
    name: 'Tối giản (Positron)',
    iconName: 'Sun',
    styleUrl: 'https://tiles.openfreemap.org/styles/positron',
    rasterUrl: OSM_STANDARD_RASTER_URL,
    maxZoom: 20,
    attribution: '&copy; <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; OpenStreetMap contributors',
    description: 'Bản đồ đơn sắc sáng, tối ưu hiển thị mật độ điểm khảo sát dày đặc',
  },
  satellite: {
    id: 'satellite',
    name: 'Vệ tinh (Satellite)',
    iconName: 'Globe',
    styleObject: {
      version: 8,
      sources: {
        'esri-satellite': {
          type: 'raster',
          tiles: [ESRI_SATELLITE_RASTER_URL],
          tileSize: 256,
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS',
          maxzoom: 19,
        },
      },
      layers: [
        {
          id: 'esri-satellite-layer',
          type: 'raster',
          source: 'esri-satellite',
        },
      ],
    },
    rasterUrl: ESRI_SATELLITE_RASTER_URL,
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS',
    description: 'Ảnh chụp vệ tinh độ phân giải cao toàn cầu từ Esri World Imagery, 100% miễn phí',
  },
  hybrid: {
    id: 'hybrid',
    name: 'Hỗn hợp (Hybrid)',
    iconName: 'Layers',
    styleObject: {
      version: 8,
      sources: {
        'esri-satellite': {
          type: 'raster',
          tiles: [ESRI_SATELLITE_RASTER_URL],
          tileSize: 256,
          attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS',
          maxzoom: 19,
        },
        'esri-labels': {
          type: 'raster',
          tiles: [ESRI_LABELS_RASTER_URL],
          tileSize: 256,
          attribution: 'Tiles &copy; Esri',
          maxzoom: 19,
        },
      },
      layers: [
        {
          id: 'esri-satellite-layer',
          type: 'raster',
          source: 'esri-satellite',
        },
        {
          id: 'esri-labels-layer',
          type: 'raster',
          source: 'esri-labels',
        },
      ],
    },
    rasterUrl: ESRI_SATELLITE_RASTER_URL,
    overlayUrl: ESRI_LABELS_RASTER_URL,
    maxZoom: 19,
    attribution: 'Esri World Imagery & Reference Boundaries',
    description: 'Ảnh vệ tinh kết hợp lớp ranh giới, địa danh và đường giao thông chính',
  },
  terrain: {
    id: 'terrain',
    name: 'Địa hình (Terrain)',
    iconName: 'Mountain',
    styleObject: {
      version: 8,
      sources: {
        'opentopo': {
          type: 'raster',
          tiles: [OPENTOPO_RASTER_URL],
          tileSize: 256,
          attribution: 'Map data &copy; OpenStreetMap, SRTM | Style &copy; OpenTopoMap',
          maxzoom: 17,
        },
      },
      layers: [
        {
          id: 'opentopo-layer',
          type: 'raster',
          source: 'opentopo',
        },
      ],
    },
    rasterUrl: OPENTOPO_RASTER_URL,
    subdomains: ['a', 'b', 'c'],
    maxZoom: 17,
    attribution: 'Map data &copy; OpenStreetMap, SRTM | Style &copy; OpenTopoMap',
    description: 'Bản đồ địa hình đường đồng mức (contours) và độ dốc thực địa',
  },
};

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; text: string }> = {
  approved: {
    label: 'Đã phê duyệt',
    color: '#10b981',
    bg: 'bg-emerald-500',
    border: 'border-emerald-600',
    text: 'text-emerald-700',
  },
  submitted: {
    label: 'Chờ duyệt',
    color: '#3b82f6',
    bg: 'bg-blue-500',
    border: 'border-blue-600',
    text: 'text-blue-700',
  },
  flagged: {
    label: 'Cần xác minh',
    color: '#f59e0b',
    bg: 'bg-amber-500',
    border: 'border-amber-600',
    text: 'text-amber-700',
  },
  rejected: {
    label: 'Bị từ chối',
    color: '#ef4444',
    bg: 'bg-rose-500',
    border: 'border-rose-600',
    text: 'text-rose-700',
  },
};

export interface ClusteredPoint {
  id: string;
  isCluster: boolean;
  count: number;
  latitude: number;
  longitude: number;
  submission?: Submission;
  submissions: Submission[];
}

/**
 * Calculate dynamic bounding box from submissions list.
 */
export function calculateDynamicBounds(submissions: Submission[]): MapBounds | null {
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

/**
 * Calculate centroid coordinate [latitude, longitude] from submissions.
 * Returns Vietnam country centroid [16.04, 107.5] if no GPS exists.
 */
export function calculateCentroid(submissions: Submission[]): [number, number] {
  const valid = submissions.filter(
    (s) => s.location && typeof s.location.latitude === 'number' && typeof s.location.longitude === 'number'
  );

  if (valid.length === 0) {
    return [16.04, 107.5]; // Central Vietnam overview
  }

  const sumLat = valid.reduce((acc, s) => acc + s.location!.latitude, 0);
  const sumLng = valid.reduce((acc, s) => acc + s.location!.longitude, 0);

  return [sumLat / valid.length, sumLng / valid.length];
}

/**
 * Official Google Maps Directions URL (No API key or billing required).
 */
export function getDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/**
 * Grid-based spatial clustering for survey markers.
 * Automatically groups submissions within distance threshold at current zoom level.
 */
export function clusterSubmissions(
  submissions: Submission[],
  zoom: number,
  enabled: boolean
): ClusteredPoint[] {
  const valid = submissions.filter(
    (s) => s.location && typeof s.location.latitude === 'number' && typeof s.location.longitude === 'number'
  );

  if (!enabled || zoom >= 15 || valid.length <= 1) {
    return valid.map((s) => ({
      id: s.id,
      isCluster: false,
      count: 1,
      latitude: s.location!.latitude,
      longitude: s.location!.longitude,
      submission: s,
      submissions: [s],
    }));
  }

  // Grid size in coordinate degrees shrinks as zoom level increases
  const gridSize = 0.08 / Math.pow(1.8, zoom - 10);
  const clusters: Record<string, ClusteredPoint> = {};

  valid.forEach((s) => {
    const lat = s.location!.latitude;
    const lng = s.location!.longitude;
    const gridX = Math.floor(lat / gridSize);
    const gridY = Math.floor(lng / gridSize);
    const key = `${gridX}:${gridY}`;

    if (!clusters[key]) {
      clusters[key] = {
        id: `cluster-${key}`,
        isCluster: false,
        count: 1,
        latitude: lat,
        longitude: lng,
        submission: s,
        submissions: [s],
      };
    } else {
      const c = clusters[key];
      c.isCluster = true;
      c.count += 1;
      c.submissions.push(s);
      // Re-center cluster average coordinates
      c.latitude = (c.latitude * (c.count - 1) + lat) / c.count;
      c.longitude = (c.longitude * (c.count - 1) + lng) / c.count;
    }
  });

  return Object.values(clusters);
}

/**
 * Creates SVG Marker HTML matching Google Maps Material Design pin aesthetics.
 */
export function createPinHtml(
  color: string,
  isSelected: boolean = false
): string {
  const pinSize = isSelected ? 38 : 32;
  const pinHeight = pinSize + 8;
  const strokeColor = '#ffffff';

  return `
    <div style="position: relative; width: ${pinSize}px; height: ${pinHeight}px; cursor: pointer; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35)); pointer-events: auto; user-select: none;">
      <svg width="${pinSize}" height="${pinHeight}" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: block; pointer-events: none;">
        <path d="M16 0C7.163 0 0 7.163 0 16C0 24.837 16 40 16 40C16 40 32 24.837 32 16C32 7.163 24.837 0 16 0Z" fill="${color}" stroke="${strokeColor}" stroke-width="2"/>
        <circle cx="16" cy="14" r="6" fill="#ffffff"/>
        ${
          isSelected
            ? `<circle cx="16" cy="14" r="3.5" fill="${color}"/>`
            : `<circle cx="16" cy="14" r="2.5" fill="${color}"/>`
        }
      </svg>
      ${
        isSelected
          ? `<div style="position: absolute; inset: -4px; border-radius: 50%; border: 2px dashed ${color}; animation: spin 4s linear infinite; pointer-events: none;"></div>`
          : ''
      }
    </div>
  `;
}

/**
 * Creates SVG Marker HTML for cluster nodes with count indicator and wave pulse.
 */
export function createClusterHtml(count: number): string {
  let bgColor = '#3b82f6'; // 2-9 points (Blue)
  let ringColor = 'rgba(59, 130, 246, 0.4)';
  if (count >= 10 && count < 30) {
    bgColor = '#10b981'; // 10-29 points (Emerald)
    ringColor = 'rgba(16, 185, 129, 0.4)';
  } else if (count >= 30) {
    bgColor = '#8b5cf6'; // 30+ points (Purple)
    ringColor = 'rgba(139, 92, 246, 0.4)';
  }

  const size = count < 10 ? 36 : count < 50 ? 44 : 52;

  return `
    <div style="position: relative; width: ${size}px; height: ${size}px; transform: translate(-50%, -50%); cursor: pointer;">
      <div style="position: absolute; inset: -4px; border-radius: 50%; background: ${ringColor}; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
      <div style="position: relative; width: ${size}px; height: ${size}px; border-radius: 50%; background: ${bgColor}; border: 3px solid #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: #ffffff; font-weight: 700; font-family: ui-sans-serif, system-ui, sans-serif; font-size: ${size * 0.36}px; user-select: none;">
        ${count}
      </div>
    </div>
  `;
}

export const mapService = mockMapService;
