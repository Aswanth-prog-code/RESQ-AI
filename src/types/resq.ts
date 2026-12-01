export type AppView = "platform" | "command-centre";

export type CommandUnit =
  | "overview"
  | "disaster-map"
  | "image-analysis"
  | "video-analysis"
  | "damage-assessment"
  | "ai-agents"
  | "emergency-response"
  | "reports"
  | "settings";

export type MapBaseType = "hybrid" | "satellite" | "terrain" | "roadmap";

export type MapLayerKey =
  | "floodDepth"
  | "rescueCorridors"
  | "traffic"
  | "markers";

export type DisasterSeverity = "CRITICAL" | "HIGH" | "MODERATE" | "LOW";

export type SeverityFilterValue =
  | "ALL"
  | DisasterSeverity
  | "HIGH_OR_CRITICAL";

export interface VoiceCommandResponse {
  spokenAnswer: string;
  severityFilter: "UNCHANGED" | SeverityFilterValue;
  highlightedMarkerIds: string[];
  focusMarkerId: string;
  recommendedNavigationUnit:
    | "UNCHANGED"
    | "overview"
    | "disaster-map"
    | "emergency-response"
    | "damage-assessment"
    | "ai-agents"
    | "reports";
  basedOnDemoData: boolean;
}

export interface MapMarker {
  id: string;
  title: string;
  shortTag: string;
  tagTone: "secondary" | "error" | "tertiary" | "primary";
  severity: DisasterSeverity;
  category: "hospital" | "stranded" | "hazard" | "shelter" | "infrastructure";
  details: string;
  damageInfo: string;
  affectedSummary: string;
  recommendedAction: string;
  coordinates: string;
  position: {
    lat: number;
    lng: number;
  };
  isDemoData: true;
  pulse?: boolean;
}


export interface VisionDetection {
  label: string;
  category: string;
  count: number;
  geoZone: string;
  status: string;
  confidence: number;
  boxTopPct: number;
  boxLeftPct: number;
  boxWidthPct: number;
  boxHeightPct: number;
}

export interface VisionObservation {
  aspect: string;
  observation: string;
  severityImpact: string;
}

export interface VisionRecommendation {
  priority: "IMMEDIATE" | "URGENT" | "MONITOR" | string;
  action: string;
  rationale: string;
}

export interface VisionAnalysisResult {
  summary: string;
  overallSeverity: DisasterSeverity | string;
  ems98Grade?: string;
  waterDepthEstimateMeters: number;
  confidenceScore: number;
  observations?: VisionObservation[];
  detections: VisionDetection[];
  recommendedAction: string;
  responseRecommendations?: VisionRecommendation[];
  isSampleDemoData?: boolean;
  modelUsed?: string;
  sectorName?: string;
}

export interface SitrepReport {
  capHeadline: string;
  incidentLocation: string;
  urgency: string;
  severity: string;
  executiveSummary: string;
  keyObservations: string[];
  infrastructureStatus: string;
  recommendations: string[];
  nextOperationalWindow: string;
  generatedAtUtc?: string;
  modelUsed?: string;
  isDemoData?: boolean;
}

export interface AgentUnit {
  id: string;
  code: string;
  name: string;
  engine: string;
  summary: string;
  confidence: number;
  status: "ACTIVE" | "SYNCING";
}

export interface TriageDirective {
  id: string;
  priority: 1 | 2 | 3;
  title: string;
  description: string;
  recommendedAction: string;
  buttonLabel: string;
  dispatchedLabel: string;
  status: "PENDING" | "DISPATCHED" | "EN ROUTE";
  assetAssigned?: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  source: string;
  tone: "primary" | "tertiary" | "secondary" | "error";
  badge: string;
  message: string;
}

export interface DamageParcel {
  id: string;
  sector: string;
  structureType: string;
  emsGrade: "D5 Destroyed" | "D4 Very Heavy" | "D3 Substantial" | "D2 Moderate";
  waterDepthM: number;
  occupantsEst: number;
  confidence: number;
  coordinates: string;
}

export interface UavFeed {
  id: string;
  callsign: string;
  sector: string;
  altitudeM: number;
  velocityMs: number;
  batteryPct: number;
  remainingMin: number;
  survivorsInFov: number;
  waterVelocityMs: number;
  latencyMs: number;
  imageSrc: string;
  sinkUrl: string;
}
