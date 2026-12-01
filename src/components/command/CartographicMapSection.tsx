/// <reference types="google.maps" />
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  APILoadingStatus,
  AdvancedMarker,
  CollisionBehavior,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";
import type {
  MapCameraChangedEvent,
  MapMouseEvent,
} from "@vis.gl/react-google-maps";
import {
  AlertTriangle,
  Box,
  Building2,
  Crosshair,
  Download,
  Hospital,
  Home,
  Layers,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Ruler,
  ShieldAlert,
  Users,
  X,
  Zap,
} from "lucide-react";
import type {
  DisasterSeverity,
  MapBaseType,
  MapLayerKey,
  MapMarker,
  SeverityFilterValue,
} from "../../types/resq";
import {
  FLOOD_ZONE_BASE_POLYGONS,
  MAP_DEFAULT_CENTER,
  RESCUE_CORRIDOR_PATHS,
} from "../../data/resqData";

interface CartographicMapSectionProps {
  markers: MapMarker[];
  searchQuery: string;
  expanded?: boolean;
  severityFilter?: SeverityFilterValue;
  onSeverityFilterChange?: (severity: SeverityFilterValue) => void;
  highlightedMarkerIds?: string[];
  focusMarkerRequest?: { seq: number; markerId: string } | null;
  onClearHighlights?: () => void;
  onDispatchFromMarker?: (marker: MapMarker) => void;
}

const SEVERITY_STYLE: Record<
  DisasterSeverity,
  {
    label: string;
    pinBg: string;
    pinBorder: string;
    pinGlyph: string;
    badgeClass: string;
    borderClass: string;
    textClass: string;
    zBase: number;
  }
> = {
  CRITICAL: {
    label: "CRITICAL",
    pinBg: "#dc2626",
    pinBorder: "#fecaca",
    pinGlyph: "#ffffff",
    badgeClass: "bg-error-container/70 text-error border-error/40",
    borderClass: "border-error/60",
    textClass: "text-error",
    zBase: 40,
  },
  HIGH: {
    label: "HIGH",
    pinBg: "#ea580c",
    pinBorder: "#fed7aa",
    pinGlyph: "#ffffff",
    badgeClass:
      "bg-tertiary-container/20 text-tertiary-container border-tertiary-container/40",
    borderClass: "border-tertiary-container/50",
    textClass: "text-tertiary-container",
    zBase: 30,
  },
  MODERATE: {
    label: "MODERATE",
    pinBg: "#0284c7",
    pinBorder: "#bae6fd",
    pinGlyph: "#ffffff",
    badgeClass:
      "bg-primary-container/20 text-primary border-primary-container/40",
    borderClass: "border-primary-container/50",
    textClass: "text-primary",
    zBase: 20,
  },
  LOW: {
    label: "STAGING / LOW",
    pinBg: "#0d9488",
    pinBorder: "#99f6e4",
    pinGlyph: "#ffffff",
    badgeClass: "bg-secondary/20 text-secondary border-secondary/40",
    borderClass: "border-secondary/50",
    textClass: "text-secondary",
    zBase: 10,
  },
};

function haversineDistanceKm(
  a: google.maps.LatLngLiteral,
  b: google.maps.LatLngLiteral
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function renderCategoryGlyph(category: MapMarker["category"]) {
  switch (category) {
    case "hospital":
      return <Hospital className="w-3.5 h-3.5" />;
    case "stranded":
      return <Users className="w-3.5 h-3.5" />;
    case "hazard":
      return <Zap className="w-3.5 h-3.5" />;
    case "shelter":
      return <Home className="w-3.5 h-3.5" />;
    case "infrastructure":
      return <Building2 className="w-3.5 h-3.5" />;
  }
}

interface DisasterMarkerItemProps {
  marker: MapMarker;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelect: (
    marker: MapMarker,
    anchor: google.maps.marker.AdvancedMarkerElement | null
  ) => void;
}

const DisasterMarkerItem: React.FC<DisasterMarkerItemProps> = ({
  marker,
  isSelected,
  isHighlighted,
  onSelect,
}) => {
  const [markerRef, markerInstance] = useAdvancedMarkerRef();
  const sev = SEVERITY_STYLE[marker.severity];

  return (
    <AdvancedMarker
      ref={markerRef}
      position={marker.position}
      zIndex={isSelected ? 1000 : isHighlighted ? 900 : sev.zBase}
      collisionBehavior={CollisionBehavior.OPTIONAL_AND_HIDES_LOWER_PRIORITY}
      title={`${marker.title} (${sev.label} · DEMO DATA)`}
      onClick={() => onSelect(marker, markerInstance)}
    >
      <div className="relative flex items-center justify-center">
        {isHighlighted && (
          <span
            aria-hidden="true"
            className="absolute -inset-2 rounded-full border-2 border-primary-container bg-primary-container/25 animate-ping pointer-events-none"
          />
        )}
        <Pin
          background={sev.pinBg}
          borderColor={
            isHighlighted ? "#00D9FF" : isSelected ? "#00D9FF" : sev.pinBorder
          }
          glyphColor={sev.pinGlyph}
          scale={isSelected ? 1.3 : isHighlighted ? 1.24 : 1.05}
        >
          {renderCategoryGlyph(marker.category)}
        </Pin>
      </div>
    </AdvancedMarker>
  );
};

interface MapOverlaysControllerProps {
  showFloodZones: boolean;
  showCorridors: boolean;
  showTraffic: boolean;
  timelineHour: number;
  pitch3d: boolean;
  measurePoints: google.maps.LatLngLiteral[];
  zoomCommand: { seq: number; delta: number } | null;
  focusCommand: {
    seq: number;
    center: google.maps.LatLngLiteral;
    zoom: number;
  } | null;
}

const MapOverlaysController: React.FC<MapOverlaysControllerProps> = ({
  showFloodZones,
  showCorridors,
  showTraffic,
  timelineHour,
  pitch3d,
  measurePoints,
  zoomCommand,
  focusCommand,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !showFloodZones) return;
    const expansion = 1 + (timelineHour / 48) * 0.24;
    const fillOpacity = Math.min(0.46, 0.16 + (timelineHour / 48) * 0.28);

    const polygons = FLOOD_ZONE_BASE_POLYGONS.map((zone) => {
      const scaledPath = zone.paths.map((pt) => ({
        lat: zone.center.lat + (pt.lat - zone.center.lat) * expansion,
        lng: zone.center.lng + (pt.lng - zone.center.lng) * expansion,
      }));
      return new google.maps.Polygon({
        map,
        paths: scaledPath,
        strokeColor: zone.strokeColor,
        strokeOpacity: 0.85,
        strokeWeight: 2,
        fillColor: zone.fillColor,
        fillOpacity,
        clickable: false,
      });
    });

    return () => {
      polygons.forEach((poly) => poly.setMap(null));
    };
  }, [map, showFloodZones, timelineHour]);

  useEffect(() => {
    if (!map || !showCorridors) return;

    const lines = RESCUE_CORRIDOR_PATHS.map((corridor) => {
      const isBlocked = corridor.status === "BLOCKED";
      return new google.maps.Polyline({
        map,
        path: corridor.paths,
        strokeColor: corridor.strokeColor,
        strokeOpacity: isBlocked ? 0 : 0.92,
        strokeWeight: isBlocked ? 4 : 4.5,
        icons: isBlocked
          ? [
              {
                icon: {
                  path: "M 0,-1 0,1",
                  strokeOpacity: 0.95,
                  scale: 3.5,
                },
                offset: "0",
                repeat: "14px",
              },
            ]
          : undefined,
        clickable: false,
      });
    });

    return () => {
      lines.forEach((line) => line.setMap(null));
    };
  }, [map, showCorridors]);

  useEffect(() => {
    if (!map || !showTraffic) return;
    const trafficLayer = new google.maps.TrafficLayer();
    trafficLayer.setMap(map);
    return () => {
      trafficLayer.setMap(null);
    };
  }, [map, showTraffic]);

  useEffect(() => {
    if (!map || measurePoints.length !== 2) return;
    const measureLine = new google.maps.Polyline({
      map,
      path: measurePoints,
      strokeColor: "#ffb87b",
      strokeOpacity: 0.95,
      strokeWeight: 3,
      clickable: false,
    });
    return () => {
      measureLine.setMap(null);
    };
  }, [map, measurePoints]);

  useEffect(() => {
    if (!map) return;
    map.setTilt(pitch3d ? 45 : 0);
  }, [map, pitch3d]);

  useEffect(() => {
    if (!map || !zoomCommand) return;
    const current = map.getZoom() ?? 12;
    map.setZoom(Math.max(4, Math.min(20, current + zoomCommand.delta)));
  }, [map, zoomCommand]);

  useEffect(() => {
    if (!map || !focusCommand) return;
    map.panTo(focusCommand.center);
    map.setZoom(focusCommand.zoom);
  }, [map, focusCommand]);

  return null;
};

export const CartographicMapSection: React.FC<CartographicMapSectionProps> = ({
  markers,
  searchQuery,
  expanded = false,
  severityFilter: controlledSeverity,
  onSeverityFilterChange,
  highlightedMarkerIds = [],
  focusMarkerRequest = null,
  onClearHighlights,
  onDispatchFromMarker,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
  const apiStatus = useApiLoadingStatus();

  const [baseMapType, setBaseMapType] = useState<MapBaseType>("hybrid");
  const [activeLayers, setActiveLayers] = useState<Record<MapLayerKey, boolean>>({
    floodDepth: true,
    rescueCorridors: true,
    traffic: false,
    markers: true,
  });
  const [internalSeverity, setInternalSeverity] =
    useState<SeverityFilterValue>("ALL");
  const severityFilter = controlledSeverity ?? internalSeverity;
  const setSeverityFilter = useCallback(
    (next: SeverityFilterValue) => {
      if (onSeverityFilterChange) {
        onSeverityFilterChange(next);
      } else {
        setInternalSeverity(next);
      }
    },
    [onSeverityFilterChange]
  );

  const [timelineHour, setTimelineHour] = useState(12);
  const [pitch3d, setPitch3d] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<google.maps.LatLngLiteral[]>(
    []
  );
  const [currentZoom, setCurrentZoom] = useState(12);
  const [zoomCommand, setZoomCommand] = useState<{
    seq: number;
    delta: number;
  } | null>(null);
  const [focusCommand, setFocusCommand] = useState<{
    seq: number;
    center: google.maps.LatLngLiteral;
    zoom: number;
  } | null>(null);

  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(
    () => markers[0] ?? null
  );
  const [anchorMarkerEl, setAnchorMarkerEl] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoWindowOpen, setInfoWindowOpen] = useState(false);

  const highlightedSet = useMemo(
    () => new Set(highlightedMarkerIds),
    [highlightedMarkerIds]
  );

  useEffect(() => {
    if (!focusMarkerRequest) return;
    const target = markers.find((m) => m.id === focusMarkerRequest.markerId);
    if (!target) return;
    setSelectedMarker(target);
    setInfoWindowOpen(false);
    setActiveLayers((prev) => ({ ...prev, markers: true }));
    setFocusCommand((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      center: target.position,
      zoom: 14,
    }));
  }, [focusMarkerRequest, markers]);

  const toggleLayer = (key: MapLayerKey) => {
    setActiveLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredMarkers = useMemo(() => {
    return markers.filter((m) => {
      const matchesSeverity =
        severityFilter === "ALL" ||
        (severityFilter === "HIGH_OR_CRITICAL"
          ? m.severity === "CRITICAL" || m.severity === "HIGH"
          : m.severity === severityFilter);
      if (!matchesSeverity) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.details.toLowerCase().includes(q) ||
        m.damageInfo.toLowerCase().includes(q) ||
        m.coordinates.toLowerCase().includes(q) ||
        m.severity.toLowerCase().includes(q)
      );
    });
  }, [markers, severityFilter, searchQuery]);

  const handleMarkerSelect = useCallback(
    (
      marker: MapMarker,
      anchor: google.maps.marker.AdvancedMarkerElement | null
    ) => {
      setSelectedMarker(marker);
      setAnchorMarkerEl(anchor);
      setInfoWindowOpen(Boolean(anchor));
    },
    []
  );

  const handleRosterSelect = (marker: MapMarker) => {
    setSelectedMarker(marker);
    setInfoWindowOpen(false);
    setFocusCommand((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      center: marker.position,
      zoom: 14,
    }));
  };

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      if (!measureMode || !event.detail.latLng) return;
      const clickedPt = {
        lat: event.detail.latLng.lat,
        lng: event.detail.latLng.lng,
      };
      setMeasurePoints((prev) =>
        prev.length >= 2 ? [clickedPt] : [...prev, clickedPt]
      );
    },
    [measureMode]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (infoWindowOpen) setInfoWindowOpen(false);
        if (measureMode) {
          setMeasureMode(false);
          setMeasurePoints([]);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [infoWindowOpen, measureMode]);

  const handleCameraChanged = useCallback((ev: MapCameraChangedEvent) => {
    setCurrentZoom(Math.round(ev.detail.zoom));
  }, []);

  const measuredDistanceKm =
    measurePoints.length === 2
      ? haversineDistanceKm(measurePoints[0], measurePoints[1]).toFixed(2)
      : null;

  const exportGeoJson = () => {
    const geojson = {
      type: "FeatureCollection",
      metadata: {
        sector: "Brahmaputra Delta — Cyclone Vajra (DEMO DATA)",
        timelineHourOffset: `+${timelineHour}H`,
        exportedAt: new Date().toISOString(),
      },
      features: filteredMarkers.map((m) => ({
        type: "Feature",
        properties: {
          id: m.id,
          title: m.title,
          severity: m.severity,
          category: m.category,
          status: m.shortTag,
          damageInfo: m.damageInfo,
          isDemoData: true,
        },
        geometry: {
          type: "Point",
          coordinates: [m.position.lng, m.position.lat],
        },
      })),
    };
    const blob = new Blob([JSON.stringify(geojson, null, 2)], {
      type: "application/geo+json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resq-brahmaputra-t+${timelineHour}h.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const apiFailed =
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  return (
    <section
      aria-label="Interactive Google Maps Disaster Situational Map"
      className="relative w-full rounded-xl bg-surface-container-low border border-outline-variant/40 overflow-hidden shadow-2xl"
    >
      {/* HUD Top Ribbon */}
      <div className="px-4 py-3 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/30 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Layers className="w-5 h-5 text-primary-container shrink-0" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-on-surface">
              Google Maps Disaster Situational Map
            </h2>
            <span className="px-2 py-0.5 rounded bg-tertiary-container/15 border border-tertiary-container/40 font-mono text-[10px] font-bold text-tertiary-container tracking-wide">
              DEMO DATA
            </span>
            <span className="hidden md:inline font-mono text-[11px] text-on-surface-variant">
              Brahmaputra Basin · Interactive Maps JS API
            </span>
          </div>

          {/* Base Map Style Switcher */}
          <div
            role="group"
            aria-label="Map base layer style"
            className="flex items-center gap-1 bg-surface-container-high/80 p-1 rounded border border-outline-variant/30 flex-wrap"
          >
            <span className="font-mono text-[10px] text-outline px-1.5 uppercase">
              Base:
            </span>
            {(
              [
                ["hybrid", "Hybrid"],
                ["satellite", "Satellite"],
                ["terrain", "Terrain"],
                ["roadmap", "Roadmap"],
              ] as [MapBaseType, string][]
            ).map(([type, label]) => (
              <button
                key={type}
                type="button"
                aria-pressed={baseMapType === type}
                aria-label={`Set base map to ${label}`}
                onClick={() => setBaseMapType(type)}
                className={`px-2 py-0.5 rounded font-mono text-[11px] transition-colors whitespace-nowrap ${
                  baseMapType === type
                    ? "bg-primary-container text-on-primary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tactical Overlays & Severity Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Map tactical overlay layers"
            className="flex items-center gap-1.5 flex-wrap"
          >
            <span className="font-mono text-[10px] text-outline uppercase mr-1">
              Layers:
            </span>
            {(
              [
                ["markers", "Disaster Markers"],
                ["floodDepth", "Flood Inundation Zones"],
                ["rescueCorridors", "Rescue Corridors"],
                ["traffic", "Live Google Traffic"],
              ] as [MapLayerKey, string][]
            ).map(([key, label]) => {
              const active = activeLayers[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  aria-label={`Toggle ${label} layer`}
                  onClick={() => toggleLayer(key)}
                  className={`px-2.5 py-1 rounded font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? key === "floodDepth"
                        ? "bg-secondary-container/25 text-secondary border-secondary/50 font-semibold"
                        : "bg-primary-container text-on-primary border-primary-container font-semibold shadow-[0_0_10px_rgba(0,217,255,0.25)]"
                      : "bg-surface-container-high text-on-surface-variant border-outline-variant/30 hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter disaster markers by severity"
            className="flex items-center gap-1 flex-wrap"
          >
            <span className="font-mono text-[10px] text-outline uppercase mr-1">
              Severity:
            </span>
            {(
              [
                "ALL",
                "HIGH_OR_CRITICAL",
                "CRITICAL",
                "HIGH",
                "MODERATE",
                "LOW",
              ] as const
            ).map((sev) => {
              const label =
                sev === "LOW"
                  ? "STAGING"
                  : sev === "HIGH_OR_CRITICAL"
                  ? "HIGH+"
                  : sev;
              const accessibleLabel =
                sev === "ALL"
                  ? "Show all severity levels"
                  : sev === "HIGH_OR_CRITICAL"
                  ? "Filter High and Critical severity"
                  : sev === "LOW"
                  ? "Filter Low / Staging severity"
                  : `Filter ${sev.toLowerCase()} severity`;
              return (
                <button
                  key={sev}
                  type="button"
                  aria-pressed={severityFilter === sev}
                  aria-label={accessibleLabel}
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] transition-colors border whitespace-nowrap ${
                    severityFilter === sev
                      ? sev === "CRITICAL"
                        ? "bg-error/20 text-error border-error/60 font-bold"
                        : sev === "HIGH" || sev === "HIGH_OR_CRITICAL"
                        ? "bg-tertiary-container/20 text-tertiary-container border-tertiary-container/60 font-bold"
                        : sev === "LOW"
                        ? "bg-secondary/20 text-secondary border-secondary/60 font-bold"
                        : "bg-primary-container/20 text-primary border-primary-container/60 font-bold"
                      : "bg-surface-container-high/60 text-on-surface-variant border-outline-variant/25 hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              );
            })}
            {highlightedMarkerIds.length > 0 && onClearHighlights && (
              <button
                type="button"
                onClick={onClearHighlights}
                aria-label={`Clear ${highlightedMarkerIds.length} voice-highlighted markers`}
                className="ml-1 px-2 py-0.5 rounded bg-primary-container/15 border border-primary-container/50 font-mono text-[10px] text-primary hover:bg-primary-container/25 transition-colors whitespace-nowrap"
              >
                Clear Voice Highlight ({highlightedMarkerIds.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Responsive Split: Live Google Map + Marker Roster & Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Google Maps Viewport (explicit height prevents 0x0 collapse) */}
        <div
          className={`relative lg:col-span-8 xl:col-span-9 w-full ${
            expanded
              ? "h-[500px] sm:h-[580px] lg:h-[640px]"
              : "h-[440px] sm:h-[520px]"
          } bg-surface-container-lowest overflow-hidden`}
        >
          {!apiKey ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3 bg-surface-container-lowest">
              <ShieldAlert className="w-10 h-10 text-tertiary-container" />
              <div className="font-display text-base font-semibold text-on-surface">
                Google Maps API Key Not Configured
              </div>
              <p className="text-xs text-on-surface-variant max-w-md">
                Configure <code className="font-mono text-primary">VITE_GOOGLE_MAPS_API_KEY</code>{" "}
                via AI Studio Maps integration to load live Google Maps tiles and
                interactive disaster markers.
              </p>
            </div>
          ) : apiFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3 bg-surface-container-lowest">
              <AlertTriangle className="w-10 h-10 text-error" />
              <div className="font-display text-base font-semibold text-on-surface">
                Unable to Load Google Maps Platform Tiles
              </div>
              <p className="text-xs text-on-surface-variant max-w-md">
                Check your network connection, API key restrictions, or Maps
                Platform daily quota in your Google Cloud / AI Studio settings.
              </p>
            </div>
          ) : (
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
              defaultCenter={MAP_DEFAULT_CENTER}
              defaultZoom={12}
              mapTypeId={baseMapType}
              gestureHandling="greedy"
              zoomControl={true}
              scaleControl={true}
              fullscreenControl={true}
              streetViewControl={true}
              rotateControl={true}
              mapTypeControl={false}
              onClick={handleMapClick}
              onCameraChanged={handleCameraChanged}
              className="w-full h-full"
              style={{ width: "100%", height: "100%" }}
            >
              <MapOverlaysController
                showFloodZones={activeLayers.floodDepth}
                showCorridors={activeLayers.rescueCorridors}
                showTraffic={activeLayers.traffic}
                timelineHour={timelineHour}
                pitch3d={pitch3d}
                measurePoints={measurePoints}
                zoomCommand={zoomCommand}
                focusCommand={focusCommand}
              />

              {activeLayers.markers &&
                filteredMarkers.map((marker) => (
                  <DisasterMarkerItem
                    key={marker.id}
                    marker={marker}
                    isSelected={selectedMarker?.id === marker.id}
                    isHighlighted={highlightedSet.has(marker.id)}
                    onSelect={handleMarkerSelect}
                  />
                ))}

              {infoWindowOpen && selectedMarker && anchorMarkerEl && (
                <InfoWindow
                  anchor={anchorMarkerEl}
                  maxWidth={320}
                  onCloseClick={() => setInfoWindowOpen(false)}
                >
                  <div className="p-1 text-slate-900 space-y-2 max-w-[290px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-mono text-[10px] font-bold">
                        DEMO DATA
                      </span>
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                          selectedMarker.severity === "CRITICAL"
                            ? "bg-red-100 text-red-800"
                            : selectedMarker.severity === "HIGH"
                            ? "bg-orange-100 text-orange-800"
                            : selectedMarker.severity === "MODERATE"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-teal-100 text-teal-800"
                        }`}
                      >
                        {selectedMarker.severity}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-sm text-slate-950 leading-snug">
                        {selectedMarker.title}
                      </h4>
                      <div className="font-mono text-[11px] text-slate-600">
                        {selectedMarker.coordinates}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">
                      {selectedMarker.damageInfo}
                    </p>

                    <div className="text-[11px] font-medium text-slate-800 bg-slate-100 rounded px-2 py-1">
                      {selectedMarker.affectedSummary}
                    </div>

                    {onDispatchFromMarker && (
                      <button
                        type="button"
                        onClick={() => {
                          onDispatchFromMarker(selectedMarker);
                          setInfoWindowOpen(false);
                        }}
                        className="w-full py-1.5 px-2 rounded bg-sky-700 hover:bg-sky-800 text-white font-mono text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Log Priority Assessment Task
                      </button>
                    )}
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          )}

          {/* API Loading Pill */}
          {apiKey && apiStatus === APILoadingStatus.LOADING && (
            <div className="absolute top-3 left-3 z-20 flex items-center gap-2 bg-surface-container-lowest/90 border border-primary-container/40 px-3 py-1.5 rounded font-mono text-xs text-primary shadow-lg">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Connecting to Google Maps Platform...</span>
            </div>
          )}

          {/* Distance Measure HUD */}
          {measureMode && (
            <div className="absolute top-3 left-3 z-20 bg-surface-container-lowest/95 border border-tertiary-container/60 px-3 py-2 rounded font-mono text-xs text-tertiary-container tabular-nums shadow-xl flex items-center gap-2">
              <Ruler className="w-3.5 h-3.5 shrink-0" />
              <span>
                {measurePoints.length < 2
                  ? `Click ${
                      2 - measurePoints.length
                    } point(s) on map to measure distance`
                  : `Geodesic Span: ${measuredDistanceKm} km (Click map to reset)`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMeasureMode(false);
                  setMeasurePoints([]);
                }}
                className="text-on-surface-variant hover:text-on-surface"
                aria-label="Exit measure mode"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Bottom Map Controls & Timeline Simulation Slider */}
          <div className="absolute bottom-3 left-3 right-14 sm:right-16 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto bg-surface-container-lowest/92 backdrop-blur-md border border-outline-variant/40 rounded px-3 py-1.5 flex flex-wrap items-center gap-2.5 shadow-xl">
              <span className="font-mono text-[11px] text-primary uppercase font-semibold">
                Flood Sim:
              </span>
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-mono text-[11px] text-on-surface">
                  T-0H
                </span>
                <input
                  type="range"
                  min={0}
                  max={48}
                  step={6}
                  value={timelineHour}
                  onChange={(e) => setTimelineHour(Number(e.target.value))}
                  aria-label="Flood inundation forecast timeline"
                  className="w-24 sm:w-32 h-1.5 bg-surface-container-high rounded-lg appearance-none cursor-pointer accent-primary-container"
                />
                <span className="font-mono text-[11px] text-outline">
                  T+48H
                </span>
              </div>
              <span className="text-secondary font-mono text-[11px] px-2 py-0.5 rounded bg-secondary/10 border border-secondary/30 tabular-nums">
                +{timelineHour}H DEMO
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 bg-surface-container-lowest/92 backdrop-blur-md border border-outline-variant/40 rounded p-1 shadow-xl">
              <button
                type="button"
                onClick={() =>
                  setZoomCommand((prev) => ({
                    seq: (prev?.seq ?? 0) + 1,
                    delta: 1,
                  }))
                }
                className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded"
                title="Zoom In"
                aria-label="Zoom in"
              >
                <Plus className="w-4 h-4" />
              </button>
              <span className="font-mono text-[10px] text-outline px-1 tabular-nums">
                Z{currentZoom}
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoomCommand((prev) => ({
                    seq: (prev?.seq ?? 0) + 1,
                    delta: -1,
                  }))
                }
                className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded"
                title="Zoom Out"
                aria-label="Zoom out"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setFocusCommand((prev) => ({
                    seq: (prev?.seq ?? 0) + 1,
                    center: MAP_DEFAULT_CENTER,
                    zoom: 12,
                  }))
                }
                className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded"
                title="Recenter AOI"
                aria-label="Recenter map to AOI"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <div className="h-4 w-px bg-outline-variant/40 mx-0.5" />
              <button
                type="button"
                aria-pressed={pitch3d}
                onClick={() => setPitch3d((p) => !p)}
                className={`p-1.5 rounded transition-colors ${
                  pitch3d
                    ? "bg-primary-container/20 text-primary"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                }`}
                title="Toggle 45° Tilt"
                aria-label="Toggle 45 degree 3D tilt"
              >
                <Box className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={measureMode}
                onClick={() => {
                  setMeasureMode((m) => !m);
                  setMeasurePoints([]);
                }}
                className={`p-1.5 rounded transition-colors ${
                  measureMode
                    ? "bg-tertiary-container/20 text-tertiary-container"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                }`}
                title="Measure Geodesic Distance"
                aria-label="Toggle geodesic distance measurement tool"
              >
                <Ruler className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={exportGeoJson}
                aria-label="Export visible disaster locations as GeoJSON"
                className="flex items-center gap-1 px-2 py-1 font-mono text-[11px] text-primary hover:bg-primary-container/10 rounded transition-colors whitespace-nowrap"
                title="Export GeoJSON"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">GEOJSON</span>
              </button>
            </div>
          </div>
        </div>

        {/* Responsive Disaster Marker Inspector & Demo Locations Roster */}
        <aside
          aria-label="Incident Details and Sample Locations Inspector"
          className={`lg:col-span-4 xl:col-span-3 bg-surface-container-lowest border-t lg:border-t-0 lg:border-l border-outline-variant/30 flex flex-col justify-between ${
            expanded ? "lg:h-[640px]" : "lg:h-[520px]"
          }`}
        >
          {/* Selected Marker Detailed Damage Readout */}
          <div
            aria-live="polite"
            className="p-3.5 border-b border-outline-variant/30 bg-surface-container-low/60 space-y-2.5 shrink-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-outline uppercase tracking-wider">
                Selected Incident Telemetry
              </span>
              <span className="px-1.5 py-0.5 rounded bg-tertiary-container/15 border border-tertiary-container/30 font-mono text-[9px] text-tertiary-container font-bold">
                DEMO DATA
              </span>
            </div>

            {selectedMarker ? (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-on-surface leading-snug">
                      {selectedMarker.title}
                    </h3>
                    <div className="flex items-center gap-1 font-mono text-[11px] text-primary mt-0.5 tabular-nums">
                      <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{selectedMarker.coordinates}</span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold shrink-0 ${
                      SEVERITY_STYLE[selectedMarker.severity].badgeClass
                    }`}
                  >
                    {SEVERITY_STYLE[selectedMarker.severity].label}
                  </span>
                </div>

                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {selectedMarker.damageInfo}
                </p>

                <div className="p-2 rounded bg-surface-container-lowest border border-outline-variant/30 space-y-1 text-[11px]">
                  <div className="text-on-surface font-medium">
                    {selectedMarker.affectedSummary}
                  </div>
                  <div className="font-mono text-secondary text-[10px]">
                    {selectedMarker.recommendedAction}
                  </div>
                </div>

                {onDispatchFromMarker && (
                  <button
                    type="button"
                    onClick={() => onDispatchFromMarker(selectedMarker)}
                    className="w-full py-1.5 rounded bg-primary-container text-on-primary font-mono text-xs font-semibold hover:bg-primary transition-colors"
                  >
                    Log Priority Assessment Task
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-on-surface-variant">
                Select any disaster pin on Google Maps or from the list below to
                inspect severity and damage telemetry.
              </p>
            )}
          </div>

          {/* Clickable Severity-Sorted Disaster Locations List */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Sample Disaster Locations List"
            className="flex-1 overflow-y-auto p-3 space-y-2"
          >
            <div className="flex items-center justify-between font-mono text-[10px] text-outline uppercase tracking-wider">
              <span>Sample Locations ({filteredMarkers.length})</span>
              <span>Click to Focus</span>
            </div>

            {filteredMarkers.map((m) => {
              const sev = SEVERITY_STYLE[m.severity];
              const active = selectedMarker?.id === m.id;
              const highlighted = highlightedSet.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleRosterSelect(m)}
                  className={`w-full text-left p-2.5 rounded border transition-colors ${
                    highlighted
                      ? "bg-primary-container/15 border-primary-container shadow-[0_0_12px_rgba(0,217,255,0.2)]"
                      : active
                      ? `bg-surface-container-high ${sev.borderClass}`
                      : "bg-surface-container-low/60 border-outline-variant/25 hover:border-outline-variant/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-semibold text-on-surface truncate">
                      {m.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {highlighted && (
                        <span className="px-1.5 py-0.5 rounded bg-primary-container text-on-primary font-mono text-[9px] font-bold">
                          VOICE
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded border font-mono text-[9px] font-bold ${sev.badgeClass}`}
                      >
                        {m.severity}
                      </span>
                    </div>
                  </div>
                  <div className="font-mono text-[10px] text-on-surface-variant mt-1 truncate">
                    {m.details}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
};
