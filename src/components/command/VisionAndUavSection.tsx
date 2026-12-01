import React, { useRef, useState } from "react";
import {
  Image as ImageIcon,
  UploadCloud,
  Brain,
  Video,
  Thermometer,
  Disc,
  BatteryCharging,
  Satellite,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import type { VisionDetection } from "../../types/resq";
import { RESQ_IMAGES, UAV_FEEDS } from "../../data/resqData";
import { ResilientImage } from "../ResilientImage";

interface VisionAndUavSectionProps {
  detections: VisionDetection[];
  onDetectionsUpdated: (
    newDetections: VisionDetection[],
    summary: string,
    recommendedAction: string
  ) => void;
  onLogEvent: (source: string, badge: string, message: string, tone?: "primary" | "secondary" | "tertiary" | "error") => void;
}

export const VisionAndUavSection: React.FC<VisionAndUavSectionProps> = ({
  detections,
  onDetectionsUpdated,
  onLogEvent,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedSample, setSelectedSample] = useState<
    "drone-recon" | "sar-delta" | "brahmaputra-map"
  >("drone-recon");
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string>(
    "UAV-Raven-04_Orthomosaic_Delta.tif"
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisSummary, setAnalysisSummary] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [activeFeedIdx, setActiveFeedIdx] = useState(0);
  const [irFlirMode, setIrFlirMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  const activeFeed = UAV_FEEDS[activeFeedIdx];

  const sampleImageSrc =
    uploadedPreview ||
    (selectedSample === "drone-recon"
      ? RESQ_IMAGES.droneNeighborhood
      : selectedSample === "sar-delta"
      ? RESQ_IMAGES.postSarInundation
      : RESQ_IMAGES.brahmaputraMap);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedName(file.name);
    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadedPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const runGeminiVisionInference = async () => {
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const payload = uploadedPreview
        ? {
            imageBase64: uploadedPreview,
            mimeType: uploadedPreview.split(";")[0].split(":")[1] || "image/jpeg",
            sectorName: "Brahmaputra Delta — Uploaded Reconnaissance",
            sensorType: "Optical / Orthomosaic Upload",
          }
        : {
            sampleKey: selectedSample,
            sectorName: "Brahmaputra Delta — Active Sector",
            sensorType: selectedSample === "sar-delta" ? "Sentinel-1 SAR" : "UAV Optical RGB",
          };

      const res = await fetch("/api/analyze-imagery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        setAnalysisError(
          `Unexpected non-JSON response (HTTP ${res.status}) from /api/analyze-imagery.`
        );
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setAnalysisError(
          data.error || "Unable to complete multimodal vision analysis."
        );
        return;
      }

      const result = data.result as {
        summary: string;
        overallSeverity: string;
        confidenceScore: number;
        detections: VisionDetection[];
        recommendedAction: string;
      };

      onDetectionsUpdated(
        result.detections,
        result.summary,
        result.recommendedAction
      );
      setAnalysisSummary(
        `${result.overallSeverity} · ${result.summary} Recommended: ${result.recommendedAction}`
      );
      onLogEvent(
        "VISION AGENT",
        `${Math.round(result.confidenceScore * 10) / 10}% CONF`,
        `Multimodal CV scan completed on ${uploadedName}: ${result.detections.length} hazard classes mapped. ${result.recommendedAction}`,
        "primary"
      );
    } catch {
      setAnalysisError("Network error contacting /api/analyze-imagery.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleToggleArchive = () => {
    const next = !isRecording;
    setIsRecording(next);
    onLogEvent(
      activeFeed.callsign,
      next ? "ARCHIVE START" : "ARCHIVE SAVED",
      next
        ? `Started encrypted RTSP telemetry archival for ${activeFeed.sector}.`
        : `Saved feed segment from ${activeFeed.callsign} to tactical mission store.`,
      "secondary"
    );
  };

  return (
    <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* 3A: SATELLITE & DRONE IMAGE INFERENCE */}
      <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 flex flex-col gap-3 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/20">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-primary-container" />
            <h3 className="font-display text-base font-semibold text-on-surface">
              Satellite &amp; Drone Image Inference
            </h3>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="text-primary">YOLOv11-ResQ</span>
            <span className="text-outline">·</span>
            <span className="text-secondary">Gemini Vision</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Ingestion Drop & Sample Selector */}
          <div className="flex flex-col gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="border border-dashed border-outline-variant/60 rounded-lg p-3 text-center bg-surface-container-lowest/70 hover:border-primary-container transition-colors flex flex-col items-center justify-center h-24 cursor-pointer"
            >
              <UploadCloud className="w-5 h-5 text-primary" />
              <span className="font-display text-xs font-semibold text-on-surface mt-1">
                Upload Aerial / Satellite
              </span>
              <span className="font-mono text-[10px] text-outline">
                PNG, JPG, WebP
              </span>
            </button>

            <div className="bg-surface-container-lowest p-2 rounded border border-outline-variant/20 font-mono text-[11px] space-y-1.5">
              <div className="text-primary truncate">{uploadedName}</div>
              <select
                value={selectedSample}
                onChange={(e) => {
                  setUploadedPreview(null);
                  const val = e.target.value as
                    | "drone-recon"
                    | "sar-delta"
                    | "brahmaputra-map";
                  setSelectedSample(val);
                  setUploadedName(
                    val === "drone-recon"
                      ? "UAV-Raven-04_Orthomosaic_Delta.tif"
                      : val === "sar-delta"
                      ? "Sentinel-1_SAR_Delta_Pass.tif"
                      : "Cartosat-3_Brahmaputra_Nadir.tif"
                  );
                }}
                aria-label="Select sample reconnaissance feed"
                className="w-full bg-surface-container border border-outline-variant/40 rounded px-2 py-1 text-[11px] text-on-surface focus:outline-none focus:border-primary-container"
              >
                <option value="drone-recon">Sample: Drone Rooftop Recon</option>
                <option value="sar-delta">Sample: Sentinel-1 SAR Delta</option>
                <option value="brahmaputra-map">Sample: Brahmaputra Bridge</option>
              </select>
            </div>

            <button
              type="button"
              onClick={runGeminiVisionInference}
              disabled={analyzing}
              className="w-full py-2 rounded bg-primary-container text-on-primary font-display text-xs font-bold uppercase tracking-wider hover:bg-primary transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {analyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Brain className="w-4 h-4" />
              )}
              <span>{analyzing ? "Running Vision AI..." : "Run Multi-Model CV"}</span>
            </button>
          </div>

          {/* Aerial Visual with Detection Bounding Boxes */}
          <div className="md:col-span-2 relative rounded overflow-hidden h-52 bg-surface-container-lowest border border-outline-variant/40">
            <ResilientImage
              src={sampleImageSrc}
              alt="Aerial disaster reconnaissance viewport with CV bounding boxes"
              fallbackTitle="Aerial Recon Feed"
              className="w-full h-full object-cover contrast-110"
            />

            <div className="absolute inset-0 pointer-events-none">
              {detections.slice(0, 4).map((det, idx) => {
                const isRed =
                  det.status.toLowerCase().includes("catastrophic") ||
                  det.status.toLowerCase().includes("critical") ||
                  det.label.toLowerCase().includes("bridge") ||
                  det.label.toLowerCase().includes("fracture");
                const isAmber =
                  det.label.toLowerCase().includes("vehicle") ||
                  det.status.toLowerCase().includes("route");
                const borderClass = isRed
                  ? "border-error bg-error/10 text-error"
                  : isAmber
                  ? "border-tertiary-container bg-tertiary-container/10 text-tertiary-container"
                  : "border-primary-container bg-primary-container/10 text-primary";
                const tagClass = isRed
                  ? "bg-error text-on-error"
                  : isAmber
                  ? "bg-tertiary-container text-on-tertiary-container"
                  : "bg-primary-container text-on-primary";

                return (
                  <div
                    key={`${det.label}-${idx}`}
                    style={{
                      top: `${Math.min(72, Math.max(6, det.boxTopPct))}%`,
                      left: `${Math.min(70, Math.max(4, det.boxLeftPct))}%`,
                      width: `${Math.min(34, Math.max(16, det.boxWidthPct))}%`,
                      height: `${Math.min(36, Math.max(18, det.boxHeightPct))}%`,
                    }}
                    className={`absolute border-2 p-0.5 flex flex-col justify-between ${borderClass}`}
                  >
                    <span
                      className={`font-mono text-[9px] font-bold px-1 w-max max-w-full truncate ${tagClass}`}
                    >
                      {det.label}
                    </span>
                    <span className="font-mono text-[9px] text-right bg-surface-container-lowest/80 px-1 rounded self-end tabular-nums">
                      {Math.round(det.confidence)}%
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="absolute bottom-1.5 left-2 font-mono text-[10px] text-primary bg-surface-container-lowest/85 px-2 py-0.5 rounded tabular-nums">
              FOV: 84° · INFERENCE: 240ms
            </div>
          </div>
        </div>

        {analysisError && (
          <div className="flex items-center gap-2 p-2.5 rounded bg-error-container/30 border border-error/40 text-error text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{analysisError}</span>
          </div>
        )}

        {analysisSummary && !analysisError && (
          <div className="flex items-start gap-2 p-2.5 rounded bg-secondary/10 border border-secondary/30 text-secondary text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="text-on-surface">{analysisSummary}</span>
          </div>
        )}

        {/* Detection Results Breakdown Table */}
        <div className="overflow-x-auto border-t border-outline-variant/20 pt-2">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <thead>
              <tr className="text-outline border-b border-outline-variant/20 text-[11px]">
                <th className="py-1.5 pr-2">DETECTED CLASS</th>
                <th className="py-1.5 pr-2">COUNT</th>
                <th className="py-1.5 pr-2">PRIMARY GEO-ZONE</th>
                <th className="py-1.5 pr-2">STATUS / HAZARD</th>
                <th className="py-1.5 text-right">AVG CONF</th>
              </tr>
            </thead>
            <tbody className="text-on-surface divide-y divide-outline-variant/10">
              {detections.map((det, idx) => (
                <tr key={`${det.category}-${idx}`}>
                  <td className="py-2 pr-2 font-medium text-primary">
                    {det.category}
                  </td>
                  <td className="py-2 pr-2 font-bold">{det.count}</td>
                  <td className="py-2 pr-2 text-on-surface-variant">
                    {det.geoZone}
                  </td>
                  <td className="py-2 pr-2 text-tertiary-container">
                    {det.status}
                  </td>
                  <td className="py-2 text-right text-secondary">
                    {det.confidence.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3B: UAV LIVE VIDEO STREAM & EDGE VISION */}
      <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 flex flex-col justify-between gap-3 shadow-xl">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/20">
            <div className="flex items-center gap-2">
              <Video className="w-5 h-5 text-secondary" />
              <h3 className="font-display text-base font-semibold text-on-surface">
                UAV Live Video Stream &amp; Edge Vision
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              {UAV_FEEDS.map((feed, idx) => (
                <button
                  key={feed.id}
                  type="button"
                  onClick={() => setActiveFeedIdx(idx)}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] transition-colors ${
                    activeFeedIdx === idx
                      ? "bg-primary-container text-on-primary font-bold"
                      : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {feed.callsign.replace("UAV-", "")}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full h-56 rounded bg-surface-container-lowest overflow-hidden border border-outline-variant/30">
            <ResilientImage
              src={activeFeed.imageSrc}
              alt={`${activeFeed.callsign} live gimbal feed over ${activeFeed.sector}`}
              fallbackTitle={activeFeed.callsign}
              className={`w-full h-full object-cover transition-all duration-200 ${
                irFlirMode
                  ? "invert hue-rotate-180 contrast-150 saturate-200"
                  : "contrast-115"
              }`}
            />
            <div className="absolute inset-0 scanline-overlay pointer-events-none" />

            {/* Targeting Reticle */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-28 h-28 border border-primary/40 rounded-full flex items-center justify-center">
                <div className="w-16 h-px bg-primary/45" />
                <div className="absolute h-16 w-px bg-primary/45" />
                <div className="absolute -top-4 font-mono text-[9px] text-primary">
                  AZM 142°
                </div>
                <div className="absolute -bottom-4 font-mono text-[9px] text-primary">
                  OPTICAL 3.4X
                </div>
              </div>
            </div>

            {/* Stream Status Top Ribbon */}
            <div className="absolute top-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-on-surface bg-surface-container-lowest/85 backdrop-blur-md px-2.5 py-1 rounded border border-outline-variant/30 tabular-nums">
              <span className="text-primary font-semibold">
                {activeFeed.callsign} · {activeFeed.sector}
              </span>
              <span>ALT: {activeFeed.altitudeM}m AGL</span>
              <span>VEL: {activeFeed.velocityMs} m/s</span>
              <span className="text-secondary flex items-center gap-1">
                <BatteryCharging className="w-3.5 h-3.5" />
                {activeFeed.batteryPct}% ({activeFeed.remainingMin} MIN)
              </span>
            </div>

            {/* Bottom Edge Inference Readout */}
            <div className="absolute bottom-2 left-2 bg-surface-container-lowest/90 border border-primary-container/50 px-2.5 py-1 rounded backdrop-blur-md font-mono text-[11px] tabular-nums">
              <div className="text-primary font-bold">
                STREAM ACTIVE · LATENCY: {activeFeed.latencyMs}ms{" "}
                {irFlirMode ? "· IR FLIR" : ""}
              </div>
              <div className="text-on-surface-variant text-[10px]">
                Survivors in FOV:{" "}
                <span className="text-on-surface font-bold">
                  {activeFeed.survivorsInFov}
                </span>{" "}
                · Water Velocity:{" "}
                <span className="text-secondary font-bold">
                  {activeFeed.waterVelocityMs} m/s
                </span>
              </div>
            </div>

            <div className="hidden sm:flex absolute bottom-2 right-2 items-center gap-1 bg-surface-container-lowest/85 px-2 py-1 rounded border border-outline-variant/30 text-outline font-mono text-[10px]">
              <Satellite className="w-3 h-3 text-primary" />
              <span>NAVSTAR L1/L2 RTK</span>
            </div>
          </div>
        </div>

        {/* Sensor Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleArchive}
              className={`px-2.5 py-1.5 rounded font-mono text-[11px] flex items-center gap-1.5 transition-colors border ${
                isRecording
                  ? "bg-error-container/40 border-error text-error font-semibold"
                  : "bg-surface-container-high border-outline-variant/30 hover:bg-surface-container-highest text-on-surface"
              }`}
            >
              <Disc className="w-3.5 h-3.5 text-error" />
              <span>{isRecording ? "STOP ARCHIVE" : "ARCHIVE FEED"}</span>
            </button>
            <button
              type="button"
              onClick={() => setIrFlirMode((v) => !v)}
              className={`px-2.5 py-1.5 rounded font-mono text-[11px] flex items-center gap-1.5 transition-colors border ${
                irFlirMode
                  ? "bg-primary-container text-on-primary border-primary-container font-semibold"
                  : "bg-surface-container-high border-outline-variant/30 hover:bg-surface-container-highest text-on-surface"
              }`}
            >
              <Thermometer className="w-3.5 h-3.5" />
              <span>{irFlirMode ? "IR FLIR: ON" : "IR FLIR TOGGLE"}</span>
            </button>
          </div>
          <div className="font-mono text-[11px] text-outline truncate">
            {activeFeed.sinkUrl}
          </div>
        </div>
      </div>
    </section>
  );
};
