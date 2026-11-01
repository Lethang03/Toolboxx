import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { ExternalLink, Navigation, Compass } from 'lucide-react';
import { createPinHtml } from '../../services/mapService';

interface GpsMapPreviewProps {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export const GpsMapPreview: React.FC<GpsMapPreviewProps> = ({ latitude, longitude, accuracy }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  // Initialize Map Once
  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        zoomControl: false,
        attributionControl: false,
        fadeAnimation: true,
        markerZoomAnimation: true,
      }).setView([latitude, longitude], 16);

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      // Create Custom Pin Icon
      const pinHtml = createPinHtml('#10b981', true);
      const pinIcon = L.divIcon({
        html: pinHtml,
        className: 'custom-leaflet-marker leaflet-pin-no-lag',
        iconSize: [38, 46],
        iconAnchor: [19, 46],
      });

      // Add Marker
      const marker = L.marker([latitude, longitude], {
        icon: pinIcon,
        zIndexOffset: 1000,
      }).addTo(map);
      markerRef.current = marker;

      // Add Accuracy Circle if provided
      if (accuracy && accuracy > 0) {
        const circle = L.circle([latitude, longitude], {
          radius: accuracy,
          color: '#10b981',
          weight: 1.5,
          fillColor: '#10b981',
          fillOpacity: 0.12,
        }).addTo(map);
        circleRef.current = circle;
      }

      mapRef.current = map;

      // Invalidate size once rendered
      setTimeout(() => {
        map.invalidateSize();
      }, 150);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
      }
    };
  }, []);

  // Update marker and circle coordinates without resetting zoom or jumping
  useEffect(() => {
    if (!mapRef.current) return;

    const latLng: [number, number] = [latitude, longitude];

    if (markerRef.current) {
      markerRef.current.setLatLng(latLng);
    }

    if (circleRef.current) {
      circleRef.current.setLatLng(latLng);
      if (accuracy && accuracy > 0) {
        circleRef.current.setRadius(accuracy);
      }
    } else if (accuracy && accuracy > 0) {
      circleRef.current = L.circle(latLng, {
        radius: accuracy,
        color: '#10b981',
        weight: 1.5,
        fillColor: '#10b981',
        fillOpacity: 0.12,
      }).addTo(mapRef.current);
    }
  }, [latitude, longitude, accuracy]);

  const handleCenter = () => {
    if (mapRef.current) {
      mapRef.current.setView([latitude, longitude], 16, { animate: true });
    }
  };

  const googleMapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

  return (
    <div className="space-y-2 pt-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 text-primary-600" />
          <span>Vị trí trên bản đồ thực địa</span>
        </span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-600 hover:text-primary-800 text-[11px] font-semibold flex items-center gap-1"
        >
          <span>Mở Google Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-xs h-48 w-full bg-slate-100">
        <div ref={containerRef} className="w-full h-full" style={{ height: '192px', width: '100%' }} />
        <button
          type="button"
          onClick={handleCenter}
          className="absolute bottom-2 right-2 z-[400] bg-white/95 backdrop-blur-xs p-1.5 rounded-lg shadow-sm border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold flex items-center gap-1"
          title="Tâm lại vị trí"
        >
          <Compass className="w-3.5 h-3.5 text-primary-600" />
          <span>Căn giữa</span>
        </button>
      </div>
    </div>
  );
};
