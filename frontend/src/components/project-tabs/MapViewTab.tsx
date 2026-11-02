import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Project, Submission, MapLayer, GisMetrics, FormSchema } from '../../types';
import { submissionService, mapService, formService } from '../../services';
import { 
  MAP_LAYERS, STATUS_CONFIG, clusterSubmissions, createPinHtml, createClusterHtml,
  calculateDynamicBounds, calculateCentroid, getDirectionsUrl,
  getSubmissionTitle, getSubmissionSurveyor, getDynamicSummaryFields, escapeHtml
} from '../../services/mapService';
import { 
  MapPin, Navigation, Layers, CheckCircle2, AlertCircle, Search, 
  Compass, Maximize2, Plus, Minus, Crosshair, 
  Copy, ExternalLink, SlidersHorizontal, RefreshCw, X, 
  Map as MapIcon, Globe, ChevronLeft, ChevronRight, Info, Check,
  Sun, MapPinOff
} from 'lucide-react';
import { Button } from '../ui';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapViewTabProps {
  project: Project;
  schema?: FormSchema | null;
}

export const MapViewTab: React.FC<MapViewTabProps> = ({ project, schema: propSchema }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const activePopupRef = useRef<maplibregl.Popup | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const [schema, setSchema] = useState<FormSchema | null>(propSchema || null);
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
  const [mapReady, setMapReady] = useState(false);

  // Load submissions, GIS metrics, and form schema
  const loadData = useCallback(() => {
    submissionService.getSubmissions(project.id, { pageSize: 500 }).then((all) => {
      setSubmissions(all);
    });
    mapService.getGisMetrics(project.id).then((m) => {
      setMetrics(m);
    });
    if (!propSchema) {
      formService.getSchema(project.id).then((s) => {
        setSchema(s);
      }).catch(() => {});
    }
  }, [project.id, propSchema]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (propSchema) setSchema(propSchema);
  }, [propSchema]);

  // Filter submissions with valid GPS
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      // Must have GPS coordinate
      if (!sub.location || typeof sub.location.latitude !== 'number' || typeof sub.location.longitude !== 'number') {
        return false;
      }
      if (isNaN(sub.location.latitude) || isNaN(sub.location.longitude)) {
        return false;
      }

      // Status filter
      if (statusFilter !== 'all' && sub.validationStatus !== statusFilter) {
        return false;
      }

      // Dynamic search query filter across UUID, submitter, and all answers
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const uuidMatch = (sub.submissionUuid || sub.id || '').toLowerCase().includes(q);
        const submitter = sub.submittedBy as any;
        const submitterMatch = (
          submitter?.fullName ||
          submitter?.full_name ||
          submitter?.email ||
          ''
        ).toLowerCase().includes(q);

        const answersMatch = Object.values(sub.data || {}).some((val) => {
          if (val === null || val === undefined) return false;
          if (typeof val === 'string' || typeof val === 'number') {
            return String(val).toLowerCase().includes(q);
          }
          if (Array.isArray(val)) {
            return val.some((v) => String(v).toLowerCase().includes(q));
          }
          return false;
        });

        if (!uuidMatch && !submitterMatch && !answersMatch) return false;
      }

      return true;
    });
  }, [submissions, statusFilter, searchQuery]);

  // Submissions without GPS for metric modal
  const noGpsSubmissions = useMemo(() => {
    return submissions.filter((sub) => !sub.location || typeof sub.location.latitude !== 'number' || typeof sub.location.longitude !== 'number');
  }, [submissions]);

  // Dynamic centroid and bounds of project
  const projectCentroid = useMemo(() => {
    return calculateCentroid(submissions);
  }, [submissions]);

  // Clustered points for current zoom
  const clusteredPoints = useMemo(() => {
    return clusterSubmissions(filteredSubmissions, currentZoom, clusteringEnabled);
  }, [filteredSubmissions, currentZoom, clusteringEnabled]);

  // Copy coordinates to clipboard
  const handleCopyCoords = useCallback((lat: number, lng: number) => {
    const text = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    navigator.clipboard.writeText(text);
    setCopiedCoord(text);
    setTimeout(() => setCopiedCoord(null), 2500);
  }, []);

  // Helper to close any currently active popup
  const closeActivePopup = useCallback(() => {
    if (activePopupRef.current) {
      activePopupRef.current.remove();
      activePopupRef.current = null;
    }
  }, []);

  // Open single popup for selected submission (ensuring only 1 popup exists)
  const openSinglePopup = useCallback((sub: Submission) => {
    const map = mapInstanceRef.current;
    if (!map || !sub.location) return;

    // 1. Close existing active popup first to prevent overlapping popups
    closeActivePopup();

    const { latitude, longitude } = sub.location;
    const statusCfg = STATUS_CONFIG[sub.validationStatus] || STATUS_CONFIG.submitted;
    const isMobile = window.innerWidth < 768;

    // On mobile viewports (< 768px), we use the bottom sheet instead of crowding the map
    if (isMobile) {
      setSelectedSub(sub);
      return;
    }

    const title = getSubmissionTitle(sub, schema?.questions);
    const surveyor = getSubmissionSurveyor(sub);
    const dynamicFields = getDynamicSummaryFields(sub, schema, 4);
    const dateStr = new Date(sub.submittedAt).toLocaleDateString('vi-VN');

    // Google Maps Styled Single Popup Card for Desktop
    const popupContainer = document.createElement('div');
    popupContainer.className = 'google-maps-popup-card';
    popupContainer.style.width = '310px';
    popupContainer.style.padding = '12px 14px';
    popupContainer.style.fontFamily = 'ui-sans-serif, system-ui, sans-serif';
    popupContainer.style.color = '#1e293b';

    popupContainer.innerHTML = `
      <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
        <div style="overflow: hidden; max-width: 270px;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: 700; background: ${statusCfg.color}18; color: ${statusCfg.color}; border: 1px solid ${statusCfg.color}40;">
            ${statusCfg.label}
          </span>
          <h4 style="margin: 4px 0 0 0; font-size: 13px; font-weight: 700; color: #0f172a; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(title)}">
            ${escapeHtml(title)}
          </h4>
        </div>
      </div>

      <div style="font-size: 11px; color: #475569; line-height: 1.6; margin-bottom: 12px; background: #f8fafc; padding: 9px 11px; border-radius: 8px; border: 1px solid #e2e8f0;">
        <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"><strong style="color: #334155;">ĐTV:</strong> ${escapeHtml(surveyor)} &bull; ${dateStr}</div>
        ${dynamicFields.map(f => `<div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"><strong style="color: #334155;">${escapeHtml(f.label)}:</strong> <span style="color: #0f172a;">${escapeHtml(f.value)}</span></div>`).join('')}
        <div style="margin-top: 5px; font-family: ui-monospace, monospace; color: #0284c7; font-weight: 600; font-size: 10.5px;">
          📍 ${latitude.toFixed(5)}, ${longitude.toFixed(5)} ${sub.location?.accuracy ? `(±${sub.location.accuracy}m)` : ''}
        </div>
      </div>

      <div style="display: flex; gap: 6px;">
        <a href="${getDirectionsUrl(latitude, longitude)}" target="_blank" rel="noopener noreferrer" style="flex: 1; text-align: center; background: #1a73e8; color: #ffffff; text-decoration: none; padding: 6px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
          🧭 Chỉ đường
        </a>
        <button id="single-copy-coord-btn" style="background: #ffffff; border: 1px solid #cbd5e1; color: #334155; padding: 6px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer;">
          📋 Sao chép
        </button>
        <button id="single-detail-view-btn" style="background: #f1f5f9; border: 1px solid #cbd5e1; color: #0f172a; padding: 6px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer;">
          🔍 Chi tiết
        </button>
      </div>
    `;

    const copyBtn = popupContainer.querySelector('#single-copy-coord-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        handleCopyCoords(latitude, longitude);
        copyBtn.textContent = '✓ Đã chép';
        setTimeout(() => {
          copyBtn.textContent = '📋 Sao chép';
        }, 2000);
      });
    }

    const detailBtn = popupContainer.querySelector('#single-detail-view-btn');
    if (detailBtn) {
      detailBtn.addEventListener('click', () => {
        setSelectedSub(sub);
      });
    }

    const popup = new maplibregl.Popup({
      closeButton: true,
      closeOnClick: true,
      offset: [0, -36],
      maxWidth: '340px',
      className: 'munashi-clean-popup',
    })
      .setLngLat([longitude, latitude])
      .setDOMContent(popupContainer)
      .addTo(map);

    popup.on('close', () => {
      activePopupRef.current = null;
    });

    activePopupRef.current = popup;
    setSelectedSub(sub);
  }, [closeActivePopup, handleCopyCoords, schema]);

  // Function to fly map to coordinates and open single popup
  const focusSubmission = useCallback((sub: Submission) => {
    if (!sub.location || !mapInstanceRef.current) return;
    const { latitude, longitude } = sub.location;
    mapInstanceRef.current.flyTo({
      center: [longitude, latitude],
      zoom: Math.max(mapInstanceRef.current.getZoom(), 15),
      duration: 800,
    });
    openSinglePopup(sub);
  }, [openSinglePopup]);

  // Fit bounds to filtered submissions
  const fitAllMarkers = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (filteredSubmissions.length === 0) {
      map.flyTo({ center: [projectCentroid[1], projectCentroid[0]], zoom: 12, duration: 800 });
      return;
    }

    const bounds = new maplibregl.LngLatBounds();
    filteredSubmissions.forEach((s) => {
      if (s.location) {
        bounds.extend([s.location.longitude, s.location.latitude]);
      }
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 60, maxZoom: 16, duration: 800 });
    }
  }, [filteredSubmissions, projectCentroid]);

  // Reset to project centroid
  const resetView = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo({
      center: [projectCentroid[1], projectCentroid[0]],
      zoom: filteredSubmissions.length > 0 ? 13 : 6,
      duration: 800,
    });
  }, [filteredSubmissions.length, projectCentroid]);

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
          mapInstanceRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 15,
            duration: 800,
          });
        }
      },
      (err) => {
        setIsLocating(false);
        alert('Không thể xác định vị trí hiện tại: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  // Initialize MapLibre GL JS Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const initialDef = MAP_LAYERS[activeLayer];
    const initialStyle = initialDef.styleUrl || initialDef.styleObject;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: initialStyle,
      center: [projectCentroid[1], projectCentroid[0]],
      zoom: 13,
      attributionControl: false,
    });

    // Add Attribution Control bottom-right (legal OpenFreeMap / OSM / Esri attribution)
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: 'Munashi GIS &bull; OpenFreeMap &bull; Esri',
      }),
      'bottom-right'
    );

    mapInstanceRef.current = map;
    setMapReady(true);

    map.on('load', () => {
      map.resize();
    });

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    // Clicking anywhere on map background closes active popup and deselects
    map.on('click', (e) => {
      const target = e.originalEvent.target as HTMLElement;
      if (!target.closest('.custom-maplibre-marker') && !target.closest('.maplibregl-popup')) {
        closeActivePopup();
        setSelectedSub(null);
      }
    });

    // ResizeObserver ensures container dimension changes (e.g. tabs, window resize) never cause blank canvas
    const ro = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.resize();
      }
    });
    ro.observe(mapContainerRef.current);

    return () => {
      ro.disconnect();
      closeActivePopup();
      map.remove();
      mapInstanceRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Update style when activeLayer changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const layerDef = MAP_LAYERS[activeLayer];
    const newStyle = layerDef.styleUrl || layerDef.styleObject;
    if (newStyle) {
      map.setStyle(newStyle);
    }
  }, [activeLayer]);

  // Render Markers and Clusters on the MapLibre instance
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    // 1. Remove all old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // 2. Render new clustered markers
    clusteredPoints.forEach((point) => {
      if (point.isCluster) {
        // Render Cluster Badge
        const el = document.createElement('div');
        el.className = 'custom-maplibre-marker custom-cluster-marker';
        el.innerHTML = createClusterHtml(point.count);
        el.style.cursor = 'pointer';

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          closeActivePopup();
          // Zoom into cluster bounds
          const bounds = new maplibregl.LngLatBounds();
          point.submissions.forEach((s) => {
            if (s.location) bounds.extend([s.location.longitude, s.location.latitude]);
          });
          map.fitBounds(bounds, { padding: 50, maxZoom: 16, duration: 600 });
        });

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([point.longitude, point.latitude])
          .addTo(map);

        markersRef.current.push(marker);
      } else {
        // Render Individual Point Pin
        const sub = point.submission;
        if (!sub) return;

        const isSelected = selectedSub?.id === sub.id;
        const statusCfg = STATUS_CONFIG[sub.validationStatus] || STATUS_CONFIG.submitted;
        const el = document.createElement('div');
        el.className = 'custom-maplibre-marker custom-pin-marker';
        el.innerHTML = createPinHtml(statusCfg.color, isSelected);
        el.style.cursor = 'pointer';

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          openSinglePopup(sub);
        });

        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([point.longitude, point.latitude])
          .addTo(map);

        markersRef.current.push(marker);
      }
    });

    // Auto fit bounds on initial load if we have submissions
    if (filteredSubmissions.length > 0 && currentZoom === 13) {
      fitAllMarkers();
    }
  }, [clusteredPoints, selectedSub?.id, filteredSubmissions.length, mapReady, closeActivePopup, openSinglePopup, fitAllMarkers]);

  // Derived survey area description
  const areaDescription = useMemo(() => {
    if (filteredSubmissions.length === 0) return 'Chưa có tọa độ GPS';
    const lat = projectCentroid[0];
    const lng = projectCentroid[1];
    return `${lat.toFixed(4)}°B, ${lng.toFixed(4)}°Đ (${filteredSubmissions.length} điểm GPS)`;
  }, [filteredSubmissions.length, projectCentroid]);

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
            <div className={`w-2 h-2 rounded-full ${filteredSubmissions.length > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></div>
            <span className="font-semibold text-slate-700">
              Khu vực khảo sát: <strong className="text-slate-900">{areaDescription}</strong>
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

          {/* Provider Badge: OpenFreeMap + MapLibre GL */}
          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-[11px] font-semibold transition"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Bản đồ: OpenFreeMap &bull; 0₫ Keyless</span>
            <SlidersHorizontal className="w-3 h-3 ml-0.5 text-emerald-600" />
          </button>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE: 2 COLUMNS (SIDEBAR + MAPLIBRE GL CANVAS) */}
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
                <MapPinOff className="w-8 h-8 mx-auto text-slate-300" />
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
                const title = getSubmissionTitle(sub, schema?.questions);
                const surveyor = getSubmissionSurveyor(sub);
                const dynamicFields = getDynamicSummaryFields(sub, schema, 2);

                return (
                  <div
                    key={sub.id}
                    data-testid={`sub-item-${sub.id}`}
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
                      <h4 className="font-bold text-slate-900 truncate" title={title}>
                        {title}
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
                        ĐTV: <strong className="text-slate-700">{surveyor}</strong> &bull; {new Date(sub.submittedAt).toLocaleDateString('vi-VN')}
                      </div>
                      {dynamicFields.map((f) => (
                        <div key={f.name} className="truncate">
                          <span className="text-slate-400">{f.label}:</span>{' '}
                          <strong className="text-slate-700">{f.value}</strong>
                        </div>
                      ))}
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

          {/* EMPTY STATE OVERLAY (When project has zero GPS points) */}
          {filteredSubmissions.length === 0 && (
            <div className="absolute inset-0 pointer-events-none z-[300] flex items-center justify-center p-6">
              <div className="bg-white/95 backdrop-blur-md p-6 rounded-2xl shadow-xl border border-slate-200 max-w-md w-full text-center space-y-3 pointer-events-auto">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
                  <MapPinOff className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Chưa có dữ liệu vị trí GPS thực địa</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Dự án <strong>"{project.title}"</strong> hiện có {metrics.totalCount} bản ghi nhưng chưa có phiếu nào chứa tọa độ GPS.
                  Khi điều tra viên thu thập phiếu có định vị hoặc nhập tọa độ, bản đồ sẽ tự động định vị tại đây.
                </p>
                <div className="pt-2 flex justify-center gap-2">
                  <button
                    onClick={() => setShowNoGpsModal(true)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                  >
                    Xem {metrics.withoutGpsCount} bản ghi chưa có GPS
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* FLOATING TOP-RIGHT: MAP STYLE SWITCHER (OpenFreeMap + Esri Satellite) */}
          <div className="absolute top-3 right-3 z-[500] pointer-events-auto flex items-center gap-1 bg-white/95 backdrop-blur-sm p-1 rounded-xl shadow-md border border-slate-200 text-xs">
            {(
              [
                { id: 'roadmap', label: 'Bản đồ', icon: MapIcon },
                { id: 'satellite', label: 'Vệ tinh', icon: Globe },
                { id: 'hybrid', label: 'Hỗn hợp', icon: Layers },
                { id: 'bright', label: 'Chi tiết', icon: Compass },
                { id: 'positron', label: 'Sáng', icon: Sun },
              ] as const
            ).map((layer) => {
              const Icon = layer.icon;
              const isActive = activeLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  id={`btn-layer-${layer.id}`}
                  onClick={() => setActiveLayer(layer.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  title={layer.label}
                >
                  <Icon className="w-3.5 h-3.5 pointer-events-none" />
                  <span className="hidden md:inline pointer-events-none">{layer.label}</span>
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

          {/* FLOATING BOTTOM-RIGHT: NAVIGATION CONTROLS */}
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

            {/* Reset View to Centroid */}
            <button
              onClick={resetView}
              className="w-9 h-9 rounded-lg bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:text-primary-600 transition"
              title="Về tâm khảo sát dự án"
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

          {/* MOBILE / DETAIL SLIDE-UP BOTTOM SHEET (When selectedSub is active) */}
          {selectedSub && selectedSub.location && (
            <div className="absolute inset-x-0 bottom-0 sm:left-auto sm:right-4 sm:bottom-4 sm:max-w-md z-[500] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 p-4 space-y-3 animate-slide-up">
              <div className="sm:hidden w-10 h-1 bg-slate-300 rounded-full mx-auto mb-1"></div>
              
              <div className="flex items-start justify-between gap-2">
                <div className="overflow-hidden">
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
                  <h4 className="text-base font-bold text-slate-900 leading-tight truncate" title={getSubmissionTitle(selectedSub, schema?.questions)}>
                    {getSubmissionTitle(selectedSub, schema?.questions)}
                  </h4>
                </div>
                <button
                  onClick={() => {
                    setSelectedSub(null);
                    closeActivePopup();
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200 max-h-52 overflow-y-auto">
                <div>
                  <span className="text-slate-400 block text-[10px]">ĐIỀU TRA VIÊN</span>
                  <strong className="text-slate-800">{getSubmissionSurveyor(selectedSub)}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">NGÀY THỰC HIỆN</span>
                  <strong className="text-slate-800">{new Date(selectedSub.submittedAt).toLocaleDateString('vi-VN')}</strong>
                </div>
                {getDynamicSummaryFields(selectedSub, schema, 6).map((f) => (
                  <div key={f.name}>
                    <span className="text-slate-400 block text-[10px] uppercase truncate" title={f.label}>{f.label}</span>
                    <strong className="text-slate-800 truncate block" title={f.value}>{f.value}</strong>
                  </div>
                ))}
                <div>
                  <span className="text-slate-400 block text-[10px]">TỌA ĐỘ GPS</span>
                  <strong className="text-primary-700 font-mono">
                    {selectedSub.location.latitude.toFixed(5)}, {selectedSub.location.longitude.toFixed(5)}
                  </strong>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={getDirectionsUrl(selectedSub.location.latitude, selectedSub.location.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 px-3 bg-[#1a73e8] hover:bg-[#1557b0] text-white rounded-xl font-semibold text-center flex items-center justify-center gap-1.5 shadow-sm text-xs transition"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Chỉ đường (Google Maps)</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </a>
                <button
                  onClick={() => handleCopyCoords(selectedSub.location!.latitude, selectedSub.location!.longitude)}
                  className="py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 hover:bg-slate-100"
                >
                  {copiedCoord ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedCoord ? 'Đã chép' : 'Sao chép'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. OPENFREEMAP & GIS ARCHITECTURE MODAL */}
      {showConfigModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scale-in">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Kiến trúc Bản đồ Nền OpenFreeMap</h3>
                  <p className="text-xs text-slate-500">MapLibre GL JS Vector Engine &bull; 100% Miễn phí &bull; Không Watermark</p>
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
              <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-emerald-900 block font-semibold mb-1">
                    Bản đồ đã loại bỏ hoàn toàn CARTO &amp; Watermark "API KEY REQUIRED"
                  </strong>
                  <span>
                    Munashi Toolbox sử dụng <strong>OpenFreeMap</strong> (Liberty style) làm bản đồ vector chính thức, kết hợp ảnh vệ tinh toàn cầu từ <strong>Esri World Imagery</strong>.
                    Hệ thống hoạt động trơn tru không yêu cầu Google Maps API Key, không yêu cầu thẻ tín dụng và không lo giới hạn ngân sách.
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <h5 className="font-bold text-slate-800">Các nguồn bản đồ hợp pháp đang kích hoạt:</h5>
                <ul className="space-y-1.5 pl-1 text-[11px] text-slate-600">
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span><strong>Liberty Vector:</strong> Style Google Maps sắc nét, font tiếng Việt chuẩn xác qua OpenFreeMap.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    <span><strong>Esri World Imagery:</strong> Ảnh vệ tinh không gian toàn cầu, độ phân giải cao.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                    <span><strong>Esri Hybrid:</strong> Ảnh vệ tinh kết hợp ranh giới và địa danh rõ nét.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span><strong>Chỉ đường (Google Maps):</strong> Mở liên kết chính thức chỉ đường vệ tinh GPS không tốn phí API.</span>
                  </li>
                </ul>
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
                noGpsSubmissions.map((sub) => {
                  const title = getSubmissionTitle(sub, schema?.questions);
                  const surveyor = getSubmissionSurveyor(sub);
                  return (
                    <div key={sub.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-slate-900">{title}</strong>
                        <span className="text-[10px] font-mono text-slate-500">{sub.submissionUuid.substring(0, 14)}...</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ĐTV: {surveyor} &bull; {new Date(sub.submittedAt).toLocaleDateString('vi-VN')}
                      </div>
                      {sub.data?.notes && (
                        <div className="text-[11px] text-slate-600 italic">
                          Ghi chú: {sub.data.notes}
                        </div>
                      )}
                    </div>
                  );
                })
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
