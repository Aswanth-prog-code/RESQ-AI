import React, { useEffect, useState } from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import {
  LayoutDashboard,
  Map as MapIcon,
  Image as ImageIcon,
  Video,
  Building2,
  Bot,
  Share2,
  FileText,
  Settings,
  Search,
  Bell,
  User,
  Menu,
  X,
  ArrowLeft,
  AlertTriangle,
  Users,
  Car,
  Split,
  Plane,
  Route,
  Download,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MapPin,
} from "lucide-react";
import type {
  AgentUnit,
  AuditEvent,
  CommandUnit,
  DamageParcel,
  MapMarker,
  SeverityFilterValue,
  SitrepReport,
  TriageDirective,
  VisionAnalysisResult,
  VisionDetection,
  VoiceCommandResponse,
} from "../../types/resq";
import {
  DAMAGE_PARCELS,
  INITIAL_AGENTS,
  INITIAL_AUDIT_EVENTS,
  INITIAL_DETECTIONS,
  INITIAL_MAP_MARKERS,
  INITIAL_TRIAGE_DIRECTIVES,
} from "../../data/resqData";
import { ResqEmblem } from "../ResqEmblem";
import { CartographicMapSection } from "./CartographicMapSection";
import { VisionAndUavSection } from "./VisionAndUavSection";
import { VoiceAssistantPanel } from "./VoiceAssistantPanel";

interface CommandCentreProps {
  initialUnit?: CommandUnit;
  onReturnToPlatform: () => void;
}

export const CommandCentre: React.FC<CommandCentreProps> = ({
  initialUnit = "overview",
  onReturnToPlatform,
}) => {
  const [activeUnit, setActiveUnit] = useState<CommandUnit>(initialUnit);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [utcTime, setUtcTime] = useState("14:49:28");
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [markers] = useState<MapMarker[]>(INITIAL_MAP_MARKERS);
  const [detections, setDetections] = useState<VisionDetection[]>(INITIAL_DETECTIONS);
  const [agents, setAgents] = useState<AgentUnit[]>(INITIAL_AGENTS);
  const [directives, setDirectives] = useState<TriageDirective[]>(INITIAL_TRIAGE_DIRECTIVES);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(INITIAL_AUDIT_EVENTS);
  const [parcels] = useState<DamageParcel[]>(DAMAGE_PARCELS);

  const [damageFilter, setDamageFilter] = useState<string>("ALL");
  const [mapSeverityFilter, setMapSeverityFilter] =
    useState<SeverityFilterValue>("ALL");
  const [highlightedMarkerIds, setHighlightedMarkerIds] = useState<string[]>([]);
  const [focusMarkerRequest, setFocusMarkerRequest] = useState<{
    seq: number;
    markerId: string;
  } | null>(null);
  const [orchestrating, setOrchestrating] = useState(false);
  const [orchestrationNote, setOrchestrationNote] = useState<string | null>(null);
  const [orchestrationError, setOrchestrationError] = useState<string | null>(null);
  const [customScenario, setCustomScenario] = useState(
    "Brahmaputra Delta — Sector 4 Flash Flood Surge (+0.4m/hr)"
  );

  const [latestVisionAssessment, setLatestVisionAssessment] =
    useState<VisionAnalysisResult | null>(null);
  const [sitrepLoading, setSitrepLoading] = useState(false);
  const [sitrepError, setSitrepError] = useState<string | null>(null);
  const [sitrepData, setSitrepData] = useState<SitrepReport | null>(null);

  const [autoRefreshSec, setAutoRefreshSec] = useState(15);
  const [sarAutoFallback, setSarAutoFallback] = useState(true);
  const [capAutoBroadcast, setCapAutoBroadcast] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hrs = String(now.getUTCHours()).padStart(2, "0");
      const min = String(now.getUTCMinutes()).padStart(2, "0");
      const sec = String(now.getUTCSeconds()).padStart(2, "0");
      setUtcTime(`${hrs}:${min}:${sec}`);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  const appendAuditEvent = (
    source: string,
    badge: string,
    message: string,
    tone: AuditEvent["tone"] = "primary"
  ) => {
    const now = new Date();
    const ts = `${String(now.getUTCHours()).padStart(2, "0")}:${String(
      now.getUTCMinutes()
    ).padStart(2, "0")}:${String(now.getUTCSeconds()).padStart(2, "0")}`;
    setAuditEvents((prev) => [
      {
        id: `evt-${Date.now()}`,
        timestamp: ts,
        source,
        tone,
        badge,
        message,
      },
      ...prev,
    ]);
  };

  const handleDispatchDirective = (id: string) => {
    setDirectives((prev) =>
      prev.map((d) => {
        if (d.id !== id || d.status !== "PENDING") return d;
        const nextStatus = d.priority === 2 ? "EN ROUTE" : "DISPATCHED";
        appendAuditEvent(
          "COMMAND DISPATCH",
          nextStatus,
          `${d.title} — ${d.recommendedAction}`,
          d.priority === 1 ? "error" : "secondary"
        );
        return { ...d, status: nextStatus };
      })
    );
  };

  const handleDispatchFromMarker = (marker: MapMarker) => {
    appendAuditEvent(
      "MAP OPERATOR",
      "AOI FLAGGED",
      `Operator prioritized ${marker.title} (${marker.coordinates}): ${marker.details}`,
      "tertiary"
    );
    setActiveUnit("emergency-response");
  };

  const handleApplyVoiceAction = (action: VoiceCommandResponse) => {
    if (action.severityFilter && action.severityFilter !== "UNCHANGED") {
      setMapSeverityFilter(action.severityFilter);
    }
    setHighlightedMarkerIds(action.highlightedMarkerIds ?? []);
    if (action.focusMarkerId) {
      setFocusMarkerRequest((prev) => ({
        seq: (prev?.seq ?? 0) + 1,
        markerId: action.focusMarkerId,
      }));
    }
    if (
      action.recommendedNavigationUnit &&
      action.recommendedNavigationUnit !== "UNCHANGED"
    ) {
      setActiveUnit(action.recommendedNavigationUnit);
    }
  };

  const handleVoiceFocusMarker = (markerId: string) => {
    if (activeUnit !== "overview" && activeUnit !== "disaster-map") {
      setActiveUnit("disaster-map");
    }
    setHighlightedMarkerIds((prev) =>
      prev.includes(markerId) ? prev : [...prev, markerId]
    );
    setFocusMarkerRequest((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      markerId,
    }));
  };

  const runAgentOrchestration = async () => {
    setOrchestrating(true);
    setOrchestrationError(null);
    setOrchestrationNote(null);
    try {
      const res = await fetch("/api/orchestrate-agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sector: customScenario,
          hazardType: "Cyclone Vajra Cat-4 Flood Surge",
          waterRiseRate: "+0.4m/hr",
          strandedCount: 142,
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        setOrchestrationError(
          `Unexpected non-JSON response (HTTP ${res.status}) from /api/orchestrate-agents.`
        );
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setOrchestrationError(data.error || "Agent orchestration failed.");
        return;
      }

      const orch = data.orchestration as {
        consensusScore: number;
        primaryDirective: string;
        agentOutputs: { id: string; name: string; finding: string; confidence: number }[];
      };

      setAgents((prev) =>
        prev.map((a, idx) => {
          const match = orch.agentOutputs[idx];
          if (!match) return a;
          return {
            ...a,
            summary: match.finding,
            confidence: Math.min(99.9, Math.max(85, match.confidence)),
          };
        })
      );

      setOrchestrationNote(
        `Consensus Score: ${orch.consensusScore.toFixed(3)} · Primary Directive: ${orch.primaryDirective}`
      );

      appendAuditEvent(
        "ORCHESTRATOR",
        `CONSENSUS ${orch.consensusScore.toFixed(2)}`,
        orch.primaryDirective,
        "secondary"
      );
    } catch {
      setOrchestrationError("Network error contacting /api/orchestrate-agents.");
    } finally {
      setOrchestrating(false);
    }
  };

  const generateSitrep = async () => {
    setSitrepLoading(true);
    setSitrepError(null);
    try {
      const activeCount = directives.filter((d) => d.status !== "PENDING").length;
      const res = await fetch("/api/generate-sitrep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incidentName: "Cyclone Vajra — Delta Sector Inundation (DEMO DATA)",
          sector: "Brahmaputra Basin (26.5780° N, 92.8777° E)",
          activeDispatches: activeCount,
          affectedPopulation: "142,800 (Simulated Demo)",
          markersSummary: markers.map((m) => ({
            title: m.title,
            severity: m.severity,
            coordinates: m.coordinates,
            damageInfo: m.damageInfo,
            recommendedAction: m.recommendedAction,
          })),
          directivesSummary: directives.map((d) => ({
            priority: d.priority,
            title: d.title,
            status: d.status,
            recommendedAction: d.recommendedAction,
          })),
          visionSummary: latestVisionAssessment
            ? {
                overallSeverity: latestVisionAssessment.overallSeverity,
                ems98Grade: latestVisionAssessment.ems98Grade,
                summary: latestVisionAssessment.summary,
                recommendedAction: latestVisionAssessment.recommendedAction,
              }
            : null,
        }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        setSitrepError(
          `Unexpected non-JSON response (HTTP ${res.status}) from /api/generate-sitrep.`
        );
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setSitrepError(data.error || "Unable to generate SITREP.");
        return;
      }
      setSitrepData(data.sitrep as SitrepReport);
      appendAuditEvent(
        "OASIS CAP ENGINE",
        "SITREP READY",
        `Generated CAP v1.2 briefing: ${data.sitrep.capHeadline}`,
        "primary"
      );
    } catch {
      setSitrepError("Network error contacting /api/generate-sitrep.");
    } finally {
      setSitrepLoading(false);
    }
  };

  const downloadSitrepText = () => {
    if (!sitrepData) return;
    const generatedAt = sitrepData.generatedAtUtc || new Date().toISOString();
    const lines = [
      "====================================================================",
      "RESQ AI — SITUATION REPORT (SITREP) [DEMO / SIMULATION EXERCISE]",
      "====================================================================",
      `Headline:        ${sitrepData.capHeadline}`,
      `Location:        ${sitrepData.incidentLocation}`,
      `Severity:        ${sitrepData.severity}`,
      `Urgency:         ${sitrepData.urgency}`,
      `Generated (UTC): ${generatedAt}`,
      `AI Model:        ${sitrepData.modelUsed || "Gemini API"}`,
      "",
      "NOTICE: Built-in map locations and telemetry represent DEMO DATA.",
      "Recommendations are decision-support guidance, not live dispatch.",
      "",
      "1. INCIDENT SUMMARY",
      "--------------------------------------------------------------------",
      sitrepData.executiveSummary,
      "",
      "2. STRUCTURED DAMAGE & HAZARD OBSERVATIONS",
      "--------------------------------------------------------------------",
      ...(sitrepData.keyObservations ?? []).map((obs, i) => `${i + 1}. ${obs}`),
      "",
      "3. INFRASTRUCTURE STATUS",
      "--------------------------------------------------------------------",
      sitrepData.infrastructureStatus,
      "",
      "4. SEVERITY-BASED EMERGENCY RECOMMENDATIONS",
      "--------------------------------------------------------------------",
      ...(sitrepData.recommendations ?? []).map((rec, i) => `${i + 1}. ${rec}`),
      "",
      "5. NEXT OPERATIONAL REVIEW WINDOW",
      "--------------------------------------------------------------------",
      sitrepData.nextOperationalWindow,
      "",
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resq-ai-sitrep-${generatedAt.slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadSitrepJson = () => {
    if (!sitrepData) return;
    const blob = new Blob([JSON.stringify(sitrepData, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resq-ai-sitrep.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAuditCsv = () => {
    const header = "Timestamp,Source,Badge,Message\n";
    const rows = auditEvents
      .map(
        (e) =>
          `"${e.timestamp}","${e.source}","${e.badge}","${e.message.replace(/"/g, '""')}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resq-operational-audit-log.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: { id: CommandUnit; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "disaster-map", label: "Disaster Map", icon: MapIcon },
    { id: "image-analysis", label: "Image Analysis", icon: ImageIcon },
    { id: "video-analysis", label: "Video Analysis", icon: Video },
    { id: "damage-assessment", label: "Damage Assessment", icon: Building2 },
    { id: "ai-agents", label: "AI Agents", icon: Bot },
    { id: "emergency-response", label: "Emergency Response", icon: Share2 },
    { id: "reports", label: "Reports", icon: FileText },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const pendingCount = directives.filter((d) => d.status === "PENDING").length;
  const deployedBoats = 14 + directives.filter((d) => d.id === "dir-01" && d.status !== "PENDING").length;

  const filteredDirectives = directives.filter((d) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.title.toLowerCase().includes(q) ||
      d.description.toLowerCase().includes(q) ||
      d.recommendedAction.toLowerCase().includes(q)
    );
  });

  const filteredEvents = auditEvents.filter((e) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.source.toLowerCase().includes(q) ||
      e.message.toLowerCase().includes(q) ||
      e.badge.toLowerCase().includes(q)
    );
  });

  const filteredParcels = parcels.filter((p) => {
    const matchesSearch =
      !searchQuery.trim() ||
      p.sector.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.structureType.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter =
      damageFilter === "ALL" || p.emsGrade.startsWith(damageFilter);
    return matchesSearch && matchesFilter;
  });

  const renderTriageAndAuditSection = () => (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 5. EMERGENCY RESPONSE & TRIAGE ACTION DESK */}
      <section className="lg:col-span-7 rounded-lg bg-surface-container-low border border-outline-variant/30 p-4 shadow-xl flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/20">
            <div className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-error" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-on-surface">
                Tactical Triage &amp; Response Recommendations
              </h2>
              <span className="px-1.5 py-0.5 rounded bg-tertiary-container/15 border border-tertiary-container/40 font-mono text-[9px] font-bold text-tertiary-container">
                DEMO SIMULATION
              </span>
            </div>
            <span className="font-mono text-xs text-error font-bold tabular-nums">
              {pendingCount} PENDING · PLANNING ONLY
            </span>
          </div>

          {latestVisionAssessment && (
            <div className="p-2.5 rounded bg-primary-container/10 border border-primary-container/35 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <span className="text-primary font-bold">
                  LATEST IMAGE ASSESSMENT LINKED ({latestVisionAssessment.overallSeverity})
                </span>
                <span className="text-secondary">
                  {latestVisionAssessment.ems98Grade}
                </span>
              </div>
              <p className="text-on-surface font-medium">
                {latestVisionAssessment.recommendedAction}
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            {filteredDirectives.map((dir) => {
              const priorityTone =
                dir.priority === 1
                  ? "text-error"
                  : dir.priority === 2
                  ? "text-tertiary-container"
                  : "text-primary";
              const actionIcon =
                dir.priority === 1 ? (
                  <Split className="w-3.5 h-3.5" />
                ) : dir.priority === 2 ? (
                  <Plane className="w-3.5 h-3.5" />
                ) : (
                  <Route className="w-3.5 h-3.5" />
                );

              return (
                <div
                  key={dir.id}
                  className="p-3 rounded bg-surface-container-lowest border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-mono text-xs font-bold ${priorityTone}`}>
                        Priority {dir.priority}
                      </span>
                      <span className="text-outline">·</span>
                      <span className="font-display text-sm font-semibold text-on-surface">
                        {dir.title}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant">
                      {dir.description}
                    </p>
                    <div className={`flex items-center gap-1.5 font-mono text-[11px] ${priorityTone}`}>
                      {actionIcon}
                      <span>{dir.recommendedAction}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDispatchDirective(dir.id)}
                    disabled={dir.status !== "PENDING"}
                    className={`px-3.5 py-2 rounded font-display text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors ${
                      dir.status !== "PENDING"
                        ? "bg-secondary/15 text-secondary border border-secondary/40 cursor-default"
                        : dir.priority === 1
                        ? "bg-error text-on-error hover:opacity-90"
                        : dir.priority === 2
                        ? "bg-surface-container-high border border-tertiary-container/50 text-tertiary-container hover:bg-tertiary-container/10"
                        : "bg-surface-container-high border border-primary/40 text-primary hover:bg-primary/10"
                    }`}
                  >
                    {dir.status === "PENDING" ? dir.buttonLabel : dir.dispatchedLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fleet & Resource Readiness */}
        <div className="pt-3 border-t border-outline-variant/20">
          <div className="font-mono text-[11px] text-outline uppercase tracking-wider mb-2">
            Fleet &amp; Critical Resource Readiness
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums">
            <div className="p-2.5 rounded bg-surface-container-lowest border border-outline-variant/30">
              <div className="font-display text-xs font-semibold text-secondary">
                District Hospital
              </div>
              <div className="font-mono text-on-surface text-xs font-bold mt-1">
                18 Beds Avail
              </div>
              <div className="font-mono text-outline text-[10px]">
                Heli-pad: CLEAR
              </div>
            </div>
            <div className="p-2.5 rounded bg-surface-container-lowest border border-outline-variant/30">
              <div className="font-display text-xs font-semibold text-primary">
                NDRF Rescue Boats
              </div>
              <div className="font-mono text-on-surface text-xs font-bold mt-1">
                {deployedBoats} Boats Active
              </div>
              <div className="font-mono text-outline text-[10px]">
                6 Deployed · 4 Reserve
              </div>
            </div>
            <div className="p-2.5 rounded bg-surface-container-lowest border border-outline-variant/30">
              <div className="font-display text-xs font-semibold text-tertiary-container">
                Tactical UAV Fleet
              </div>
              <div className="font-mono text-on-surface text-xs font-bold mt-1">
                3 Airborne
              </div>
              <div className="font-mono text-outline text-[10px]">
                1 Charging · 1 Relaying
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. LIVE OPERATIONAL AUDIT FEED */}
      <section className="lg:col-span-5 rounded-lg bg-surface-container-low border border-outline-variant/30 p-4 shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-2 border-b border-outline-variant/20">
            <h2 className="font-display text-base font-semibold text-on-surface">
              Live Operational Audit Feed
            </h2>
            <span className="font-mono text-[11px] text-secondary">
              STREAM SYNC
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Live Operational Audit Feed"
            className="flex flex-col gap-2 mt-3 overflow-y-auto max-h-[380px] pr-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded"
          >
            {filteredEvents.map((evt) => {
              const toneClass =
                evt.tone === "error"
                  ? "text-error"
                  : evt.tone === "tertiary"
                  ? "text-tertiary-container"
                  : evt.tone === "secondary"
                  ? "text-secondary"
                  : "text-primary";

              return (
                <div
                  key={evt.id}
                  className="p-2.5 rounded bg-surface-container-lowest/85 border border-outline-variant/25 font-mono text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 tabular-nums">
                    <span className={`font-semibold ${toneClass}`}>
                      [{evt.timestamp}] {evt.source}
                    </span>
                    <span className={`${toneClass} font-bold`}>{evt.badge}</span>
                  </div>
                  <p className="text-on-surface font-sans text-xs leading-snug">
                    {evt.message}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-3 mt-3 border-t border-outline-variant/20 flex items-center justify-between font-mono text-[11px] text-outline tabular-nums">
          <span>Dispatch Latency: 24ms</span>
          <button
            type="button"
            onClick={exportAuditCsv}
            className="inline-flex items-center gap-1 text-primary hover:underline uppercase text-[11px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Event Log (CSV)</span>
          </button>
        </div>
      </section>
    </div>
  );

  const renderAgentsSection = (interactiveRunner = false) => (
    <section className="rounded-lg bg-surface-container-low border border-outline-variant/30 p-4 shadow-xl flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-outline-variant/20">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary-container" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-on-surface">
              Autonomous Synthetic Agent Mesh
            </h2>
          </div>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Real-time collaborative AI agents executing decentralized disaster
            assessment &amp; mitigation plans
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-secondary tabular-nums">
            6/6 Mesh Cognition: Nominal
          </span>
          <button
            type="button"
            onClick={runAgentOrchestration}
            disabled={orchestrating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary-container text-on-primary font-display text-xs font-bold uppercase tracking-wider hover:bg-primary transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {orchestrating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>
              {orchestrating ? "Syncing Agents..." : "Run Consensus Cycle"}
            </span>
          </button>
        </div>
      </div>

      {interactiveRunner && (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={customScenario}
            onChange={(e) => setCustomScenario(e.target.value)}
            aria-label="Sector scenario for multi-agent consensus"
            className="flex-1 rounded bg-surface-container-lowest border border-outline-variant/40 px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary-container focus-visible:ring-2 focus-visible:ring-primary-container"
          />
          <button
            type="button"
            onClick={runAgentOrchestration}
            disabled={orchestrating}
            className="px-4 py-2 rounded bg-surface-container-high border border-primary-container/40 text-primary font-mono text-xs font-semibold hover:bg-primary-container/10 transition-colors whitespace-nowrap"
          >
            Synthesize Sector Plan
          </button>
        </div>
      )}

      {orchestrationError && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 rounded bg-error-container/30 border border-error/40 text-error text-xs"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{orchestrationError}</span>
        </div>
      )}

      {orchestrationNote && !orchestrationError && (
        <div
          aria-live="polite"
          className="flex items-start gap-2 p-3 rounded bg-secondary/10 border border-secondary/30 text-secondary text-xs"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="text-on-surface">{orchestrationNote}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="p-3.5 rounded bg-surface-container-lowest border border-outline-variant/30 flex flex-col justify-between hover:border-primary-container/40 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded bg-primary-container/20 text-primary-container flex items-center justify-center font-bold font-mono text-xs tabular-nums">
                    {agent.code}
                  </div>
                  <span className="font-display text-sm font-semibold text-on-surface">
                    {agent.name}
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold text-secondary">
                  {agent.status}
                </span>
              </div>
              <div className="mt-2.5 space-y-1">
                <span className="text-outline font-mono text-[10px] block">
                  {agent.engine}
                </span>
                <p className="text-on-surface text-xs leading-relaxed">
                  &ldquo;{agent.summary}&rdquo;
                </p>
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-[11px] tabular-nums">
              <span className="text-outline">Confidence</span>
              <span className="text-primary font-semibold">
                {agent.confidence.toFixed(1)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

  return (
    <APIProvider apiKey={googleMapsApiKey} libraries={["marker"]}>
      <div className="min-h-screen bg-surface text-on-surface flex">
      <a
        href="#command-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded focus:bg-primary-container focus:text-on-primary focus:font-display focus:text-xs focus:font-bold focus:shadow-xl"
      >
        Skip to main content
      </a>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR NAVIGATION */}
      <aside
        id="command-sidebar"
        aria-label="Command Centre Navigation"
        className={`fixed left-0 top-0 bottom-0 w-72 bg-surface-container-lowest z-50 flex flex-col justify-between border-r border-outline-variant/30 shadow-2xl transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col overflow-y-auto">
          <div className="h-16 px-4 flex items-center justify-between border-b border-outline-variant/20 bg-surface-container-low/60 shrink-0">
            <div className="flex items-center gap-2.5">
              <ResqEmblem className="w-8 h-8" />
              <span className="font-display text-lg font-bold tracking-tight text-on-surface">
                RESQ <span className="text-primary-container">AI</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-primary uppercase font-semibold">
                OPS HUD
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1 text-on-surface-variant hover:text-on-surface"
                aria-label="Close sidebar"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="px-4 py-3">
            <span className="font-mono text-[10px] text-outline uppercase tracking-wider">
              Tactical Command Units
            </span>
          </div>

          <nav className="flex flex-col gap-1 px-2" aria-label="Command Units">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeUnit === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    setActiveUnit(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded text-left transition-colors whitespace-nowrap ${
                    active
                      ? "bg-surface-container-high text-primary-container font-semibold border border-primary-container/30"
                      : "text-on-surface-variant hover:bg-surface-container-high/60 hover:text-on-surface border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-display text-sm">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-outline-variant/30 space-y-2.5 bg-surface-container-lowest">
          <div className="p-2.5 rounded bg-surface-container-low border border-outline-variant/30 space-y-1.5 font-mono text-[11px] tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-outline text-[10px]">ISRO/SENTINEL SYNC</span>
              <span className="text-secondary font-semibold">ACTIVE</span>
            </div>
            <div className="flex items-center justify-between text-on-surface-variant">
              <span>LATENCY</span>
              <span className="text-primary">18ms</span>
            </div>
            <div className="flex items-center justify-between border-t border-outline-variant/20 pt-1 text-[10px]">
              <span className="text-tertiary-container">DATA FEED</span>
              <span className="text-tertiary-container">DEMO + LIVE AI</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onReturnToPlatform}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-surface-container-high hover:bg-surface-variant text-on-surface font-display text-xs font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Platform Overview</span>
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        {/* TOP HEADER */}
        <header className="sticky top-0 h-16 bg-surface-container-low/90 backdrop-blur-xl border-b border-outline-variant/30 z-30 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="command-sidebar"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="relative w-full max-w-sm">
              <Search
                className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search incidents, coordinates, or areas of interest"
                placeholder="Search incidents, coordinates, or AOI..."
                className="w-full bg-surface-container-lowest/80 border border-outline-variant/40 rounded pl-9 pr-3 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus-visible:ring-2 focus-visible:ring-primary-container"
              />
            </div>

            <div className="hidden xl:flex items-center gap-2 font-mono text-xs text-error whitespace-nowrap">
              <span className="font-bold">ACTIVE INCIDENT:</span>
              <span className="text-on-error-container">
                CYCLONE VAJRA · BRAHMAPUTRA DELTA
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline font-mono text-[11px] text-secondary whitespace-nowrap">
              System Health: 6/6 Agents Online
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((o) => !o)}
                className="relative p-2 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                aria-expanded={notificationsOpen}
                aria-haspopup="true"
              >
                <span className="sr-only">Toggle critical notifications: </span>
                <Bell className="w-5 h-5" aria-hidden="true" />
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-error text-on-error font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {pendingCount}
                </span>
                <span className="sr-only"> pending alerts</span>
              </button>

              {notificationsOpen && (
                <div
                  role="region"
                  aria-label="Active Priority Alerts"
                  className="absolute right-0 mt-2 w-80 rounded-lg bg-surface-container-lowest border border-outline-variant/50 shadow-2xl p-3 space-y-2 z-50"
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant/20">
                    <span className="font-display text-xs font-semibold text-on-surface">
                      Active Priority Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs text-outline hover:text-on-surface"
                    >
                      Close
                    </button>
                  </div>
                  {directives.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setActiveUnit("emergency-response");
                        setNotificationsOpen(false);
                      }}
                      className="w-full text-left p-2 rounded bg-surface-container hover:bg-surface-container-high transition-colors"
                    >
                      <div className="font-mono text-[10px] text-error font-bold">
                        PRIORITY {d.priority} · {d.status}
                      </div>
                      <div className="text-xs text-on-surface font-medium">
                        {d.title}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-7 w-px bg-outline-variant/30" aria-hidden="true" />

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <User className="w-4 h-4 text-on-primary" aria-hidden="true" />
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="font-display text-xs font-semibold text-on-surface leading-tight">
                  Major K. Sharma
                </span>
                <span className="font-mono text-[10px] text-outline leading-tight">
                  NDRF Operations
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* MAIN UNIT VIEWPORT */}
        <main id="command-main-content" tabIndex={-1} className="flex-1 flex flex-col focus:outline-none">
          {/* OPERATIONAL SUB-HEADER BANNER */}
          <section
            aria-label="Mission Status Banner"
            className="w-full bg-surface-container-lowest px-4 lg:px-6 py-2.5 border-b border-outline-variant/30 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs text-primary font-semibold uppercase tracking-wider">
                Mission HUD: Active AOI
              </span>
              <h1 className="font-display text-sm font-semibold text-on-surface">
                RESQ AI Master Orchestrator
              </h1>
              <span className="hidden sm:inline text-outline" aria-hidden="true">|</span>
              <span className="font-mono text-xs text-on-surface-variant flex items-center gap-1 tabular-nums">
                <MapPin className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>GRID: 26.5780° N, 92.8777° E · Sector Brahmaputra Delta</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
              <span className="text-tertiary-container">
                Simulated Telemetry + Live Multimodal AI
              </span>
              <div className="bg-surface-container-high px-2.5 py-1 rounded text-on-surface font-semibold">
                UTC {utcTime}
              </div>
            </div>
          </section>

          <div className="p-4 lg:p-6 flex-1 space-y-6">
          {activeUnit === "overview" && (
            <>
              {/* 1. TOP 5 OPERATIONAL METRICS */}
              <section
                aria-label="Operational Telemetry Summary"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 tabular-nums"
              >
                <h2 className="sr-only">Operational Telemetry Summary</h2>
                <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-outline uppercase">
                      Active Disasters
                    </span>
                    <AlertTriangle className="w-4 h-4 text-error" />
                  </div>
                  <div className="mt-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold text-on-surface">
                        03
                      </span>
                      <span className="font-mono text-xs text-error font-semibold">
                        Incidents
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      Primary: Vajra Cat-4 Flooding
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-[11px] text-outline">
                    <span>Assam Flash Flood</span>
                    <span className="text-tertiary-container">L3 Escalation</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-outline uppercase">
                      People Detected (CV)
                    </span>
                    <Users className="w-4 h-4 text-primary-container" />
                  </div>
                  <div className="mt-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold text-on-surface">
                        1,842
                      </span>
                      <span className="font-mono text-xs text-secondary">
                        94.2% Conf
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      142 on rooftops · 38 in vessels
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-[11px] text-outline">
                    <span>SAM-2 Optical</span>
                    <span className="text-primary">+18 / last 5m</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-outline uppercase">
                      Vehicles Tracked
                    </span>
                    <Car className="w-4 h-4 text-secondary" />
                  </div>
                  <div className="mt-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold text-on-surface">
                        419
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant">
                        Units
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      312 Submerged · 24 Rescue Boats
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-[11px] text-outline">
                    <span>Operational Transit</span>
                    <span className="text-secondary">107 Operational</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant/30 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-outline uppercase">
                      Structures Impacted
                    </span>
                    <Building2 className="w-4 h-4 text-tertiary-container" />
                  </div>
                  <div className="mt-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold text-on-surface">
                        3,890
                      </span>
                      <span className="font-mono text-xs text-error">
                        412 Collapsed
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      1,240 Moderate · 2,238 Inundated
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-[11px] text-outline">
                    <span>Damage Index</span>
                    <span className="text-error">Critical EMS-98</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-surface-container-low border border-error/40 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-error uppercase font-semibold">
                      Priority Breaches
                    </span>
                    <AlertTriangle className="w-4 h-4 text-error" />
                  </div>
                  <div className="mt-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold text-error">
                        06
                      </span>
                      <span className="font-mono text-xs text-error font-semibold">
                        Red Zones
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      Route Alpha-9 · Power Sub #04
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-[11px] text-outline">
                    <span>Immediate Evac</span>
                    <span className="text-error font-bold">14.8 km²</span>
                  </div>
                </div>
              </section>

              {/* 2. CARTOGRAPHIC GIS MAP */}
              <CartographicMapSection
                markers={markers}
                searchQuery={searchQuery}
                severityFilter={mapSeverityFilter}
                onSeverityFilterChange={setMapSeverityFilter}
                highlightedMarkerIds={highlightedMarkerIds}
                focusMarkerRequest={focusMarkerRequest}
                onClearHighlights={() => {
                  setHighlightedMarkerIds([]);
                  setMapSeverityFilter("ALL");
                }}
                onDispatchFromMarker={handleDispatchFromMarker}
              />

              {/* 3. VISION & UAV */}
              <VisionAndUavSection
                detections={detections}
                latestAssessment={latestVisionAssessment}
                onDetectionsUpdated={(newDet, _summary, _action, full) => {
                  setDetections(newDet);
                  if (full) setLatestVisionAssessment(full);
                }}
                onLogEvent={appendAuditEvent}
              />

              {/* 4. AGENT MESH */}
              {renderAgentsSection(false)}

              {/* 5 & 6. TRIAGE & AUDIT */}
              {renderTriageAndAuditSection()}
            </>
          )}

          {activeUnit === "disaster-map" && (
            <CartographicMapSection
              markers={markers}
              searchQuery={searchQuery}
              expanded
              severityFilter={mapSeverityFilter}
              onSeverityFilterChange={setMapSeverityFilter}
              highlightedMarkerIds={highlightedMarkerIds}
              focusMarkerRequest={focusMarkerRequest}
              onClearHighlights={() => {
                setHighlightedMarkerIds([]);
                setMapSeverityFilter("ALL");
              }}
              onDispatchFromMarker={handleDispatchFromMarker}
            />
          )}

          {(activeUnit === "image-analysis" || activeUnit === "video-analysis") && (
            <VisionAndUavSection
              detections={detections}
              latestAssessment={latestVisionAssessment}
              onDetectionsUpdated={(newDet, _summary, _action, full) => {
                setDetections(newDet);
                if (full) setLatestVisionAssessment(full);
              }}
              onLogEvent={appendAuditEvent}
            />
          )}

          {activeUnit === "damage-assessment" && (
            <section className="rounded-lg bg-surface-container-low border border-outline-variant/30 p-5 space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-semibold text-on-surface">
                      EMS-98 Structural Damage Assessment Matrix
                    </h2>
                    <span className="px-1.5 py-0.5 rounded bg-tertiary-container/15 border border-tertiary-container/40 font-mono text-[9px] font-bold text-tertiary-container">
                      DEMO DATA
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Sub-parcel damage classification synchronized across sample
                    optical and SAR passes
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Filter parcels by EMS-98 damage grade"
                  className="flex items-center gap-1 p-1 rounded bg-surface-container-lowest border border-outline-variant/30"
                >
                  {["ALL", "D5", "D4", "D3", "D2"].map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      aria-pressed={damageFilter === grade}
                      onClick={() => setDamageFilter(grade)}
                      className={`px-3 py-1 rounded font-mono text-xs transition-colors ${
                        damageFilter === grade
                          ? "bg-primary-container text-on-primary font-bold"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {grade}
                    </button>
                  ))}
                </div>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-label="EMS-98 Structural Damage Assessment Matrix"
                className="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded"
              >
                <table className="w-full text-left font-mono text-xs tabular-nums">
                  <thead>
                    <tr className="text-outline border-b border-outline-variant/30 text-[11px]">
                      <th scope="col" className="py-2 pr-3">PARCEL ID</th>
                      <th scope="col" className="py-2 pr-3">SECTOR / LOCATION</th>
                      <th scope="col" className="py-2 pr-3">STRUCTURE</th>
                      <th scope="col" className="py-2 pr-3">EMS-98 GRADE</th>
                      <th scope="col" className="py-2 pr-3">WATER DEPTH</th>
                      <th scope="col" className="py-2 pr-3">EST. OCCUPANTS</th>
                      <th scope="col" className="py-2 text-right">CONFIDENCE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15">
                    {filteredParcels.map((p) => (
                      <tr key={p.id} className="hover:bg-surface-container">
                        <td className="py-3 pr-3 text-primary font-semibold">
                          {p.id}
                        </td>
                        <td className="py-3 pr-3 text-on-surface">
                          <div>{p.sector}</div>
                          <div className="text-[10px] text-outline">
                            {p.coordinates}
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-on-surface-variant">
                          {p.structureType}
                        </td>
                        <td
                          className={`py-3 pr-3 font-semibold ${
                            p.emsGrade.startsWith("D5")
                              ? "text-error"
                              : p.emsGrade.startsWith("D4")
                              ? "text-tertiary-container"
                              : "text-primary"
                          }`}
                        >
                          {p.emsGrade}
                        </td>
                        <td className="py-3 pr-3 text-on-surface">
                          {p.waterDepthM.toFixed(1)}m
                        </td>
                        <td className="py-3 pr-3 text-on-surface">
                          {p.occupantsEst}
                        </td>
                        <td className="py-3 text-right text-secondary">
                          {p.confidence.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeUnit === "ai-agents" && renderAgentsSection(true)}

          {activeUnit === "emergency-response" && renderTriageAndAuditSection()}

          {activeUnit === "reports" && (
            <section className="rounded-lg bg-surface-container-low border border-outline-variant/30 p-6 space-y-5 shadow-xl max-w-4xl">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/20">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-semibold text-on-surface">
                      OASIS CAP v1.2 Situation Report (SITREP) Generator
                    </h2>
                    <span className="px-1.5 py-0.5 rounded bg-tertiary-container/15 border border-tertiary-container/40 font-mono text-[9px] font-bold text-tertiary-container">
                      DEMO DATA
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Synthesize an agency-ready situation briefing using grounded
                    demo telemetry, vision findings, and Gemini reasoning
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={exportAuditCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-surface-container-high text-on-surface font-mono text-xs hover:bg-surface-variant transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Audit CSV</span>
                  </button>
                  {sitrepData && (
                    <>
                      <button
                        type="button"
                        onClick={downloadSitrepText}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-secondary/15 border border-secondary/40 text-secondary font-mono text-xs font-semibold hover:bg-secondary/25 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download SITREP (.txt)</span>
                      </button>
                      <button
                        type="button"
                        onClick={downloadSitrepJson}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-surface-container-high border border-outline-variant/40 text-on-surface font-mono text-xs hover:bg-surface-variant transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>JSON</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={generateSitrep}
                    disabled={sitrepLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary-container text-on-primary font-display text-xs font-bold uppercase tracking-wider hover:bg-primary transition-colors disabled:opacity-60"
                  >
                    {sitrepLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    <span>
                      {sitrepLoading ? "Generating SITREP..." : "Generate CAP SITREP"}
                    </span>
                  </button>
                </div>
              </div>

              {sitrepError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 p-3 rounded bg-error-container/30 border border-error/40 text-error text-xs"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{sitrepError}</span>
                </div>
              )}

              {sitrepData ? (
                <div
                  aria-live="polite"
                  className="p-5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-outline-variant/20">
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-bold text-primary">
                        {sitrepData.capHeadline}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-on-surface-variant">
                        <span className="inline-flex items-center gap-1 text-on-surface">
                          <MapPin className="w-3.5 h-3.5 text-primary" />
                          {sitrepData.incidentLocation}
                        </span>
                        {sitrepData.modelUsed && (
                          <span className="text-outline">
                            · Gemini: {sitrepData.modelUsed}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-bold border ${
                          sitrepData.severity === "CRITICAL"
                            ? "bg-error-container/60 text-error border-error/50"
                            : sitrepData.severity === "HIGH"
                            ? "bg-tertiary-container/20 text-tertiary-container border-tertiary-container/50"
                            : "bg-primary-container/20 text-primary border-primary-container/50"
                        }`}
                      >
                        SEVERITY: {sitrepData.severity}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container border border-outline-variant/40 text-on-surface">
                        {sitrepData.urgency}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm text-on-surface">
                    <div>
                      <div className="font-mono text-[10px] text-outline uppercase mb-1">
                        Incident Summary
                      </div>
                      <p className="leading-relaxed">{sitrepData.executiveSummary}</p>
                    </div>

                    {sitrepData.keyObservations &&
                      sitrepData.keyObservations.length > 0 && (
                        <div>
                          <div className="font-mono text-[10px] text-outline uppercase mb-1.5">
                            Structured Damage &amp; Hazard Observations
                          </div>
                          <ul className="space-y-1.5 text-xs text-on-surface-variant">
                            {sitrepData.keyObservations.map((obs, idx) => (
                              <li
                                key={`obs-${idx}`}
                                className="flex items-start gap-2 p-2 rounded bg-surface-container border border-outline-variant/20"
                              >
                                <span className="font-mono text-primary font-bold">
                                  0{idx + 1}
                                </span>
                                <span className="text-on-surface">{obs}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    <div className="p-3 rounded bg-surface-container border border-outline-variant/25 text-xs text-on-surface-variant">
                      <strong className="text-on-surface font-mono uppercase text-[10px] block mb-1">
                        Infrastructure Status
                      </strong>
                      {sitrepData.infrastructureStatus}
                    </div>

                    {sitrepData.recommendations &&
                      sitrepData.recommendations.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between font-mono text-[10px] mb-1.5">
                            <span className="text-secondary uppercase font-semibold">
                              Recommended Emergency Response Actions
                            </span>
                            <span className="text-outline">
                              Advisory Planning Only (Demo Data)
                            </span>
                          </div>
                          <ul className="space-y-1.5 text-xs">
                            {sitrepData.recommendations.map((rec, idx) => (
                              <li
                                key={`rec-${idx}`}
                                className="flex items-start gap-2 p-2 rounded bg-secondary/10 border border-secondary/25 text-on-surface"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" />
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    <div className="pt-2 border-t border-outline-variant/20 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-secondary">
                        Next Operational Window: {sitrepData.nextOperationalWindow}
                      </span>
                      {sitrepData.generatedAtUtc && (
                        <span className="text-outline">
                          UTC {sitrepData.generatedAtUtc.slice(11, 19)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-lg bg-surface-container-lowest border border-dashed border-outline-variant/40 text-center space-y-2">
                  <p className="text-sm text-on-surface-variant">
                    No SITREP generated for this operational window yet. Click{" "}
                    <strong className="text-primary">Generate CAP SITREP</strong>{" "}
                    above to synthesize a downloadable briefing from demo
                    telemetry and Gemini assessments.
                  </p>
                </div>
              )}
            </section>
          )}

          {activeUnit === "settings" && (
            <section className="rounded-lg bg-surface-container-low border border-outline-variant/30 p-6 space-y-5 shadow-xl max-w-2xl">
              <div className="pb-3 border-b border-outline-variant/20">
                <h2 className="font-display text-lg font-semibold text-on-surface">
                  Command Console &amp; Sensor Preferences
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Configure EO/SAR ingestion cadence and emergency broadcast
                  protocols
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between p-3 rounded bg-surface-container-lowest border border-outline-variant/30">
                  <div>
                    <label
                      htmlFor="telemetry-refresh-select"
                      className="font-medium text-on-surface block cursor-pointer"
                    >
                      Telemetry Refresh Cadence
                    </label>
                    <div className="text-xs text-on-surface-variant">
                      Interval between orbital packet polling cycles
                    </div>
                  </div>
                  <select
                    id="telemetry-refresh-select"
                    value={autoRefreshSec}
                    onChange={(e) => setAutoRefreshSec(Number(e.target.value))}
                    className="bg-surface-container border border-outline-variant/50 rounded px-3 py-1.5 font-mono text-xs text-on-surface"
                  >
                    <option value={5}>5 sec</option>
                    <option value={15}>15 sec</option>
                    <option value={30}>30 sec</option>
                    <option value={60}>60 sec</option>
                  </select>
                </div>

                <label className="flex items-center justify-between p-3 rounded bg-surface-container-lowest border border-outline-variant/30 cursor-pointer">
                  <div>
                    <div className="font-medium text-on-surface">
                      Automatic SAR Cloud-Occlusion Fallback
                    </div>
                    <div className="text-xs text-on-surface-variant">
                      Switch to Sentinel-1 / RISAT-1A radar when cloud cover &gt;
                      60%
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={sarAutoFallback}
                    onChange={(e) => setSarAutoFallback(e.target.checked)}
                    className="w-4 h-4 accent-primary-container"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded bg-surface-container-lowest border border-outline-variant/30 cursor-pointer">
                  <div>
                    <div className="font-medium text-on-surface">
                      Require Human Sign-Off Before CAP v1.2 Broadcast
                    </div>
                    <div className="text-xs text-on-surface-variant">
                      Prevent automated civil siren alerts without commander
                      confirmation
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!capAutoBroadcast}
                    onChange={(e) => setCapAutoBroadcast(!e.target.checked)}
                    className="w-4 h-4 accent-primary-container"
                  />
                </label>
              </div>
            </section>
          )}
          </div>
        </main>
      </div>
      <VoiceAssistantPanel
        activeUnit={activeUnit}
        markers={markers}
        directives={directives}
        agents={agents}
        onApplyVoiceAction={handleApplyVoiceAction}
        onFocusMarker={handleVoiceFocusMarker}
        onLogEvent={appendAuditEvent}
      />
    </div>
    </APIProvider>
  );
};
