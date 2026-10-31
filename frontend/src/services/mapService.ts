import { MapLayer, Submission, MapBounds } from '../types';
import { mockMapService } from './mock/mockMapService';

export const MAP_LAYERS: Record<MapLayer, {
  id: MapLayer;
  name: string;
  iconName: string;
  url: string;
  subdomains?: string[];
  maxZoom: number;
  attribution: string;
  overlayUrl?: string;
}> = {
  roadmap: {
    id: 'roadmap',
    name: 'Bản đồ (Roadmap)',
    iconName: 'Map',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    subdomains: ['a', 'b', 'c', 'd'],
    maxZoom: 20,
    attribution: '&copy; OpenStreetMap &copy; CARTO (Google Maps Aesthetic)',
  },
  satellite: {
    id: 'satellite',
    name: 'Vệ tinh (Satellite)',
    iconName: 'Globe',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS',
  },
  hybrid: {
    id: 'hybrid',
    name: 'Hỗn hợp (Hybrid)',
    iconName: 'Layers',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png',
    subdomains: ['a', 'b', 'c', 'd'],
    maxZoom: 19,
    attribution: 'Esri & CARTO Hybrid',
  },
  terrain: {
    id: 'terrain',
    name: 'Địa hình (Terrain)',
    iconName: 'Mountain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    subdomains: ['a', 'b', 'c'],
    maxZoom: 17,
    attribution: 'Map data &copy; OpenStreetMap, SRTM | Style &copy; OpenTopoMap',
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
  isSelected: boolean = false,
  badgeText?: string
): string {
  const pinSize = isSelected ? 38 : 32;
  const strokeColor = '#ffffff';

  return `
    <div style="position: relative; width: ${pinSize}px; height: ${pinSize + 8}px; transform: translate(-50%, -100%); cursor: pointer; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35)); transition: transform 0.15s ease;">
      <svg width="${pinSize}" height="${pinSize + 8}" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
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
          ? `<div style="position: absolute; -inset: 4px; border-radius: 50%; border: 2px dashed ${color}; animation: spin 4s linear infinite; pointer-events: none;"></div>`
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
