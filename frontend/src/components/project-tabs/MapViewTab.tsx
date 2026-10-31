import React, { useEffect, useRef, useState } from 'react';
import { Project, Submission } from '../../types';
import { submissionService } from '../../services';
import { MapPin, Navigation, Layers, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card, Badge, Button } from '../ui';
import L from 'leaflet';

interface MapViewTabProps {
  project: Project;
}

export const MapViewTab: React.FC<MapViewTabProps> = ({ project }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedSub, setSelectedSub] = useState<Submission | null>(null);

  useEffect(() => {
    submissionService.getSubmissions(project.id).then((data) => {
      setSubmissions(data.filter(s => s.location));
    });
  }, [project.id]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Default center around Gia Lai, Vietnam (13.9833, 108.0000)
      const map = L.map(mapContainerRef.current).setView([13.9833, 108.0000], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Clear previous markers
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Circle) {
        map.removeLayer(layer);
      }
    });

    // Add markers for submissions
    const bounds = L.latLngBounds([]);

    submissions.forEach((sub) => {
      if (!sub.location) return;
      const { latitude, longitude, accuracy } = sub.location;
      bounds.extend([latitude, longitude]);

      // Custom HTML Marker Pin
      const color = sub.validationStatus === 'approved' ? '#10b981' : sub.validationStatus === 'rejected' ? '#ef4444' : '#3b82f6';
      const markerHtml = `
        <div style="background-color: ${color}; width: 28px; height: 28px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 11px;">
          📍
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'custom-leaflet-marker',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([latitude, longitude], { icon: customIcon }).addTo(map);
      marker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4;">
          <strong style="font-size: 13px; color: #0f172a;">${sub.data.household_head || 'Hộ dân'}</strong><br/>
          <span style="color: #64748b;">Trạng thái: <strong>${sub.validationStatus}</strong></span><br/>
          <span>Tọa độ: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}</span><br/>
          <span>Cây trồng: ${Array.isArray(sub.data.crops_cultivated) ? sub.data.crops_cultivated.join(', ') : 'Chưa có'}</span>
        </div>
      `);

      marker.on('click', () => {
        setSelectedSub(sub);
      });
    });

    if (submissions.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [submissions]);

  return (
    <div className="space-y-4">
      {/* Map Control Header */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary-50 rounded-lg text-primary-600">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">Bản đồ Vị trí Khảo sát (PostGIS GIS View)</h3>
            <span className="text-slate-500">
              Đang hiển thị <strong className="text-slate-800">{submissions.length}</strong> điểm tọa độ GPS thu thập tại thực địa.
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span> Đã duyệt
          </span>
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-3 h-3 rounded-full bg-blue-500"></span> Chờ duyệt
          </span>
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-3 h-3 rounded-full bg-rose-500"></span> Bị từ chối
          </span>
        </div>
      </div>

      {/* Main Map Box */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs relative">
        <div ref={mapContainerRef} className="w-full h-[540px]" style={{ height: '540px', width: '100%', minHeight: '540px' }} />

        {/* Selected Point Overlay Card */}
        {selectedSub && (
          <div className="absolute bottom-4 left-4 z-[400] bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-xl border border-slate-200 max-w-xs text-xs space-y-2 animate-fade-in">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
              <div>
                <h4 className="font-bold text-slate-900">{selectedSub.data.household_head || 'Chủ hộ'}</h4>
                <span className="text-slate-500 font-mono text-[11px]">{selectedSub.submissionUuid.substring(0, 18)}...</span>
              </div>
              <button onClick={() => setSelectedSub(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="space-y-1">
              <div>Tuổi: <strong>{selectedSub.data.head_age || '—'}</strong></div>
              <div>Đất canh tác: <strong>{selectedSub.data.farming_area ? `${selectedSub.data.farming_area} m²` : 'Không có'}</strong></div>
              <div>Nguồn nước: <strong>{selectedSub.data.water_source_main || '—'}</strong></div>
              <div className="text-[11px] font-mono text-primary-700 pt-1">
                📍 {selectedSub.location?.latitude.toFixed(5)}, {selectedSub.location?.longitude.toFixed(5)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
