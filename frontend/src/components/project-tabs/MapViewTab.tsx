import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Project, Submission, MapLayer, GisMetrics } from '../../types';
import { submissionService, mapService } from '../../services';
import { 
  MAP_LAYERS, STATUS_CONFIG, clusterSubmissions, createPinHtml, createClusterHtml 
} from '../../services/mapService';
import { 
  MapPin, Navigation, Layers, CheckCircle2, AlertCircle, Search, 
  Compass, Maximize2, Plus, Minus, Crosshair, 
  Copy, ExternalLink, SlidersHorizontal, RefreshCw, X, 
  Map as MapIcon, Globe, Mountain, ChevronLeft, ChevronRight, Info, Check
} from 'lucide-react';
import { Button } from '../ui';
import L from 'leaflet';

interface MapViewTabProps {
  project: Project;
}

export const MapViewTab: React.FC<MapViewTabProps> = ({ project }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayLayerRef = useRef<L.TileLayer | null>(null);
  const markersGroupRef = useRef<L.FeatureGroup | null>(null);

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [metrics, setMetrics] = useState<GisMetrics>({
    totalCount: 0,
    withGpsCount: 0,
    withoutGpsCount: 0,
    approvedCount: 0,
    pendingCount: 0,
    rejectedCount: 0,
    flaggedCount: 0,
  });

  const [selectedSub, setSelectedSub] = useState<Submission | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'submitted' | 'rejected' | 'flagged'>('all');
  const [activeLayer, setActiveLayer] = useState<MapLayer>('roadmap');
  const [clusteringEnabled, setClusteringEnabled] = useState(true);
  const [currentZoom, setCurrentZoom] = useState(13);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map');
  const [copiedCoord, setCopiedCoord] = useState<string | null>(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showNoGpsModal, setShowNoGpsModal] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Load submissions and GIS metrics
  const loadData = useCallback(() => {
    submissionService.getSubmissions(project.id).then((all) => {
      setSubmissions(all);
    });
    mapService.getGisMetrics(project.id).then((m) => {
      setMetrics(m);
    });
  }, [project.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filter submissions with valid GPS
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      // Must have GPS coordinate
      if (!sub.location || typeof sub.location.latitude !== 'number' || typeof sub.location.longitude !== 'number') {
        return false;
      }

      // Status filter
      if (statusFilter !== 'all' && sub.validationStatus !== statusFilter) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const head = (sub.data.household_head || '').toLowerCase();
        const surveyor = (sub.data.surveyor_name || '').toLowerCase();
        const phone = (sub.data.phone_number || '').toLowerCase();
        const uuid = (sub.submissionUuid || '').toLowerCase();
        const crops = Array.isArray(sub.data.crops_cultivated) ? sub.data.crops_cultivated.join(' ').toLowerCase() : '';
        const match = head.includes(q) || surveyor.includes(q) || phone.includes(q) || uuid.includes(q) || crops.includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [submissions, statusFilter, searchQuery]);

  // Submissions without GPS for metric modal
  const noGpsSubmissions = useMemo(() => {
    return submissions.filter((sub) => !sub.location || typeof sub.location.latitude !== 'number' || typeof sub.location.longitude !== 'number');
  }, [submissions]);

  // Clustered points for current zoom
  const clusteredPoints = useMemo(() => {
    return clusterSubmissions(filteredSubmissions, currentZoom, clusteringEnabled);
  }, [filteredSubmissions, currentZoom, clusteringEnabled]);

  // Copy coordinates to clipboard
  const handleCopyCoords = (lat: number, lng: number) => {
    const text = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    navigator.clipboard.writeText(text);
    setCopiedCoord(text);
    setTimeout(() => setCopiedCoord(null), 2500);
  };

  // Google Maps Directions Link
  const getDirectionsUrl = (lat: number, lng: number) => {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const config = mapService.getProviderConfig();
      const map = L.map(mapContainerRef.current, {
        zoomControl: false, // We use custom Google Maps style controls
        attributionControl: false,
      }).setView(config.defaultCenter, config.defaultZoom);

      // Attribution bottom right
      L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);

      // Initial base layer (Carto Voyager - Google Maps aesthetic)
      const initialLayerDef = MAP_LAYERS[activeLayer];
      const baseLayer = L.tileLayer(initialLayerDef.url, {
        maxZoom: initialLayerDef.maxZoom,
        subdomains: initialLayerDef.subdomains || ['a', 'b', 'c', 'd'],
        attribution: initialLayerDef.attribution,
      }).addTo(map);

      tileLayerRef.current = baseLayer;

      // Feature group for markers
      const markerGroup = L.featureGroup().addTo(map);
      markersGroupRef.current = markerGroup;

      // Zoom listener
      map.on('zoomend', () => {
        setCurrentZoom(map.getZoom());
      });

      mapInstanceRef.current = map;

      // Invalidate size once DOM settles
      setTimeout(() => {
        map.invalidateSize();
      }, 150);
    }

    // ResizeObserver ensures container dimension changes (e.g. tabs, window resize) never result in ocean view
    const ro = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });

    ro.observe(mapContainerRef.current);

    return () => {
      ro.disconnect();
    };
  }, []);

  // Update Tile Layer when activeLayer changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const layerDef = MAP_LAYERS[activeLayer];

    // Remove existing tile layer
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    // Remove existing overlay layer if any
    if (overlayLayerRef.current) {
      map.removeLayer(overlayLayerRef.current);
      overlayLayerRef.current = null;
    }

    // Add new base layer
    const newBaseLayer = L.tileLayer(layerDef.url, {
      maxZoom: layerDef.maxZoom,
      subdomains: layerDef.subdomains || ['a', 'b', 'c', 'd'],
      attribution: layerDef.attribution,
    }).addTo(map);
    tileLayerRef.current = newBaseLayer;

    // Add overlay if hybrid
    if (layerDef.overlayUrl) {
      const overlay = L.tileLayer(layerDef.overlayUrl, {
        maxZoom: layerDef.maxZoom,
        subdomains: layerDef.subdomains || ['a', 'b', 'c', 'd'],
      }).addTo(map);
      overlayLayerRef.current = overlay;
    }
  }, [activeLayer]);

  // Function to fly map to coordinates and select submission
  const focusSubmission = useCallback((sub: Submission) => {
    if (!sub.location || !mapInstanceRef.current) return;
    setSelectedSub(sub);
    const { latitude, longitude } = sub.location;
    mapInstanceRef.current.flyTo([latitude, longitude], 15, {
      animate: true,
      duration: 0.8,
    });
  }, []);

  // Fit bounds to filtered submissions
  const fitAllMarkers = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (filteredSubmissions.length === 0) {
      const config = mapService.getProviderConfig();
      map.setView(config.defaultCenter, config.defaultZoom);
      return;
    }

    const bounds = L.latLngBounds([]);
    filteredSubmissions.forEach((s) => {
      if (s.location) {
        bounds.extend([s.location.latitude, s.location.longitude]);
      }
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
    }
  }, [filteredSubmissions]);

  // Reset to default center
  const resetView = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const config = mapService.getProviderConfig();
    map.flyTo(config.defaultCenter, config.defaultZoom, { duration: 0.8 });
  }, []);

  // Geolocation: My Location
  const locateMe = useCallback(() => {
    if (!navigator.geolocation) {
      alert('Trình duyệt không hỗ trợ định vị Geolocation');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([latitude, longitude], 15);
        }
      },
      (err) => {
        setIsLocating(false);
        alert('Không thể xác định vị trí hiện tại: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  // Render Markers and Clusters
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = markersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    clusteredPoints.forEach((point) => {
      if (point.isCluster) {
        // Render Cluster Badge
        const clusterIcon = L.divIcon({
          html: createClusterHtml(point.count),
          className: 'custom-leaflet-marker',
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });

        const clusterMarker = L.marker([point.latitude, point.longitude], {
          icon: clusterIcon,
        }).addTo(group);

        clusterMarker.on('click', () => {
          // Calculate bounds of submissions in this cluster and zoom in
          const clusterBounds = L.latLngBounds([]);
          point.submissions.forEach((s) => {
            if (s.location) clusterBounds.extend([s.location.latitude, s.location.longitude]);
          });
          map.fitBounds(clusterBounds, { padding: [50, 50], maxZoom: 16 });
        });
      } else {
        // Render Individual Point Pin
        const sub = point.submission;
        if (!sub) return;

        const isSelected = selectedSub?.id === sub.id;
        const statusCfg = STATUS_CONFIG[sub.validationStatus] || STATUS_CONFIG.submitted;
        const pinHtml = createPinHtml(statusCfg.color, isSelected);

        const pinIcon = L.divIcon({
          html: pinHtml,
          className: 'custom-leaflet-marker',
          iconSize: [32, 40],
          iconAnchor: [16, 40],
          popupAnchor: [0, -36],
        });

        const marker = L.marker([point.latitude, point.longitude], {
          icon: pinIcon,
          zIndexOffset: isSelected ? 1000 : 0,
        }).addTo(group);

        // Google Maps Styled Popup Card
        const popupContent = `
          <div style="width: 280px; padding: 14px; font-family: ui-sans-serif, system-ui, sans-serif; color: #1e293b;">
            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
              <div>
                <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: 700; background: ${statusCfg.color}15; color: ${statusCfg.color}; border: 1px solid ${statusCfg.color}40;">
                  ${statusCfg.label}
                </span>
                <h4 style="margin: 4px 0 0 0; font-size: 14px; font-weight: 700; color: #0f172a; line-height: 1.3;">
                  ${sub.data.household_head || 'Hộ dân khảo sát'}
                </h4>
              </div>
            </div>

            <div style="font-size: 11px; color: #64748b; line-height: 1.5; margin-bottom: 12px; background: #f8fafc; padding: 8px 10px; border-radius: 8px; border: 1px solid #e2e8f0;">
              <div><strong>ĐTV:</strong> ${sub.data.surveyor_name || 'Nguyễn Văn An'} &bull; ${new Date(sub.submittedAt).toLocaleDateString('vi-VN')}</div>
              <div><strong>Cây trồng:</strong> ${Array.isArray(sub.data.crops_cultivated) ? sub.data.crops_cultivated.join(', ') : 'Cà phê, Tiêu'}</div>
              <div><strong>Nguồn nước:</strong> ${sub.data.water_source_main || 'Giếng khoan / Suối'}</div>
              <div style="margin-top: 4px; font-family: ui-monospace, monospace; color: #0284c7; font-weight: 600;">
                📍 ${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)} ${sub.location?.accuracy ? `(±${sub.location.accuracy}m)` : ''}
              </div>
            </div>

            <div style="display: flex; gap: 6px;">
              <a href="${getDirectionsUrl(point.latitude, point.longitude)}" target="_blank" rel="noopener noreferrer" style="flex: 1; text-align: center; background: #1a73e8; color: #ffffff; text-decoration: none; padding: 6px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                🧭 Chỉ đường (Google Maps)
              </a>
              <button id="copy-coord-btn-${sub.id}" style="background: #ffffff; border: 1px solid #cbd5e1; color: #334155; padding: 6px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer;">
                📋 Sao chép
              </button>
            </div>
          </div>
        `;

        marker.bindPopup(popupContent, {
          className: 'google-maps-popup',
          closeButton: true,
          maxWidth: 320,
        });

        marker.on('popupopen', () => {
          setSelectedSub(sub);
          const copyBtn = document.getElementById(`copy-coord-btn-${sub.id}`);
          if (copyBtn) {
            copyBtn.onclick = () => handleCopyCoords(point.latitude, point.longitude);
          }
        });

        marker.on('click', () => {
          setSelectedSub(sub);
        });

        if (isSelected) {
          marker.openPopup();
        }
      }
    });

    // Auto fit bounds on initial load if not already moved
    if (filteredSubmissions.length > 0 && currentZoom === 13) {
      fitAllMarkers();
    }
  }, [clusteredPoints, selectedSub, filteredSubmissions.length]);

  return (
    <div className="space-y-4">
      {/* 1. TOP KPI METRIC RIBBON */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Tổng điểm GPS</span>
            <span className="text-xl font-bold text-slate-900">{metrics.withGpsCount}</span>
            <span className="text-[10px] text-slate-400 block">/ {metrics.totalCount} bản ghi</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider block">Đã phê duyệt</span>
            <span className="text-xl font-bold text-emerald-600">{metrics.approvedCount}</span>
            <span className="text-[10px] text-emerald-600/70 block">Dữ liệu chuẩn hóa</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider block">Chờ duyệt / Gửi mới</span>
            <span className="text-xl font-bold text-blue-600">{metrics.pendingCount}</span>
            <span className="text-[10px] text-blue-600/70 block">Đang thẩm tra</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <RefreshCw className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-rose-600 uppercase tracking-wider block">Bị từ chối</span>
            <span className="text-xl font-bold text-rose-600">{metrics.rejectedCount}</span>
            <span className="text-[10px] text-rose-600/70 block">Sai lệch thực địa</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div 
          onClick={() => setShowNoGpsModal(true)}
          className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between cursor-pointer hover:border-slate-300 hover:bg-slate-50/50 transition group"
        >
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Chưa có GPS</span>
            <span className="text-xl font-bold text-slate-700">{metrics.withoutGpsCount}</span>
            <span className="text-[10px] text-primary-600 group-hover:underline block">Bấm để xem danh sách &rarr;</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-500 group-hover:bg-primary-50 group-hover:text-primary-600 transition flex items-center justify-center">
            <Info className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. MAP CONTROLS HEADER BAR */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 hidden sm:flex items-center gap-1.5 font-medium transition"
            title={sidebarCollapsed ? 'Mở danh sách điểm' : 'Thu gọn danh sách'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{sidebarCollapsed ? 'Mở danh sách' : 'Thu gọn'}</span>
          </button>

          {/* Mobile switcher */}
          <div className="sm:hidden flex items-center bg-slate-100 p-0.5 rounded-lg">
            <button
              onClick={() => setMobileTab('map')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${mobileTab === 'map' ? 'bg-white shadow-xs text-primary-700' : 'text-slate-600'}`}
            >
              Bản đồ
            </button>
            <button
              onClick={() => setMobileTab('list')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${mobileTab === 'list' ? 'bg-white shadow-xs text-primary-700' : 'text-slate-600'}`}
            >
              Danh sách ({filteredSubmissions.length})
            </button>
          </div>

          <div className="flex items-center gap-2 pl-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="font-semibold text-slate-700">
              Khu vực khảo sát: <strong className="text-slate-900">Gia Lai, Tây Nguyên</strong>
            </span>
          </div>
        </div>

        {/* Legend pills & Provider Badge */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px]">
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Đã duyệt
            </span>
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Chờ duyệt
            </span>
            <span className="flex items-center gap-1 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Từ chối
            </span>
          </div>

          {/* Provider Badge */}
          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-primary-50 hover:bg-primary-100 border border-primary-200 text-primary-700 rounded-lg text-[11px] font-semibold transition"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Nguồn: Google Maps Style (CARTO)</span>
            <SlidersHorizontal className="w-3 h-3 ml-0.5 text-primary-500" />
          </button>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE: 2 COLUMNS (SIDEBAR + GOOGLE MAPS CANVAS) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs flex flex-col sm:flex-row relative min-h-[640px]">
        {/* LEFT SIDEBAR: SEARCH, FILTERS & SUBMISSION LIST */}
        <div 
          className={`border-b sm:border-b-0 sm:border-r border-slate-200 flex flex-col bg-slate-50/50 transition-all duration-300 z-20 ${
            sidebarCollapsed ? 'sm:w-0 sm:overflow-hidden sm:border-r-0' : 'sm:w-80 lg:w-96'
          } ${mobileTab === 'list' ? 'w-full block' : 'hidden sm:flex'}`}
        >
          {/* Search bar */}
          <div className="p-3 border-b border-slate-200 bg-white space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Tìm hộ dân, ĐTV, số ĐT, tọa độ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-slate-50/50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', label: 'Tất cả', count: filteredSubmissions.length },
                  { id: 'approved', label: 'Đã duyệt', count: metrics.approvedCount },
                  { id: 'submitted', label: 'Chờ duyệt', count: metrics.pendingCount },
                  { id: 'rejected', label: 'Từ chối', count: metrics.rejectedCount },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition ${
                    statusFilter === f.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          </div>

          {/* Submissions count summary */}
          <div className="px-3 py-2 bg-slate-100/70 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>Hiển thị <strong>{filteredSubmissions.length}</strong> điểm tọa độ</span>
            {filteredSubmissions.length > 0 && (
              <button
                onClick={fitAllMarkers}
                className="text-primary-600 hover:underline font-semibold flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" /> Thu phóng tất cả
              </button>
            )}
          </div>

          {/* Submission list */}
          <div className="flex-1 overflow-y-auto max-h-[520px] p-2 space-y-2">
            {filteredSubmissions.length === 0 ? (
              <div className="text-center py-10 px-4 text-xs text-slate-500 space-y-2">
                <MapPin className="w-8 h-8 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-700">Không tìm thấy điểm tọa độ phù hợp</p>
                <p className="text-[11px]">Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc.</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-primary-600 text-xs font-semibold hover:bg-slate-50 shadow-xs"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              filteredSubmissions.map((sub) => {
                const isSelected = selectedSub?.id === sub.id;
                const statusCfg = STATUS_CONFIG[sub.validationStatus] || STATUS_CONFIG.submitted;
                return (
                  <div
                    key={sub.id}
                    onClick={() => {
                      focusSubmission(sub);
                      if (window.innerWidth < 640) setMobileTab('map');
                    }}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition relative ${
                      isSelected
                        ? 'bg-primary-50/60 border-primary-300 shadow-sm ring-1 ring-primary-400'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="font-bold text-slate-900 truncate">
                        {sub.data.household_head || 'Hộ dân khảo sát'}
                      </h4>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          sub.validationStatus === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : sub.validationStatus === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {statusCfg.label}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 space-y-0.5 mb-2">
                      <div className="truncate">
                        ĐTV: <strong>{sub.data.surveyor_name || 'Nguyễn Văn An'}</strong>
                        {sub.data.phone_number && ` • ${sub.data.phone_number}`}
                      </div>
                      <div>
                        Cây trồng:{' '}
                        {Array.isArray(sub.data.crops_cultivated)
                          ? sub.data.crops_cultivated.join(', ')
                          : 'Cà phê, Tiêu'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-100 font-mono text-slate-600">
                      <span className="flex items-center gap-1 text-primary-700 font-semibold">
                        📍 {sub.location?.latitude.toFixed(4)}, {sub.location?.longitude.toFixed(4)}
                      </span>
                      {sub.location?.accuracy && (
                        <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                          ±{sub.location.accuracy}m
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT MAP CANVAS */}
        <div className={`flex-1 relative min-h-[580px] h-[640px] ${mobileTab === 'map' ? 'block' : 'hidden sm:block'}`}>
          <div ref={mapContainerRef} className="w-full h-full" style={{ height: '640px', width: '100%' }} />

          {/* FLOATING TOP-RIGHT: GOOGLE MAPS STYLE MAP TYPE SWITCHER */}
          <div className="absolute top-3 right-3 z-[400] flex items-center gap-1 bg-white/95 backdrop-blur-sm p-1 rounded-xl shadow-md border border-slate-200 text-xs">
            {(
              [
                { id: 'roadmap', label: 'Bản đồ', icon: MapIcon },
                { id: 'satellite', label: 'Vệ tinh', icon: Globe },
                { id: 'hybrid', label: 'Hỗn hợp', icon: Layers },
                { id: 'terrain', label: 'Địa hình', icon: Mountain },
              ] as const
            ).map((layer) => {
              const Icon = layer.icon;
              const isActive = activeLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  onClick={() => setActiveLayer(layer.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition ${
                    isActive
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  title={layer.label}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{layer.label}</span>
                </button>
              );
            })}

            <div className="w-[1px] h-5 bg-slate-200 mx-0.5"></div>

            {/* Clustering toggle */}
            <button
              onClick={() => setClusteringEnabled(!clusteringEnabled)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium transition ${
                clusteringEnabled
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
              title="Bật/Tắt gom cụm điểm khảo sát"
            >
              <span>Cụm: {clusteringEnabled ? 'BẬT' : 'TẮT'}</span>
            </button>
          </div>

          {/* FLOATING BOTTOM-RIGHT: GOOGLE MAPS NAVIGATION CONTROLS */}
          <div className="absolute bottom-6 right-3 z-[400] flex flex-col gap-2">
            {/* Geolocation Button */}
            <button
              onClick={locateMe}
              className={`w-9 h-9 rounded-lg bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:text-primary-600 transition ${
                isLocating ? 'animate-pulse text-primary-600' : ''
              }`}
              title="Vị trí của tôi"
            >
              <Crosshair className="w-4 h-4" />
            </button>

            {/* Fit Bounds */}
            <button
              onClick={fitAllMarkers}
              className="w-9 h-9 rounded-lg bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:text-primary-600 transition"
              title="Thu phóng toàn bộ điểm (Fit Bounds)"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {/* Reset View */}
            <button
              onClick={resetView}
              className="w-9 h-9 rounded-lg bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:text-primary-600 transition"
              title="Về tâm khảo sát Gia Lai"
            >
              <Compass className="w-4 h-4" />
            </button>

            {/* Zoom In & Zoom Out Group */}
            <div className="bg-white rounded-lg shadow-md border border-slate-200 overflow-hidden flex flex-col">
              <button
                onClick={() => mapInstanceRef.current?.zoomIn()}
                className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 border-b border-slate-100 transition"
                title="Phóng to (+)"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                onClick={() => mapInstanceRef.current?.zoomOut()}
                className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition"
                title="Thu nhỏ (-)"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* FLOATING BOTTOM-LEFT: SELECTED SUBMISSION CARD OVERLAY (GOOGLE MAPS INFO CARD) */}
          {selectedSub && selectedSub.location && (
            <div className="absolute bottom-6 left-3 z-[400] max-w-sm w-full bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-slate-200 text-xs space-y-3 animate-fade-in">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        selectedSub.validationStatus === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : selectedSub.validationStatus === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {STATUS_CONFIG[selectedSub.validationStatus]?.label || 'Chờ duyệt'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {selectedSub.submissionUuid.substring(0, 8)}...
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 leading-tight">
                    {selectedSub.data.household_head || 'Hộ dân khảo sát'}
                  </h4>
                </div>
                <button
                  onClick={() => setSelectedSub(null)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                <div>
                  <span className="text-slate-400 block text-[10px]">ĐIỀU TRA VIÊN</span>
                  <strong className="text-slate-800">{selectedSub.data.surveyor_name || 'Nguyễn Văn An'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">NGÀY THỰC HIỆN</span>
                  <strong className="text-slate-800">{new Date(selectedSub.submittedAt).toLocaleDateString('vi-VN')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">DIỆN TÍCH CANH TÁC</span>
                  <strong className="text-slate-800">
                    {selectedSub.data.farming_area ? `${selectedSub.data.farming_area} m²` : 'Không có'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">NGUỒN NƯỚC</span>
                  <strong className="text-slate-800">{selectedSub.data.water_source_main || '—'}</strong>
                </div>
              </div>

              {/* Coordinates bar */}
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 flex items-center justify-between font-mono text-[11px] text-primary-700">
                <span className="flex items-center gap-1 font-semibold">
                  📍 {selectedSub.location.latitude.toFixed(6)}, {selectedSub.location.longitude.toFixed(6)}
                </span>
                <button
                  onClick={() => handleCopyCoords(selectedSub.location!.latitude, selectedSub.location!.longitude)}
                  className="px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-700 hover:bg-slate-100 flex items-center gap-1 text-[10px] font-sans font-medium"
                >
                  {copiedCoord ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCoord ? 'Đã chép' : 'Chép'}</span>
                </button>
              </div>

              {/* Actions CTA */}
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={getDirectionsUrl(selectedSub.location.latitude, selectedSub.location.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-1.5 px-3 bg-[#1a73e8] hover:bg-[#1557b0] text-white rounded-lg font-semibold text-center flex items-center justify-center gap-1.5 shadow-sm transition"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Chỉ đường (Google Maps)</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
                <button
                  onClick={() => focusSubmission(selectedSub)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  title="Căn giữa điểm này"
                >
                  <Crosshair className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. GOOGLE MAPS PLATFORM CONFIGURATION MODAL */}
      {showConfigModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scale-in">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Cấu hình Google Maps Platform</h3>
                  <p className="text-xs text-slate-500">Kiến trúc Dual Provider: Google Maps & CARTO Voyager</p>
                </div>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-emerald-900 block">Chế độ Google Maps Style (CARTO Voyager Fallback) đang hoạt động</strong>
                  <span>Hệ thống hiển thị chuẩn Google Maps với đường sá rõ nét, phân loại màu sắc tự nhiên, font chữ chuẩn GIS và độ tương phản cao mà không lo phát sinh chi phí API.</span>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <h5 className="font-bold text-slate-800">Cách kết nối Google Maps Platform API Key:</h5>
                <ol className="list-decimal list-inside space-y-1 pl-1 text-[11px] text-slate-500">
                  <li>Tạo API Key tại <strong>Google Cloud Console &rarr; Maps JavaScript API</strong>.</li>
                  <li>Thêm vào file môi trường <code className="bg-slate-100 px-1 py-0.5 rounded text-primary-700">.env</code>:</li>
                </ol>
                <pre className="p-2.5 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] overflow-x-auto">
{`VITE_GOOGLE_MAPS_API_KEY=AIzaSy...
VITE_GOOGLE_MAPS_MAP_ID=munashi_gis_map_2026`}
                </pre>
                <p className="text-[11px] text-slate-500">
                  Khi phát hiện <code className="bg-slate-100 px-1 rounded">VITE_GOOGLE_MAPS_API_KEY</code> hợp lệ, Munashi Toolbox sẽ tự động kích hoạt engine Google Maps Native và Advanced Markers.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button variant="primary" size="sm" onClick={() => setShowConfigModal(false)}>
                Đã hiểu
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODAL: SUBMISSIONS WITHOUT GPS */}
      {showNoGpsModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scale-in">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Bản ghi chưa có tọa độ GPS ({noGpsSubmissions.length})</h3>
                  <p className="text-xs text-slate-500">Các phiếu phỏng vấn thực hiện tại văn phòng hoặc chưa bật định vị</p>
                </div>
              </div>
              <button
                onClick={() => setShowNoGpsModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {noGpsSubmissions.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-500">100% bản ghi đều đã có tọa độ GPS thực địa.</p>
              ) : (
                noGpsSubmissions.map((sub) => (
                  <div key={sub.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-slate-900">{sub.data.household_head || 'Hộ dân'}</strong>
                      <span className="text-[10px] font-mono text-slate-500">{sub.submissionUuid.substring(0, 14)}...</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ĐTV: {sub.data.surveyor_name || '—'} &bull; {new Date(sub.submittedAt).toLocaleDateString('vi-VN')}
                    </div>
                    <div className="text-[11px] text-slate-600 italic">
                      Ghi chú: {sub.data.notes || 'Không có ghi chú'}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setShowNoGpsModal(false)}>
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
