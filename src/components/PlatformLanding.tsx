import React, { useState } from "react";
import {
  ArrowRight,
  PlayCircle,
  Satellite,
  Gauge,
  Cpu,
  ShieldCheck,
  Radar,
  Plane,
  Map as MapIcon,
  RefreshCw,
  Database,
  CloudOff,
  Hourglass,
  Users,
  AlertTriangle,
  Network,
  BellOff,
  ArrowLeftRight,
  Eye,
  Building2,
  Mountain,
  History,
  Brain,
  Route,
  Layers,
  BarChart3,
  MapPin,
  ClipboardCheck,
  Megaphone,
  Terminal,
  ListOrdered,
  Camera,
  Sparkles,
  GitBranch,
  Globe,
  Cloud,
  Send,
  Timer,
  CloudLightning,
  CheckCircle2,
  Shield,
  Handshake,
  LineChart,
  Zap,
  MailCheck,
  Navigation,
  Anchor,
  SlidersHorizontal,
} from "lucide-react";
import { ResqEmblem } from "./ResqEmblem";
import { ResilientImage } from "./ResilientImage";
import { AgencyBriefingModal } from "./AgencyBriefingModal";
import { RESQ_IMAGES } from "../data/resqData";

interface PlatformLandingProps {
  onLaunchCommandCentre: (initialUnit?: "overview" | "disaster-map" | "ai-agents") => void;
}

type GeoFilter = "sar" | "thermal" | "cutoffs" | "depots";

export const PlatformLanding: React.FC<PlatformLandingProps> = ({
  onLaunchCommandCentre,
}) => {
  const [selectedTarget, setSelectedTarget] = useState<"zone" | "bridge" | "craft">("zone");
  const [activePipelineIndex, setActivePipelineIndex] = useState(0);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(0);
  const [geoFilter, setGeoFilter] = useState<GeoFilter>("sar");
  const [compareMode, setCompareMode] = useState<"side-by-side" | "slider">("side-by-side");
  const [sliderPct, setSliderPct] = useState(52);
  const [briefingOpen, setBriefingOpen] = useState(false);

  const pipelineFeeds = [
    {
      name: "Optical Feeds (Landsat-9 / Sentinel-2)",
      metric: "420 MB/s",
      detail: "10m multispectral bands B2-B8A orthorectified with automated cloud-masking.",
      icon: Satellite,
      tone: "text-primary",
    },
    {
      name: "SAR Radar (RISAT-1A / Sentinel-1)",
      metric: "CLOUDLESS",
      detail: "C-Band & L-Band synthetic aperture radar penetrating cyclone cloud shields.",
      icon: Radar,
      tone: "text-secondary",
    },
    {
      name: "Tactical UAV Drone Telemetry",
      metric: "ACTIVE SWARM",
      detail: "Sub-5cm GSD RGB + thermal gimbal frames streamed at 32ms edge latency.",
      icon: Plane,
      tone: "text-tertiary-container",
    },
    {
      name: "Digital Elevation Models (DEM / GIS)",
      metric: "1M DEPTH",
      detail: "Hydrological flow accumulation & slope stability grids anchored to PostGIS.",
      icon: MapIcon,
      tone: "text-primary",
    },
  ];

  const heroTargetDetails = {
    zone: {
      title: "Critical Inundation Zone A-4",
      stat: "+4.2m Peak Depth",
      note: "100% SAR penetration across 14.8 km² delta basin; 42 rooftop beacons active.",
    },
    bridge: {
      title: "Damaged Infrastructure — Bridge 02",
      stat: "Structural Sever",
      note: "Span pylons 3–5 washed out; alternate heavy convoy reroute vectors computed.",
    },
    craft: {
      title: "Evacuation Craft Fleet",
      stat: "04 Units Active",
      note: "NDRF inflatable rescue boats navigating North Channel toward Cluster 14.",
    },
  };

  const capabilities = [
    {
      num: "01. Ingestion",
      title: "Multisource Data Integration",
      desc: "Ingests Sentinel, Landsat, ISRO Cartosat-3, and drone swarm streams via unified raster pipelines.",
      icon: RefreshCw,
      tone: "text-primary",
    },
    {
      num: "02. Computer Vision",
      title: "AI Object Detection",
      desc: "Fine-tuned YOLOv11 and Segment Anything Models (SAM) identify submerged transit, roofs, and stranded clusters.",
      icon: Eye,
      tone: "text-secondary",
    },
    {
      num: "03. Damage Matrix",
      title: "Automated Damage Assessment",
      desc: "Automated FEMA and Copernicus damage grading (Minor, Major, Destroyed) at sub-parcel structural precision.",
      icon: Building2,
      tone: "text-tertiary-container",
    },
    {
      num: "04. Topology",
      title: "Geospatial Intelligence",
      desc: "DEM digital elevation calculations, hydrological water runoff vectors, and landslide slip predictions.",
      icon: Mountain,
      tone: "text-primary",
    },
    {
      num: "05. Differential",
      title: "Multi-Temporal Change",
      desc: "Pixel-level delta extraction comparing pre-disaster baseline orbits with real-time post-event synthetic passes.",
      icon: History,
      tone: "text-secondary",
    },
    {
      num: "06. Agentic AI",
      title: "Agentic AI Coordination",
      desc: "Autonomous multi-agent orchestration reasoning through concurrent spatial vectors and life-critical triage.",
      icon: Brain,
      tone: "text-primary-container",
    },
    {
      num: "07. Logistics",
      title: "Intelligent Response Planning",
      desc: "Real-time dynamic rerouting, safe staging base allocation, and airdrop coordinate synthesis.",
      icon: Route,
      tone: "text-tertiary-container",
    },
    {
      num: "08. Visualization",
      title: "Geospatial 3D HUD",
      desc: "Interactive 3D digital twin terrain, flood depth heatmaps, and augmented commander tactical views.",
      icon: Layers,
      tone: "text-secondary",
    },
  ];

  const workflowSteps = [
    {
      step: "Step 01",
      title: "Collect",
      desc: "Optical satellites, SAR radar, and drone swarms downlink telemetry.",
      tag: "Input Stream",
      icon: Satellite,
      tone: "text-primary",
    },
    {
      step: "Step 02",
      title: "Analyze",
      desc: "Computer vision deep learning segments water bodies and structural damage.",
      tag: "Vision Parsing",
      icon: BarChart3,
      tone: "text-secondary",
    },
    {
      step: "Step 03",
      title: "Georeference",
      desc: "Sub-meter orthorectification projects detections onto GIS coordinates.",
      tag: "GIS Alignment",
      icon: MapPin,
      tone: "text-primary-container",
    },
    {
      step: "Step 04",
      title: "Assess",
      desc: "Categorical FEMA damage grading classifies hazard severities.",
      tag: "Impact Matrix",
      icon: ClipboardCheck,
      tone: "text-tertiary-container",
    },
    {
      step: "Step 05",
      title: "Coordinate",
      desc: "Autonomous multi-agent swarms reason over priorities and safety.",
      tag: "Agent Consensus",
      icon: Users,
      tone: "text-secondary",
    },
    {
      step: "Step 06",
      title: "Recommend",
      desc: "First-responder dispatch protocols and evacuation corridors generated.",
      tag: "Tactical Action",
      icon: Megaphone,
      tone: "text-primary",
    },
  ];

  const specializedAgents = [
    {
      code: "Agent 01",
      title: "Vision Analysis Agent",
      desc: "Executes multi-spectral raster decomposition, cloud masking, and segmented flood contour boundaries.",
      stack: "YOLOv11 + SAM-2",
      tone: "text-primary",
    },
    {
      code: "Agent 02",
      title: "Geospatial Intelligence Agent",
      desc: "Performs GIS coordinate transforms, EPSG projections, and overlays spatial cadastre layers.",
      stack: "GDAL / PostGIS / Rasterio",
      tone: "text-secondary",
    },
    {
      code: "Agent 03",
      title: "Damage Assessment Agent",
      desc: "Applies structural damage classifications against pre-disaster footprint indexes to rate integrity.",
      stack: "FEMA / Copernicus EMS",
      tone: "text-tertiary-container",
    },
    {
      code: "Agent 04",
      title: "Spatial Reasoning Agent",
      desc: "Models slope drainage directions, predicts secondary mudslide paths, and simulates hydraulic backflow.",
      stack: "Hydro-Spatial Physics Model",
      tone: "text-primary",
    },
    {
      code: "Agent 05",
      title: "Disaster Prioritization Agent",
      desc: "Calculates vulnerable population indices against isolation duration to rank rescue triage queues.",
      stack: "Multi-Factor Peril Scoring",
      tone: "text-tertiary-container",
    },
    {
      code: "Agent 06",
      title: "Emergency Response Planning Agent",
      desc: "Synthesizes navigable evacuation corridors and optimal airdrop points around active flood hazards.",
      stack: "Dynamic A* / Dijkstra GIS",
      tone: "text-secondary",
    },
  ];

  const geoOverlayData: Record<
    GeoFilter,
    { label: string; highlightTitle: string; highlightMeta: string; colorClass: string }
  > = {
    sar: {
      label: "SAR Extent",
      highlightTitle: "Safe Evacuation Corridor Alpha-9 Active",
      highlightMeta: "Traversable for heavy convoys · Gradient < 3% · 100% SAR Water Mask",
      colorClass: "text-secondary",
    },
    thermal: {
      label: "Thermal Signatures",
      highlightTitle: "42 High-Confidence Human Thermal Clusters",
      highlightMeta: "LWIR Signatures Verified · Rooftop & Vessel Beacons Locked",
      colorClass: "text-tertiary-container",
    },
    cutoffs: {
      label: "Road Cutoffs",
      highlightTitle: "08 Arterial Breaches & Bridge Washouts Flagged",
      highlightMeta: "Highway 66 & Silghat Causeway Marked Impassable (2.4m Depth)",
      colorClass: "text-error",
    },
    depots: {
      label: "Staging Depots",
      highlightTitle: "3 Elevated Staging Bases & Helipads Operational",
      highlightMeta: "Kaliabor Hospital Helipad & Relief Camp #2 at 100% Reserve Power",
      colorClass: "text-primary",
    },
  };

  return (
    <div id="top" className="min-h-screen bg-surface text-on-surface tactical-dot-bg flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded focus:bg-primary-container focus:text-on-primary focus:font-display focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-20 bg-surface/90 backdrop-blur-md border-b border-outline-variant/40">
        <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded"
          >
            <ResqEmblem className="w-8 h-8 shrink-0" />
            <span className="font-display text-lg font-bold tracking-wider uppercase text-on-surface">
              RESQ AI
            </span>
          </a>

          {/* Zone 2: 5 Single-Line Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-on-surface-variant"
          >
            <a
              href="#about"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#capabilities"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#multi-agent-ai"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Multi-Agent AI
            </a>
            <a
              href="#impact"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Impact
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onLaunchCommandCentre("overview")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary-container text-on-primary font-display text-xs font-bold uppercase tracking-wider shadow-[0_0_16px_rgba(0,217,255,0.35)] hover:bg-primary transition-colors whitespace-nowrap shrink-0"
            >
              <span>Launch Command Centre</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* 1. HERO SECTION */}
        <section className="relative w-full px-6 py-12 lg:py-16 overflow-hidden bg-surface-container-lowest">
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
          <div className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-secondary/10 blur-[140px] pointer-events-none" />

          <div className="max-w-7xl mx-auto flex flex-col gap-8 relative z-10">
            {/* Unboxed Telemetry Eyebrow */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-primary">
              <span>Agentic AI</span>
              <span aria-hidden="true" className="text-outline">
                ·
              </span>
              <span>Satellite Intelligence</span>
              <span aria-hidden="true" className="text-outline">
                ·
              </span>
              <span>Disaster Response</span>
              <span aria-hidden="true" className="text-outline hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-secondary">
                <Satellite className="w-3.5 h-3.5" />
                <span>Orbit: NISAR / Sentinel-1 SAR (L-Band Active)</span>
              </span>
            </div>

            {/* Headline + Value Subtitle */}
            <div className="space-y-4 max-w-4xl">
              <h1
                className="font-display font-bold tracking-tight text-on-surface leading-[1.12]"
                style={{ fontSize: "clamp(2.25rem, 4vw, 3.35rem)", textWrap: "balance" }}
              >
                See the Disaster.{" "}
                <span className="text-primary-container">Understand the Impact.</span>{" "}
                Plan the Response.
              </h1>
              <p className="text-base lg:text-lg text-on-surface-variant max-w-3xl leading-relaxed">
                An AI-powered disaster intelligence platform combining satellite
                imagery, UAV synthetic feeds, and geospatial intelligence to
                detect affected areas, quantify structural damage, and synthesize
                autonomous emergency orchestrations in real time.
              </p>
            </div>

            {/* Action Row + Telemetry Metrics */}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onLaunchCommandCentre("overview")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded bg-primary-container text-on-primary font-display text-sm font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(0,217,255,0.35)] hover:bg-primary transition-colors whitespace-nowrap"
              >
                <span>Explore Command Centre</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#workflow"
                className="inline-flex items-center gap-2 px-6 py-3 rounded bg-surface-container-high hover:bg-surface-variant text-secondary font-display text-sm font-semibold uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Discover How It Works</span>
              </a>

              <div className="flex flex-wrap items-center gap-4 lg:pl-4 font-mono text-xs tabular-nums text-on-surface-variant">
                <span className="text-primary">LAT: 19.0760° N, LON: 72.8777° E</span>
                <span aria-hidden="true" className="text-outline">
                  ·
                </span>
                <span className="text-tertiary-container">
                  Surface Water Inundation: +340%
                </span>
                <span aria-hidden="true" className="text-outline">
                  ·
                </span>
                <span className="text-secondary">AI Confidence: 98.4%</span>
              </div>
            </div>

            {/* Hero Visual Showcase: HUD Framed Satellite Inundation Telemetry View */}
            <div className="relative w-full rounded-xl overflow-hidden bg-surface-container-high border border-outline-variant/40 shadow-2xl">
              <div className="relative w-full aspect-[16/9] lg:aspect-[21/9] overflow-hidden">
                <ResilientImage
                  src={RESQ_IMAGES.heroFloodedDelta}
                  alt="Cinematic flooded river basin satellite telemetry view with tactical HUD overlay"
                  fallbackTitle="Delta Flooded Basin Telemetry"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-black/15 to-transparent pointer-events-none" />

                {/* Upper HUD Marks */}
                <div className="hidden sm:flex absolute top-4 left-4 items-center gap-2 font-mono text-xs text-primary bg-surface-container-lowest/85 backdrop-blur px-3 py-1.5 rounded border border-outline-variant/40">
                  <span>GRID: DELTA-7749 · ORTHORECTIFIED EO-SAR</span>
                </div>
                <div className="hidden sm:flex absolute top-4 right-4 items-center gap-2 font-mono text-xs text-secondary bg-surface-container-lowest/85 backdrop-blur px-3 py-1.5 rounded border border-outline-variant/40">
                  <span>SWARM CONSENSUS: 6 AGENTS SYNCHRONIZED</span>
                </div>

                {/* Clickable Target Bounding Box 1: Zone A-4 */}
                <button
                  type="button"
                  onClick={() => setSelectedTarget("zone")}
                  aria-pressed={selectedTarget === "zone"}
                  className={`absolute top-[24%] left-[18%] w-[26%] h-[34%] rounded p-2 flex flex-col justify-between text-left transition-all cursor-pointer border ${
                    selectedTarget === "zone"
                      ? "bg-primary-container/20 border-primary-container shadow-[0_0_20px_rgba(0,217,255,0.4)]"
                      : "bg-primary-container/10 border-primary-container/50 hover:bg-primary-container/15"
                  }`}
                >
                  <span className="sr-only">Inspect critical inundation target: </span>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-primary font-mono text-[11px] bg-surface-container-lowest/90 px-2 py-0.5 rounded">
                    <span>Zone A-4</span>
                    <span className="text-tertiary-container font-bold tabular-nums">
                      +4.2m Peak
                    </span>
                  </div>
                  <div className="hidden md:block text-secondary font-mono text-[10px] self-end bg-surface-container-lowest/90 px-2 py-0.5 rounded">
                    100% SAR Penetration
                  </div>
                </button>

                {/* Clickable Target Bounding Box 2: Bridge 02 */}
                <button
                  type="button"
                  onClick={() => setSelectedTarget("bridge")}
                  aria-pressed={selectedTarget === "bridge"}
                  className={`absolute bottom-[24%] right-[20%] w-[28%] h-[30%] rounded p-2 flex flex-col justify-between text-left transition-all cursor-pointer border ${
                    selectedTarget === "bridge"
                      ? "bg-tertiary-container/20 border-tertiary-container shadow-[0_0_20px_rgba(255,184,123,0.4)]"
                      : "bg-tertiary-container/10 border-tertiary-container/50 hover:bg-tertiary-container/15"
                  }`}
                >
                  <span className="sr-only">Inspect damaged infrastructure target: </span>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-tertiary-container font-mono text-[11px] bg-surface-container-lowest/90 px-2 py-0.5 rounded">
                    <span>Bridge 02</span>
                    <span className="text-error font-bold">Structural Sever</span>
                  </div>
                  <div className="hidden md:block text-primary font-mono text-[10px] bg-surface-container-lowest/90 px-2 py-0.5 rounded self-start">
                    Reroute Vectors Computed
                  </div>
                </button>

                {/* Clickable Target Pin: Evacuation Craft */}
                <button
                  type="button"
                  onClick={() => setSelectedTarget("craft")}
                  aria-pressed={selectedTarget === "craft"}
                  className={`hidden sm:flex absolute bottom-[14%] left-[44%] items-center gap-2 px-3 py-1.5 rounded backdrop-blur font-mono text-xs transition-all cursor-pointer border ${
                    selectedTarget === "craft"
                      ? "bg-surface-container-lowest border-secondary text-secondary shadow-[0_0_16px_rgba(68,221,194,0.4)]"
                      : "bg-surface-container-lowest/90 border-outline-variant/50 text-secondary hover:border-secondary"
                  }`}
                >
                  <span className="sr-only">Inspect fleet target: </span>
                  <Anchor className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Evacuation Craft: 04 Units Active</span>
                </button>
              </div>

              {/* HUD Bottom Inspector Bar */}
              <div className="w-full bg-surface-container-low px-4 py-3 border-t border-outline-variant/30 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-on-surface-variant tabular-nums">
                  <span>
                    <strong className="text-primary">Selected Target:</strong>{" "}
                    {heroTargetDetails[selectedTarget].title} ({heroTargetDetails[selectedTarget].stat})
                  </span>
                  <span className="hidden xl:inline text-outline">·</span>
                  <span className="hidden xl:inline">
                    {heroTargetDetails[selectedTarget].note}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs text-primary shrink-0 tabular-nums">
                  <ShieldCheck className="w-4 h-4 text-secondary" />
                  <span>EO Sensor: Cartosat-3 / RISAT-1A · 0.28m GSD</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ABOUT SECTION */}
        <section id="about" className="w-full px-6 py-16 bg-surface">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="text-primary font-mono text-xs uppercase tracking-widest">
                  About the RESQ Initiative
                </div>
                <h2 className="font-display text-3xl font-semibold text-on-surface leading-tight">
                  Turning Disaster Data into{" "}
                  <span className="text-primary">Life-Saving Intelligence</span>
                </h2>
                <p className="text-base text-on-surface-variant leading-relaxed">
                  In sudden-onset disasters—cyclones, catastrophic floods,
                  seismic disruptions—critical time is lost deciphering
                  fragmented earth observation streams. RESQ AI transforms raw
                  orbital and aerial feeds into verifiable ground-truth action
                  vectors for first responders within minutes.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-lg bg-surface-container border border-outline-variant/30 space-y-2">
                  <Gauge className="w-6 h-6 text-primary" />
                  <h3 className="font-display text-base font-semibold text-on-surface">
                    Rapid Ingestion
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Real-time downlink of optical, SAR radar, and drone streams
                    with sub-minute ingestion pipelines.
                  </p>
                </div>
                <div className="p-5 rounded-lg bg-surface-container border border-outline-variant/30 space-y-2">
                  <Cpu className="w-6 h-6 text-secondary" />
                  <h3 className="font-display text-base font-semibold text-on-surface">
                    Agentic Precision
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Autonomous multi-agent consensus algorithms cross-verifying
                    damage before human dispatch.
                  </p>
                </div>
                <div className="p-5 rounded-lg bg-surface-container border border-outline-variant/30 space-y-2">
                  <ShieldCheck className="w-6 h-6 text-tertiary-container" />
                  <h3 className="font-display text-base font-semibold text-on-surface">
                    Zero Hallucination
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Deterministic spatial coordinate anchoring bound to GDAL and
                    GIS ground topology.
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Data Fusion Pipeline */}
            <div className="lg:col-span-5 p-6 rounded-xl bg-surface-container-high border border-outline-variant/40 flex flex-col justify-between gap-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ResqEmblem className="w-7 h-7" />
                  <span className="font-display text-lg font-semibold text-on-surface">
                    Data Fusion Pipeline
                  </span>
                </div>
                <span className="font-mono text-xs text-secondary tabular-nums">
                  4 Streams Linked
                </span>
              </div>

              <div className="space-y-2 font-mono text-xs">
                {pipelineFeeds.map((feed, idx) => {
                  const Icon = feed.icon;
                  const active = activePipelineIndex === idx;
                  return (
                    <button
                      key={feed.name}
                      type="button"
                      onClick={() => setActivePipelineIndex(idx)}
                      className={`w-full p-3 rounded flex items-center justify-between text-left transition-colors border ${
                        active
                          ? "bg-surface-container-lowest border-primary-container/60"
                          : "bg-surface-container-lowest/70 border-outline-variant/20 hover:border-outline-variant/50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-on-surface min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${feed.tone}`} />
                        <span className="truncate">{feed.name}</span>
                      </div>
                      <span className="text-secondary shrink-0 ml-2 tabular-nums">
                        {feed.metric}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded bg-surface-container border border-outline-variant/30 space-y-1">
                <div className="font-display text-sm font-semibold text-primary">
                  RESQ Neural Ingestion Engine
                </div>
                <p className="text-xs text-on-surface-variant">
                  {pipelineFeeds[activePipelineIndex].detail}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. THE CHALLENGE */}
        <section className="w-full px-6 py-16 bg-surface-container-low">
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-3 text-center max-w-3xl mx-auto">
              <div className="text-error font-mono text-xs uppercase tracking-widest font-semibold">
                Operational Friction in Disaster Theater
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                Every Disaster Creates Critical Information Gaps
              </h2>
              <p className="text-base text-on-surface-variant">
                Conventional emergency response models rely on delayed visual
                surveys and fragmented phone chains, costing precious hours when
                survivability curves drop sharply.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  title: "Fragmented Data Sources",
                  desc: "Satellite feeds, ground radio reports, and municipal databases remain locked in non-interoperable silos.",
                  icon: Database,
                  tone: "text-tertiary-container",
                },
                {
                  title: "Cloud Cover Blindness",
                  desc: "Monsoon cloudbursts and cyclone shields render standard optical earth imagery opaque for days.",
                  icon: CloudOff,
                  tone: "text-primary",
                },
                {
                  title: "Latency in Assessment",
                  desc: "Traditional manual ground inspections require 48 to 72 hours just to map structural destruction.",
                  icon: Hourglass,
                  tone: "text-error",
                },
                {
                  title: "Misallocated Resources",
                  desc: "Relief assets and boats are routed based on guesswork rather than empirical population peril.",
                  icon: Users,
                  tone: "text-tertiary-container",
                },
                {
                  title: "Infrastructure Bottlenecks",
                  desc: "Unmonitored bridge collapses and mudslides strand first responders en route.",
                  icon: AlertTriangle,
                  tone: "text-error",
                },
                {
                  title: "Lack of Coordination",
                  desc: "Civil defense, fire brigades, and air-relief squads execute plans with divergent priorities.",
                  icon: Network,
                  tone: "text-secondary",
                },
                {
                  title: "Cognitive Telemetry Overload",
                  desc: "Commanders face raw geospatial files and sensor dumps without clear synthetic recommendations.",
                  icon: BellOff,
                  tone: "text-primary",
                  span: "md:col-span-2",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className={`p-5 rounded-lg bg-surface-container border border-outline-variant/30 space-y-2.5 ${
                      item.span ?? ""
                    }`}
                  >
                    <div className="w-9 h-9 rounded bg-surface-container-high flex items-center justify-center">
                      <Icon className={`w-5 h-5 ${item.tone}`} />
                    </div>
                    <h3 className="font-display text-base font-semibold text-on-surface">
                      {item.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="w-full p-5 rounded-xl bg-surface-container-high border border-outline-variant/40 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ArrowLeftRight className="w-7 h-7 text-secondary shrink-0" />
                <div>
                  <div className="font-display text-base font-semibold text-on-surface">
                    Bridging the Gap
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    From Fragmented Sensory Chaos to Actionable Autonomous
                    Situational Awareness.
                  </p>
                </div>
              </div>
              <div className="font-mono text-xs text-primary bg-surface-container-lowest px-4 py-2 rounded border border-outline-variant/40 tabular-nums">
                TIME-TO-ACTION REDUCED FROM 48H TO 12 MIN
              </div>
            </div>
          </div>
        </section>

        {/* 4. CORE CAPABILITIES */}
        <section id="capabilities" className="w-full px-6 py-16 bg-surface">
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2">
              <div className="text-secondary font-mono text-xs uppercase tracking-widest font-semibold">
                Orbital-to-Tactical Intelligence Engine
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                One Platform. Multiple Layers of Disaster Intelligence.
              </h2>
              <p className="text-base text-on-surface-variant max-w-3xl">
                Eight synchronized deep-tech capabilities engineered to process
                complex remote sensing data into precise, actionable life-safety
                decisions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {capabilities.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.num}
                    className="p-5 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-2.5 hover:bg-surface-container transition-colors"
                  >
                    <div className={`flex items-center justify-between ${cap.tone}`}>
                      <span className="font-mono text-xs font-semibold">
                        {cap.num}
                      </span>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-on-surface">
                      {cap.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. HOW IT WORKS */}
        <section
          id="workflow"
          className="w-full px-6 py-16 bg-surface-container-lowest"
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2 text-center max-w-3xl mx-auto">
              <div className="text-primary font-mono text-xs uppercase tracking-widest font-semibold">
                Operational Lifecycle
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                From Orbital Acquisition to Rapid Tactical Deployment
              </h2>
              <p className="text-base text-on-surface-variant">
                A continuous, low-latency 6-stage telemetry-to-tactics pipeline
                delivering reliable ground insights.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
              {workflowSteps.map((ws, idx) => {
                const Icon = ws.icon;
                const active = activeWorkflowStep === idx;
                return (
                  <button
                    key={ws.step}
                    type="button"
                    onClick={() => setActiveWorkflowStep(idx)}
                    className={`p-4 rounded-lg text-left flex flex-col justify-between gap-4 transition-colors border ${
                      active
                        ? "bg-surface-container-high border-primary-container"
                        : "bg-surface-container-low border-outline-variant/30 hover:bg-surface-container"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className={`flex items-center justify-between ${ws.tone}`}>
                        <span className="font-mono text-xs font-semibold">
                          {ws.step}
                        </span>
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="font-display text-base font-semibold text-on-surface">
                        {ws.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        {ws.desc}
                      </p>
                    </div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-secondary">
                      {ws.tag}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. MULTI-AGENT AI INTELLIGENCE */}
        <section id="multi-agent-ai" className="w-full px-6 py-16 bg-surface">
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2 text-center max-w-3xl mx-auto">
              <div className="text-primary font-mono text-xs uppercase tracking-widest">
                Autonomous Orchestration Architecture
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                Specialized Agents. Unified Disaster Intelligence.
              </h2>
              <p className="text-base text-on-surface-variant">
                RESQ AI employs 6 domain-specific agents cooperating via
                consensus protocols to eliminate false positives in critical
                emergencies.
              </p>
            </div>

            <div className="p-6 lg:p-8 rounded-2xl bg-surface-container-low border border-outline-variant/30 space-y-8">
              <div className="max-w-md mx-auto p-5 rounded-xl bg-surface-container-highest border border-primary-container/30 text-center space-y-2">
                <div className="flex items-center justify-center gap-2 text-secondary">
                  <Network className="w-5 h-5" />
                  <span className="font-display text-base font-semibold">
                    RESQ Master Orchestrator Core
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant">
                  Coordinates cross-agent reasoning loops, verifies confidence
                  intervals, and synthesizes tactical dispatch outputs.
                </p>
                <div className="font-mono text-[11px] text-primary">
                  Multimodal LLM Backbone · Consensus Threshold &gt; 95%
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {specializedAgents.map((agent) => (
                  <div
                    key={agent.code}
                    className="p-5 rounded-xl bg-surface-container border border-outline-variant/30 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className={`font-semibold ${agent.tone}`}>
                          {agent.code}
                        </span>
                        <span className="text-secondary">Active</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-on-surface">
                        {agent.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        {agent.desc}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-outline-variant/20 font-mono text-[11px] text-outline">
                      Model Stack: {agent.stack}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. GEOSPATIAL DISASTER INTELLIGENCE */}
        <section
          id="geospatial-intel"
          className="w-full px-6 py-16 bg-surface-container-low"
        >
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1">
                <div className="text-secondary font-mono text-xs uppercase tracking-widest font-semibold">
                  Situational Spatial Mapping
                </div>
                <h2 className="font-display text-3xl font-semibold text-on-surface">
                  Understand Where It Happened and What Is Affected
                </h2>
              </div>

              {/* Interactive Layer Segmented Control */}
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container-lowest border border-outline-variant/30">
                {(
                  [
                    ["sar", "SAR Extent"],
                    ["thermal", "Thermal Signatures"],
                    ["cutoffs", "Road Cutoffs"],
                    ["depots", "Staging Depots"],
                  ] as [GeoFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={geoFilter === key}
                    onClick={() => setGeoFilter(key)}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      geoFilter === key
                        ? "bg-primary-container text-on-primary font-semibold"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-surface-container-highest border border-outline-variant/40 p-4 space-y-4">
              <div className="relative w-full h-96 rounded-xl overflow-hidden flex flex-col justify-between p-4">
                <ResilientImage
                  src={RESQ_IMAGES.brahmaputraMap}
                  alt="Brahmaputra River Basin satellite situational map"
                  fallbackTitle="Brahmaputra River Basin"
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${
                    geoFilter === "thermal"
                      ? "hue-rotate-180 contrast-125 saturate-150"
                      : geoFilter === "sar"
                      ? "brightness-90 contrast-110"
                      : "brightness-95"
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/80 via-transparent to-surface-container-lowest/50 pointer-events-none" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                  <div className="bg-surface-container-lowest/90 backdrop-blur px-3 py-1.5 rounded font-mono text-xs text-primary border border-outline-variant/40">
                    GEO-CENTER: 26.2006° N, 92.9376° E · BRAHMAPUTRA DELTA
                  </div>
                  <div className="bg-surface-container-lowest/90 backdrop-blur px-3 py-1.5 rounded font-mono text-xs text-secondary border border-outline-variant/40">
                    Layer: {geoOverlayData[geoFilter].label}
                  </div>
                </div>

                <div className="relative z-10 self-center bg-surface-container-lowest/90 backdrop-blur px-5 py-3 rounded-lg border border-outline-variant/50 text-center space-y-1 shadow-xl">
                  <div
                    className={`font-display text-base font-semibold flex items-center justify-center gap-2 ${geoOverlayData[geoFilter].colorClass}`}
                  >
                    <Navigation className="w-4 h-4" />
                    <span>{geoOverlayData[geoFilter].highlightTitle}</span>
                  </div>
                  <p className="font-mono text-xs text-on-surface-variant">
                    {geoOverlayData[geoFilter].highlightMeta}
                  </p>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-on-surface-variant tabular-nums">
                  <span className="bg-surface-container-lowest/90 px-3 py-1 rounded">
                    Elevation Range: 14m – 88m AMSL
                  </span>
                  <span className="bg-surface-container-lowest/90 px-3 py-1 rounded">
                    Scale: 1:25,000 Dynamic HUD
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded bg-surface-container border border-outline-variant/30">
                  <div className="font-mono text-xs text-on-surface font-semibold">
                    Zone A: Severe Flooding
                  </div>
                  <p className="text-xs text-error mt-1 tabular-nums">
                    4.2m Water Level Inundation
                  </p>
                </div>
                <div className="p-3.5 rounded bg-surface-container border border-outline-variant/30">
                  <div className="font-mono text-xs text-on-surface font-semibold">
                    Zone B: Cut-Off Community
                  </div>
                  <p className="text-xs text-tertiary-container mt-1 tabular-nums">
                    340 Persons Isolated · Airdrop Req.
                  </p>
                </div>
                <div className="p-3.5 rounded bg-surface-container border border-outline-variant/30">
                  <div className="font-mono text-xs text-on-surface font-semibold">
                    Critical Infrastructure
                  </div>
                  <p className="text-xs text-secondary mt-1">
                    Metro Hospital 04: Dry / Power On
                  </p>
                </div>
                <div className="p-3.5 rounded bg-surface-container border border-outline-variant/30">
                  <div className="font-mono text-xs text-on-surface font-semibold">
                    Obstruction: Hwy 66
                  </div>
                  <p className="text-xs text-error mt-1">
                    Submerged &amp; Impassable
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. MULTI-TEMPORAL DISASTER ANALYSIS */}
        <section className="w-full px-6 py-16 bg-surface">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="text-primary font-mono text-xs uppercase tracking-widest font-semibold">
                  Temporal Change Detection
                </div>
                <h2 className="font-display text-3xl font-semibold text-on-surface">
                  Don't Just Observe the Disaster. Track Its Evolution.
                </h2>
                <p className="text-base text-on-surface-variant">
                  Pixel-differential algorithms evaluate historical optical
                  baselines against post-impact SAR radar orbits to delineate
                  flood breach boundaries.
                </p>
              </div>

              <div
                role="group"
                aria-label="Comparison view mode"
                className="flex items-center gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant/30 self-start"
              >
                <button
                  type="button"
                  aria-pressed={compareMode === "side-by-side"}
                  onClick={() => setCompareMode("side-by-side")}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    compareMode === "side-by-side"
                      ? "bg-primary-container text-on-primary font-semibold"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Side-by-Side
                </button>
                <button
                  type="button"
                  aria-pressed={compareMode === "slider"}
                  onClick={() => setCompareMode("slider")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    compareMode === "slider"
                      ? "bg-primary-container text-on-primary font-semibold"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Swipe Comparison</span>
                </button>
              </div>
            </div>

            {compareMode === "side-by-side" ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl bg-surface-container-high border border-outline-variant/30 space-y-3">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-on-surface font-semibold">
                      T-0 · Pre-Disaster Baseline
                    </span>
                    <span className="text-primary">Sentinel-2 Optical</span>
                  </div>
                  <div className="relative w-full h-80 rounded-lg overflow-hidden bg-surface-container">
                    <ResilientImage
                      src={RESQ_IMAGES.baselineRiverBasin}
                      alt="Pre-disaster lush green agricultural river delta"
                      fallbackTitle="T-0 Pre-Disaster Baseline"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-3 left-3 bg-surface-container-lowest/90 px-3 py-1 rounded font-mono text-xs text-on-surface">
                      Timestamp: 7 Days Prior · Waterway Nominal
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 font-mono text-xs text-on-surface-variant tabular-nums">
                    <div className="p-2.5 rounded bg-surface-container">
                      Surface Water: 4.8% of Sector
                    </div>
                    <div className="p-2.5 rounded bg-surface-container">
                      Infrastructure Integrity: 100%
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-surface-container-high border border-outline-variant/30 space-y-3">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-error font-semibold">
                      T+24H · Post-Event Inundation
                    </span>
                    <span className="text-secondary">Radarsat &amp; Sentinel-1 SAR</span>
                  </div>
                  <div className="relative w-full h-80 rounded-lg overflow-hidden bg-surface-container">
                    <ResilientImage
                      src={RESQ_IMAGES.postSarInundation}
                      alt="Post-event SAR false-color flood inundation composite"
                      fallbackTitle="T+24H Post-Event SAR"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 right-3 bg-error-container text-on-error-container font-mono text-xs px-3 py-1 rounded tabular-nums">
                      Flood Extension: +84% Volume
                    </div>
                    <div className="absolute bottom-3 left-3 bg-surface-container-lowest/90 px-3 py-1 rounded font-mono text-xs text-primary tabular-nums">
                      Post-Breach Delta: 18,420 Hectares Submerged
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 font-mono text-xs tabular-nums">
                    <div className="p-2.5 rounded bg-surface-container text-tertiary-container">
                      Breach Locations: 08 Identified
                    </div>
                    <div className="p-2.5 rounded bg-surface-container text-secondary">
                      SAR Radar Penetration: 100% Cloudless
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-surface-container-high border border-outline-variant/30 space-y-4">
                <div className="relative w-full h-96 rounded-lg overflow-hidden select-none">
                  <ResilientImage
                    src={RESQ_IMAGES.postSarInundation}
                    alt="Post-disaster SAR flood extent"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
                  >
                    <ResilientImage
                      src={RESQ_IMAGES.baselineRiverBasin}
                      alt="Pre-disaster baseline optical capture"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-primary-container shadow-[0_0_12px_#00d9ff]"
                    style={{ left: `${sliderPct}%` }}
                  />
                  <div className="absolute top-3 left-3 bg-surface-container-lowest/90 px-3 py-1 rounded font-mono text-xs text-primary">
                    T-0 Baseline (Optical)
                  </div>
                  <div className="absolute top-3 right-3 bg-surface-container-lowest/90 px-3 py-1 rounded font-mono text-xs text-secondary">
                    T+24H Post-Event (SAR)
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs text-on-surface-variant shrink-0">
                    Baseline
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={sliderPct}
                    onChange={(e) => setSliderPct(Number(e.target.value))}
                    aria-label="Temporal comparison swipe slider"
                    className="w-full accent-primary-container cursor-pointer"
                  />
                  <span className="font-mono text-xs text-secondary shrink-0">
                    Post-SAR
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 9. SATELLITE & SPACE TECHNOLOGY */}
        <section className="w-full px-6 py-16 bg-surface-container-lowest">
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2 text-center max-w-3xl mx-auto">
              <div className="text-secondary font-mono text-xs uppercase tracking-widest font-semibold">
                Spaceborne Sensing Architecture
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                Connecting Earth Observation with Intelligent Disaster Response
              </h2>
              <p className="text-base text-on-surface-variant">
                Combining diverse remote sensing payloads to guarantee
                persistent situational awareness across night, torrential cloud
                bursts, and hazardous weather.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-6 rounded-xl bg-surface-container border border-outline-variant/30 space-y-3">
                <div className="w-11 h-11 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                  <Camera className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-semibold text-on-surface">
                  Optical Satellite Imagery
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  High-resolution RGB and multi-spectral sensors provide
                  detailed surface inspections for structural collapses,
                  washed-out bridge decks, and stranded vehicles.
                </p>
                <div className="pt-1 font-mono text-[11px] text-primary">
                  Cartosat-3 · SPOT · Sentinel-2
                </div>
              </div>

              <div className="p-6 rounded-xl bg-surface-container border border-outline-variant/30 space-y-3">
                <div className="w-11 h-11 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary">
                  <Radar className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-semibold text-on-surface">
                  Synthetic Aperture Radar (SAR)
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Active microwave radar operating across C-Band and L-Band
                  wavelengths penetrates heavy storm clouds, dense smoke, and
                  nighttime darkness to delineate water extent.
                </p>
                <div className="pt-1 font-mono text-[11px] text-secondary">
                  RISAT-1A · NISAR · Sentinel-1
                </div>
              </div>

              <div className="p-6 rounded-xl bg-surface-container border border-outline-variant/30 space-y-3">
                <div className="w-11 h-11 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary-container">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-semibold text-on-surface">
                  Hyperspectral Imagery
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Hundreds of contiguous narrow spectral bands identify chemical
                  contaminant dispersions, soil moisture saturation levels, and
                  vegetation stress for post-event sanitary triage.
                </p>
                <div className="pt-1 font-mono text-[11px] text-tertiary-container">
                  PRISMA · EnMAP · HYP-1
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-surface-container-high border border-outline-variant/40 flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-3xl">
                <div className="text-primary font-mono text-xs uppercase tracking-wider">
                  National Space Alliance Protocol
                </div>
                <h3 className="font-display text-lg font-semibold text-on-surface">
                  ISRO Disaster Management Support Programme (DMSP) &amp; NISAR
                  Pipeline
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Engineered to ingest telemetry feeds natively from ISRO
                  Bhuvan, MOSDAC, Cartosat-3 sub-meter channels, and NASA-ISRO
                  SAR (NISAR) sweeps for dual-frequency L/S band monitoring.
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-3 tabular-nums">
                <div className="px-4 py-2.5 rounded bg-surface-container-lowest border border-outline-variant/30 text-center">
                  <div className="text-secondary font-display text-base font-bold">
                    NISAR-READY
                  </div>
                  <div className="text-on-surface-variant font-mono text-[11px]">
                    L &amp; S Band Sync
                  </div>
                </div>
                <div className="px-4 py-2.5 rounded bg-surface-container-lowest border border-outline-variant/30 text-center">
                  <div className="text-primary font-display text-base font-bold">
                    &lt; 15 MIN
                  </div>
                  <div className="text-on-surface-variant font-mono text-[11px]">
                    Downlink Latency
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10. COMMAND CENTRE PREVIEW */}
        <section id="command-centre" className="w-full px-6 py-16 bg-surface">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="text-primary font-mono text-xs uppercase tracking-widest font-semibold">
                  Tactical Commander Cockpit
                </div>
                <h2 className="font-display text-3xl font-semibold text-on-surface">
                  Command Centre: Unified View of the Disaster Theater
                </h2>
                <p className="text-base text-on-surface-variant">
                  Real-time incident management dashboard designed for crisis
                  coordinators to track triage priorities, asset dispatches, and
                  agentic reasoning streams simultaneously.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchCommandCentre("overview")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary-container text-on-primary font-display text-sm font-semibold hover:bg-primary transition-colors self-start whitespace-nowrap"
              >
                <span>Open Full Command Centre</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-5 space-y-5 shadow-2xl">
              <div className="p-4 rounded-xl bg-surface-container-high border border-outline-variant/30 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-base font-semibold text-on-surface">
                    Active Incident: Cyclone Vajra — Delta Sector Inundation
                  </div>
                  <div className="font-mono text-xs text-on-surface-variant">
                    Incident ID: #DIS-2025-089A · Location: Brahmaputra Basin
                  </div>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                  <span className="text-error font-bold">
                    Severity: Critical Cat-4
                  </span>
                  <span className="text-outline">·</span>
                  <span className="text-primary">T+18H Post-Landfall</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
                <div className="p-4 rounded-lg bg-surface-container-highest border border-outline-variant/30 space-y-1">
                  <div className="font-mono text-xs text-on-surface-variant">
                    Affected Population
                  </div>
                  <div className="font-display text-3xl font-bold text-primary">
                    142,800
                  </div>
                  <div className="text-xs text-secondary">
                    Verified across 38 Gram Panchayats
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-surface-container-highest border border-outline-variant/30 space-y-1">
                  <div className="font-mono text-xs text-on-surface-variant">
                    Submerged Structures
                  </div>
                  <div className="font-display text-3xl font-bold text-tertiary-container">
                    1,840
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    412 Critical / Major Damage
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-surface-container-highest border border-outline-variant/30 space-y-1">
                  <div className="font-mono text-xs text-on-surface-variant">
                    Stranded Clusters
                  </div>
                  <div className="font-display text-3xl font-bold text-error">
                    42
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    High-peril rooftop beacons
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-surface-container-highest border border-outline-variant/30 space-y-1">
                  <div className="font-mono text-xs text-on-surface-variant">
                    Operational Rescue Assets
                  </div>
                  <div className="font-display text-3xl font-bold text-secondary">
                    38 / 12
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    38 Inflatable Boats · 12 Helos
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 p-4 rounded-xl bg-surface-container border border-outline-variant/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-primary font-display text-base font-semibold">
                      <Terminal className="w-4 h-4" />
                      <span>Live AI Agent Execution Feed</span>
                    </div>
                    <span className="font-mono text-xs text-secondary">
                      Streaming Sync
                    </span>
                  </div>
                  <div className="space-y-2 font-mono text-xs">
                    <div className="p-2.5 rounded bg-surface-container-lowest text-on-surface-variant">
                      <span className="text-primary font-bold">[14:02:11]</span>{" "}
                      <span className="text-primary">[DAMAGE AGENT]</span> Flagged
                      Sector 4 bridge collapse; integrity rating degraded to 0.08.
                    </div>
                    <div className="p-2.5 rounded bg-surface-container-lowest text-on-surface-variant">
                      <span className="text-primary font-bold">[14:02:44]</span>{" "}
                      <span className="text-secondary">[SPATIAL REASONING]</span>{" "}
                      Ambulance Unit 7 rerouted via Ridge Road (+4 min, 0% water risk).
                    </div>
                    <div className="p-2.5 rounded bg-surface-container-lowest text-on-surface-variant">
                      <span className="text-primary font-bold">[14:03:02]</span>{" "}
                      <span className="text-tertiary-container">[TRIAGE AGENT]</span>{" "}
                      Upgraded Coastal Care Home to Priority-1 (rise &gt; 0.6m/hr).
                    </div>
                    <div className="p-2.5 rounded bg-surface-container-lowest text-on-surface-variant">
                      <span className="text-primary font-bold">[14:03:39]</span>{" "}
                      <span className="text-secondary">[MASTER ORCHESTRATOR]</span>{" "}
                      Multi-agent consensus achieved (Score: 0.982). Dispatches pushed to NDRF.
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 p-4 rounded-xl bg-surface-container border border-outline-variant/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-tertiary-container font-display text-base font-semibold">
                      <ListOrdered className="w-4 h-4" />
                      <span>Rescue Priority Queue</span>
                    </div>
                    <span className="font-mono text-xs text-primary">
                      Ranked by Peril
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded bg-surface-container-lowest flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-semibold text-error">
                          #1 Coastal Care Home
                        </div>
                        <div className="font-mono text-xs text-on-surface-variant tabular-nums">
                          84 Patients · 1.9m Depth · Helo Req.
                        </div>
                      </div>
                      <span className="font-mono text-xs text-error font-bold shrink-0">
                        Dispatched
                      </span>
                    </div>
                    <div className="p-3 rounded bg-surface-container-lowest flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-semibold text-tertiary-container">
                          #2 Ward 9 Community Shelter
                        </div>
                        <div className="font-mono text-xs text-on-surface-variant tabular-nums">
                          210 Citizens · 6h Rations · Boat 03
                        </div>
                      </div>
                      <span className="font-mono text-xs text-tertiary-container font-bold shrink-0">
                        En Route
                      </span>
                    </div>
                    <div className="p-3 rounded bg-surface-container-lowest flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-semibold text-primary">
                          #3 Substation Island 08
                        </div>
                        <div className="font-mono text-xs text-on-surface-variant tabular-nums">
                          12 Engineers · Dry Perimeter
                        </div>
                      </div>
                      <span className="font-mono text-xs text-on-surface-variant shrink-0">
                        Queued
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 11. TECHNOLOGY & GOOGLE ECOSYSTEM */}
        <section
          id="tech-stack"
          className="w-full px-6 py-16 bg-surface-container-low"
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2 text-center max-w-3xl mx-auto">
              <div className="text-secondary font-mono text-xs uppercase tracking-widest font-semibold">
                Integration Architecture
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                Built Around Intelligent Enterprise Integration
              </h2>
              <p className="text-base text-on-surface-variant">
                Leveraging state-of-the-art computer vision models, agent
                frameworks, and cloud geospatial infrastructure at operational
                scale.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  title: "Computer Vision Stack",
                  desc: "YOLOv11 for high-speed object detection of stranded civilians and crafts, paired with SAM-2 for flooded terrain mask extraction.",
                  tags: "YOLOv11 · SAM-2 · ViT",
                  icon: Layers,
                  tone: "text-primary",
                },
                {
                  title: "Multimodal AI Core",
                  desc: "Powered by Google Gemini multimodal models to ingest disaster reports, aerial video frames, and satellite imagery concurrently.",
                  tags: "Gemini Multimodal · Structured JSON",
                  icon: Cpu,
                  tone: "text-secondary",
                },
                {
                  title: "Multi-Agent Orchestration",
                  desc: "State-machine directed multi-agent graph workflows for cyclical verification, tool execution, and automated safety reviews.",
                  tags: "LangGraph · Consensus Verification",
                  icon: GitBranch,
                  tone: "text-tertiary-container",
                },
                {
                  title: "Maps & 3D Photorealistic Tiles",
                  desc: "High-fidelity terrain rendering, building height geometry, and dynamic road network routing around flooded corridors.",
                  tags: "3D Tiles · Dynamic Routing",
                  icon: Globe,
                  tone: "text-primary",
                },
                {
                  title: "Cloud Infrastructure",
                  desc: "Elastic compute, Cloud Storage for terabyte EO rasters, and BigQuery GIS for sub-second spatial querying.",
                  tags: "Vertex AI · BigQuery GIS · GCS",
                  icon: Cloud,
                  tone: "text-secondary",
                },
                {
                  title: "Workspace Briefing Automation",
                  desc: "Automated situational PDF briefings to agency leadership, relief supply inventories, and emergency SMS alerts.",
                  tags: "OASIS CAP · Briefings · Dispatch",
                  icon: Send,
                  tone: "text-tertiary-container",
                },
              ].map((tech) => {
                const Icon = tech.icon;
                return (
                  <div
                    key={tech.title}
                    className="p-5 rounded-xl bg-surface-container border border-outline-variant/30 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className={`flex items-center gap-2 ${tech.tone}`}>
                        <Icon className="w-5 h-5" />
                        <h3 className="font-display text-base font-semibold text-on-surface">
                          {tech.title}
                        </h3>
                      </div>
                      <p className="text-xs text-on-surface-variant leading-relaxed">
                        {tech.desc}
                      </p>
                    </div>
                    <div className="pt-2 font-mono text-[11px] text-outline">
                      {tech.tags}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 12. EVALUATION & RELIABILITY */}
        <section className="w-full px-6 py-16 bg-surface">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="space-y-2 text-center max-w-3xl mx-auto">
              <div className="text-primary font-mono text-xs uppercase tracking-widest font-semibold">
                Rigorous Mission Verification
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                Intelligence That Can Be Evaluated
              </h2>
              <p className="text-base text-on-surface-variant">
                In emergency management, unvalidated models cost lives. RESQ AI
                is audited across seven deterministic reliability pillars.
              </p>
            </div>

            <div className="divide-y divide-outline-variant/25 rounded-xl border border-outline-variant/30 bg-surface-container-low overflow-hidden">
              {[
                {
                  id: "01",
                  title: "Spatial Accuracy & IoU Benchmark",
                  desc: "Intersection over Union evaluation against ground-truth surveyed water boundaries.",
                  metric: "Segmentation IoU > 0.89",
                  tone: "text-secondary",
                },
                {
                  id: "02",
                  title: "Temporal Latency Benchmark",
                  desc: "Total elapsed time from satellite raw downlink packet arrival to published triage action map.",
                  metric: "Pipeline Cycle < 15 Min",
                  tone: "text-primary",
                },
                {
                  id: "03",
                  title: "Agentic Consensus Rate",
                  desc: "Inter-agent verification scoring requiring agreement between Vision, Damage, and Spatial agents.",
                  metric: "Threshold > 95% Agreement",
                  tone: "text-tertiary-container",
                },
                {
                  id: "04",
                  title: "Robustness Under Cloud Occlusion",
                  desc: "System continuity when optical feeds are 100% cloud-masked, triggering automated SAR fallback.",
                  metric: "Zero Inference Drop",
                  tone: "text-secondary",
                },
                {
                  id: "05",
                  title: "First-Responder Usability & Cognitive Load",
                  desc: "Quantified field responder time-to-comprehension using simplified tactical map layers.",
                  metric: "NASA-TLX Cognitive Test",
                  tone: "text-primary",
                },
                {
                  id: "06",
                  title: "Route Traversability Feasibility Score",
                  desc: "Empirical validation of recommended rescue corridors against elevation, mud depth, and clearance.",
                  metric: "100% Zero Rescue Trapping",
                  tone: "text-secondary",
                },
                {
                  id: "07",
                  title: "Cross-Platform CAP Interoperability",
                  desc: "Full OASIS Common Alerting Protocol compliance for instant broadcasting to civil sirens & SMS.",
                  metric: "OASIS CAP v1.2 Standard",
                  tone: "text-primary",
                },
              ].map((dim) => (
                <div
                  key={dim.id}
                  className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-2 hover:bg-surface-container transition-colors"
                >
                  <div className="flex items-start md:items-center gap-4">
                    <span className="font-mono text-xs text-primary font-bold tabular-nums shrink-0 mt-0.5 md:mt-0">
                      {dim.id}.
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-semibold text-on-surface">
                        {dim.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant">
                        {dim.desc}
                      </p>
                    </div>
                  </div>
                  <div className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${dim.tone}`}>
                    {dim.metric}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 13. EXPECTED IMPACT */}
        <section
          id="impact"
          className="w-full px-6 py-16 bg-surface-container-lowest"
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2 text-center max-w-3xl mx-auto">
              <div className="text-secondary font-mono text-xs uppercase tracking-widest font-semibold">
                Humanitarian &amp; Tactical Outcomes
              </div>
              <h2 className="font-display text-3xl font-semibold text-on-surface">
                Technology That Supports Better Emergency Decisions
              </h2>
              <p className="text-base text-on-surface-variant">
                Measurable shifts from reactive crisis handling to predictive,
                autonomous disaster management.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  title: "Drastic Latency Reduction",
                  desc: "Compresses situational awareness cycle from 48–72 hours of manual scouting down to minutes post-downlink.",
                  icon: Timer,
                  tone: "text-primary",
                },
                {
                  title: "Zero Blind Spots During Storms",
                  desc: "Eliminates optical cloud-cover limitations through automated SAR microwave radar extraction during peak storms.",
                  icon: CloudLightning,
                  tone: "text-secondary",
                },
                {
                  title: "High-Precision Asset Allocation",
                  desc: "Dispatches boats and helicopters directly to verified stranded population nodes, eliminating fruitless patrols.",
                  icon: CheckCircle2,
                  tone: "text-tertiary-container",
                },
                {
                  title: "Zero Secondary Rescue Casualties",
                  desc: "Continuous terrain elevation monitoring prevents rescue teams from entering newly submerged corridors.",
                  icon: Shield,
                  tone: "text-primary",
                },
                {
                  title: "Unified Inter-Agency Picture",
                  desc: "Provides NDRF, airlift squadrons, district magistrates, and relief teams with a single geospatial source of truth.",
                  icon: Handshake,
                  tone: "text-secondary",
                },
                {
                  title: "Climate Resilience Data Archive",
                  desc: "Preserves precise multi-temporal impact data to inform post-disaster reconstruction and climate adaptation.",
                  icon: LineChart,
                  tone: "text-tertiary-container",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="p-5 rounded-xl bg-surface-container border border-outline-variant/30 space-y-2.5"
                  >
                    <div className="w-10 h-10 rounded bg-surface-container-high flex items-center justify-center">
                      <Icon className={`w-5 h-5 ${card.tone}`} />
                    </div>
                    <h3 className="font-display text-base font-semibold text-on-surface">
                      {card.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 14. FINAL CTA */}
        <section className="w-full px-6 py-16 bg-surface relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/10 to-transparent pointer-events-none" />
          <div className="max-w-5xl mx-auto p-8 lg:p-12 rounded-2xl bg-surface-container-high border border-outline-variant/40 relative z-10 text-center space-y-6 shadow-2xl">
            <div className="font-mono text-xs text-primary uppercase tracking-widest">
              Critical Mission Readiness · Defense &amp; Civil Protection
            </div>
            <div className="space-y-2 max-w-3xl mx-auto">
              <h2
                className="font-display font-bold text-on-surface leading-tight"
                style={{ fontSize: "clamp(2rem, 3.6vw, 3rem)", textWrap: "balance" }}
              >
                When Every Second Matters,{" "}
                <span className="text-primary-container">
                  Intelligence Matters.
                </span>
              </h2>
              <p className="text-base text-on-surface-variant">
                Bring satellite observations, drone intelligence, and Agentic AI
                together to support smarter disaster assessment and emergency
                response orchestrations.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => onLaunchCommandCentre("overview")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded bg-primary-container text-on-primary font-display text-sm font-bold uppercase tracking-wider shadow-[0_0_24px_rgba(0,217,255,0.35)] hover:bg-primary transition-colors"
              >
                <span>Launch Command Centre</span>
                <Zap className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setBriefingOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded bg-surface-container-lowest border border-outline-variant/50 text-secondary font-display text-sm font-semibold uppercase tracking-wider hover:bg-surface-container transition-colors"
              >
                <MailCheck className="w-4 h-4" />
                <span>Request Agency Briefing</span>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-6 text-on-surface-variant font-mono text-xs">
              <span>ISRO DMSP Compatible</span>
              <span aria-hidden="true">·</span>
              <span>NASA-ISRO NISAR Ready</span>
              <span aria-hidden="true">·</span>
              <span>OASIS CAP v1.2 Alerting Protocol</span>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-surface-container-lowest border-t border-outline-variant/30 pt-12 pb-8 text-on-surface">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-outline-variant/20">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <ResqEmblem className="w-7 h-7" />
                <span className="font-display text-base font-bold uppercase">
                  RESQ AI
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                RESQ AI — Agentic AI-Powered Disaster Assessment &amp; Response
                Platform. Real-time autonomous situational awareness engineered
                for crisis responders.
              </p>
            </div>

            <div className="space-y-3">
              <span className="font-display text-xs uppercase tracking-wider text-primary font-bold block">
                Navigation
              </span>
              <ul className="space-y-1.5 text-xs text-on-surface-variant">
                <li>
                  <a href="#top" className="hover:text-primary transition-colors">
                    Home
                  </a>
                </li>
                <li>
                  <a href="#about" className="hover:text-primary transition-colors">
                    About
                  </a>
                </li>
                <li>
                  <a
                    href="#capabilities"
                    className="hover:text-primary transition-colors"
                  >
                    Capabilities
                  </a>
                </li>
                <li>
                  <a
                    href="#tech-stack"
                    className="hover:text-primary transition-colors"
                  >
                    Technology
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setBriefingOpen(true)}
                    className="hover:text-primary transition-colors"
                  >
                    Request Briefing
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <span className="font-display text-xs uppercase tracking-wider text-secondary font-bold block">
                Domain Capabilities
              </span>
              <ul className="space-y-1.5 text-xs text-on-surface-variant">
                <li>Agentic AI Orchestration</li>
                <li>Computer Vision Segmentation</li>
                <li>SAR Remote Sensing</li>
                <li>Geospatial Intelligence</li>
                <li>Emergency Response Planning</li>
              </ul>
            </div>

            <div className="space-y-3">
              <span className="font-display text-xs uppercase tracking-wider text-tertiary-container font-bold block">
                Telemetry Constellations
              </span>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Integrated with ISRO Bhuvan, MOSDAC, NASA Earthdata, and
                Copernicus Sentinel SAR multi-spectrum constellations.
              </p>
              <button
                type="button"
                onClick={() => onLaunchCommandCentre("overview")}
                className="font-mono text-xs text-primary hover:underline"
              >
                Open Command Centre &rarr;
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 font-mono text-[11px] text-outline">
            <p>
              RESQ AI — Intelligent Disaster Assessment &amp; Multi-Agent
              Emergency Operations.
            </p>
            <p>© 2026 RESQ AI Operations. Civil Protection Systems.</p>
          </div>
        </div>
      </footer>

      <AgencyBriefingModal
        isOpen={briefingOpen}
        onClose={() => setBriefingOpen(false)}
      />
    </div>
  );
};
