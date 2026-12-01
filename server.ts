import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const portArgIdx = process.argv.indexOf("--port");
const cliPort =
  portArgIdx !== -1 ? Number(process.argv[portArgIdx + 1]) : NaN;
const PORT =
  Number.isFinite(cliPort) && cliPort > 0
    ? cliPort
    : Number(process.env.PORT) || 3000;

const PRIMARY_GEMINI_MODEL = "gemini-4-hydrogen";
const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";
const MODEL_FALLBACK_CHAIN = [
  PRIMARY_GEMINI_MODEL,
  FALLBACK_GEMINI_MODEL,
] as const;

type GenerateContentConfig = NonNullable<
  Parameters<GoogleGenAI["models"]["generateContent"]>[0]["config"]
>;
type GenerateContentContents = Parameters<
  GoogleGenAI["models"]["generateContent"]
>[0]["contents"];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorDetails(err: unknown): { status?: number; message: string } {
  if (err && typeof err === "object") {
    const obj = err as { status?: number; code?: number; message?: string };
    return {
      status: typeof obj.status === "number" ? obj.status : obj.code,
      message:
        typeof obj.message === "string"
          ? obj.message
          : JSON.stringify(err),
    };
  }
  return { message: String(err ?? "") };
}

function isTemporaryUnavailableError(err: unknown): boolean {
  const { status, message } = getErrorDetails(err);
  const lower = message.toLowerCase();
  return (
    status === 503 ||
    status === 502 ||
    status === 504 ||
    message.includes("503") ||
    message.includes("UNAVAILABLE") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("temporarily unavailable") ||
    lower.includes("service unavailable")
  );
}

function isRetryableGeminiError(err: unknown): boolean {
  const { status, message } = getErrorDetails(err);
  const lower = message.toLowerCase();
  return (
    isTemporaryUnavailableError(err) ||
    status === 429 ||
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    lower.includes("rate limit") ||
    lower.includes("etimedout") ||
    lower.includes("econnreset") ||
    lower.includes("eai_again") ||
    lower.includes("fetch failed") ||
    lower.includes("network error")
  );
}

function isModelUnavailableOrNotFound(err: unknown): boolean {
  const { status, message } = getErrorDetails(err);
  const lower = message.toLowerCase();
  return (
    status === 404 ||
    message.includes("NOT_FOUND") ||
    lower.includes("model not found") ||
    lower.includes("is not found for api version") ||
    lower.includes("not supported for generatecontent")
  );
}

async function generateContentWithRetryAndFallback(
  ai: GoogleGenAI,
  params: {
    contents: GenerateContentContents;
    config?: GenerateContentConfig;
    useLowThinking?: boolean;
  }
): Promise<{
  response: Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>;
  modelUsed: string;
}> {
  let lastError: unknown;

  for (let modelIdx = 0; modelIdx < MODEL_FALLBACK_CHAIN.length; modelIdx++) {
    const model = MODEL_FALLBACK_CHAIN[modelIdx];
    const isPrimary = modelIdx === 0;
    const maxAttempts = isPrimary ? 3 : 2;
    const baseDelayMs = isPrimary ? 500 : 800;

    const modelConfig: GenerateContentConfig = {
      ...(params.config ?? {}),
    };

    if (params.useLowThinking) {
      modelConfig.thinkingConfig = {
        thinkingLevel:
          model === FALLBACK_GEMINI_MODEL
            ? ThinkingLevel.MINIMAL
            : ThinkingLevel.LOW,
      };
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: modelConfig,
        });
        if (!isPrimary || attempt > 1) {
          console.info(
            `[RESQ AI] Gemini request succeeded via ${model} on attempt ${attempt}.`
          );
        }
        return { response, modelUsed: model };
      } catch (err: unknown) {
        lastError = err;
        const { message } = getErrorDetails(err);
        const canRetrySameModel =
          attempt < maxAttempts && isRetryableGeminiError(err);
        const canFallbackToNext =
          modelIdx < MODEL_FALLBACK_CHAIN.length - 1 &&
          (isRetryableGeminiError(err) || isModelUnavailableOrNotFound(err));

        if (canRetrySameModel) {
          const jitterMs = Math.floor(Math.random() * 200);
          const delayMs = baseDelayMs * Math.pow(2, attempt - 1) + jitterMs;
          console.warn(
            `[RESQ AI] ${model} attempt ${attempt}/${maxAttempts} failed (${message.slice(
              0,
              140
            )}). Retrying in ${delayMs}ms...`
          );
          await sleep(delayMs);
          continue;
        }

        if (canFallbackToNext) {
          const nextModel = MODEL_FALLBACK_CHAIN[modelIdx + 1];
          console.warn(
            `[RESQ AI] ${model} unavailable after ${attempt} attempt(s). Falling back to ${nextModel}...`
          );
          break;
        }

        throw err;
      }
    }
  }

  throw lastError ?? new Error("All Gemini model attempts failed.");
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to enable live AI responses."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sendGeminiError(
  res: express.Response,
  err: unknown,
  fallbackMessage: string
) {
  const rawErrorText = err instanceof Error ? err.message : fallbackMessage;
  const activeKey = process.env.GEMINI_API_KEY?.trim();
  const rawMessage =
    activeKey && rawErrorText.includes(activeKey)
      ? rawErrorText.split(activeKey).join("[REDACTED]")
      : rawErrorText;
  const isMissingKey = rawMessage.includes("GEMINI_API_KEY");
  const isTemporaryUnavailable = isTemporaryUnavailableError(err);
  const isQuota =
    !isTemporaryUnavailable &&
    (rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429"));
  const isInvalidKey =
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED");

  // NOTE: Never return HTTP 502/503/504 from Express behind AI Studio's nginx
  // proxy because nginx intercepts 502/503/504 and replaces JSON with warmup.html.
  const status = isQuota ? 429 : isInvalidKey ? 403 : 500;
  const code = isMissingKey
    ? "MISSING_GEMINI_API_KEY"
    : isTemporaryUnavailable
    ? "GEMINI_TEMPORARILY_UNAVAILABLE"
    : isQuota
    ? "GEMINI_QUOTA_EXCEEDED"
    : isInvalidKey
    ? "GEMINI_AUTH_ERROR"
    : "GEMINI_UPSTREAM_ERROR";

  const friendlyMessage = isMissingKey
    ? rawMessage
    : isTemporaryUnavailable
    ? "The AI service is temporarily experiencing high demand. Automatic retries and backup model fallback were attempted, but all models are currently busy. Please wait a few seconds and try again."
    : isQuota
    ? "Gemini API rate limit or quota has been reached. Please wait a moment and try again."
    : isInvalidKey
    ? "The configured Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets."
    : rawMessage || fallbackMessage;

  console.error(`[RESQ API] ${code}:`, rawMessage);
  res.status(status).json({
    ok: false,
    code,
    error: friendlyMessage,
  });
}

const SAMPLE_IMAGE_MAP: Record<string, string> = {
  "drone-recon": "src/assets/images/drone_flooded_neighborhood_1796100695782.jpg",
  "sar-delta": "src/assets/images/post_sar_inundation_1796100696379.jpg",
  "brahmaputra-map": "src/assets/images/map_brahmaputra_flood_1796100694608.jpg",
  "uav-gimbal": "src/assets/images/uav_gimbal_floodwater_1796100696703.jpg",
};

async function startServer() {
  const app = express();
  app.use((req, res, next) => {
    if (req.path.startsWith("/.env")) {
      res.status(404).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "resq-ai-command-centre",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      primaryModel: PRIMARY_GEMINI_MODEL,
      fallbackModel: FALLBACK_GEMINI_MODEL,
      endpoints: [
        "/api/health",
        "/api/voice-command",
        "/api/analyze-imagery",
        "/api/orchestrate-agents",
        "/api/generate-sitrep",
        "/api/briefing-request",
      ],
      timestamp: new Date().toISOString(),
    });
  });

  app.post("/api/analyze-imagery", async (req, res) => {
    try {
      const { imageBase64, mimeType, sampleKey, sectorName, sensorType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        sampleKey?: string;
        sectorName?: string;
        sensorType?: string;
      };

      let resolvedBase64 = imageBase64;
      let resolvedMime = mimeType || "image/jpeg";

      if (!resolvedBase64 && sampleKey && SAMPLE_IMAGE_MAP[sampleKey]) {
        const assetPath = path.resolve(__dirname, SAMPLE_IMAGE_MAP[sampleKey]);
        if (fs.existsSync(assetPath)) {
          const buffer = fs.readFileSync(assetPath);
          resolvedBase64 = buffer.toString("base64");
          resolvedMime = assetPath.endsWith(".png") ? "image/png" : "image/jpeg";
        }
      }

      if (!resolvedBase64) {
        res.status(400).json({ error: "No image payload or valid sample key provided." });
        return;
      }

      const cleanBase64 = resolvedBase64.includes(",")
        ? resolvedBase64.split(",")[1]
        : resolvedBase64;

      const ai = getGeminiClient();

      const prompt = `Analyze this disaster reconnaissance image (${sensorType || "Optical/SAR UAV"}, Sector: ${sectorName || "Brahmaputra Delta"}).
Provide a structured computer-vision & emergency damage assessment identifying trapped people, submerged/stranded vehicles, structural failures (bridges/roads/buildings), flood severity, EMS-98 damage classification, and immediate tactical dispatch actions.
Return bounding box regions as percentages (top, left, width, height from 5 to 85) so they overlay cleanly on the viewport.`;

      const { response, modelUsed } = await generateContentWithRetryAndFallback(
        ai,
        {
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: resolvedMime,
                  data: cleanBase64,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            systemInstruction:
              "You are the RESQ AI Multimodal Computer Vision & Disaster Assessment Engine. Analyze satellite and UAV reconnaissance imagery with high tactical precision.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                overallSeverity: { type: Type.STRING },
                waterDepthEstimateMeters: { type: Type.NUMBER },
                confidenceScore: { type: Type.NUMBER },
                detections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      category: { type: Type.STRING },
                      count: { type: Type.INTEGER },
                      geoZone: { type: Type.STRING },
                      status: { type: Type.STRING },
                      confidence: { type: Type.NUMBER },
                      boxTopPct: { type: Type.NUMBER },
                      boxLeftPct: { type: Type.NUMBER },
                      boxWidthPct: { type: Type.NUMBER },
                      boxHeightPct: { type: Type.NUMBER },
                    },
                    required: [
                      "label",
                      "category",
                      "count",
                      "geoZone",
                      "status",
                      "confidence",
                      "boxTopPct",
                      "boxLeftPct",
                      "boxWidthPct",
                      "boxHeightPct",
                    ],
                  },
                },
                recommendedAction: { type: Type.STRING },
              },
              required: [
                "summary",
                "overallSeverity",
                "waterDepthEstimateMeters",
                "confidenceScore",
                "detections",
                "recommendedAction",
              ],
            },
          },
        }
      );

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({ ok: true, modelUsed, result: parsed });
    } catch (err: unknown) {
      sendGeminiError(res, err, "Failed to run Gemini imagery analysis.");
    }
  });

  app.post("/api/orchestrate-agents", async (req, res) => {
    try {
      const { sector, hazardType, waterRiseRate, strandedCount } = req.body as {
        sector?: string;
        hazardType?: string;
        waterRiseRate?: string;
        strandedCount?: number;
      };

      const ai = getGeminiClient();

      const prompt = `Execute a 6-agent disaster consensus cycle for:
Sector: ${sector || "Brahmaputra Delta — Sector 4 & Kaliabor"}
Active Hazard: ${hazardType || "Cyclone Vajra Cat-4 Flood Surge"}
Water Rise Rate: ${waterRiseRate || "+0.4m/hr"}
Estimated Stranded Civilians: ${strandedCount ?? 142}

Synthesize concise, deterministic operational updates from each of the 6 specialized agents (Vision Analysis, Geospatial Intel, Damage Assessment, Spatial Reasoning, Disaster Prioritizer, Response Planning), an overall consensus score (0.90 - 0.99), and a concrete Priority-1 dispatch directive.`;

      const { response, modelUsed } = await generateContentWithRetryAndFallback(
        ai,
        {
          contents: prompt,
          config: {
            systemInstruction:
              "You are the RESQ Master Orchestrator coordinating 6 specialized disaster intelligence agents.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                consensusScore: { type: Type.NUMBER },
                primaryDirective: { type: Type.STRING },
                agentOutputs: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      finding: { type: Type.STRING },
                      confidence: { type: Type.NUMBER },
                    },
                    required: ["id", "name", "finding", "confidence"],
                  },
                },
              },
              required: ["consensusScore", "primaryDirective", "agentOutputs"],
            },
          },
        }
      );

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({ ok: true, modelUsed, orchestration: parsed });
    } catch (err: unknown) {
      sendGeminiError(res, err, "Agent orchestration failed.");
    }
  });

  app.post("/api/generate-sitrep", async (req, res) => {
    try {
      const { incidentName, sector, activeDispatches, affectedPopulation } = req.body as {
        incidentName?: string;
        sector?: string;
        activeDispatches?: number;
        affectedPopulation?: string;
      };

      const ai = getGeminiClient();

      const prompt = `Generate a concise OASIS CAP v1.2 compliant tactical Situation Report (SITREP) for:
Incident: ${incidentName || "Cyclone Vajra — Delta Sector Inundation"}
Sector: ${sector || "Brahmaputra Basin (26.5780° N, 92.8777° E)"}
Affected Population: ${affectedPopulation || "142,800"}
Active Field Dispatches: ${activeDispatches ?? 3}

Include executive summary, key infrastructure hazards, priority rescue allocations, and CAP broadcast headline.`;

      const { response, modelUsed } = await generateContentWithRetryAndFallback(
        ai,
        {
          contents: prompt,
          config: {
            systemInstruction:
              "You are an emergency command operations officer generating official OASIS CAP v1.2 Situation Reports.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                capHeadline: { type: Type.STRING },
                urgency: { type: Type.STRING },
                severity: { type: Type.STRING },
                executiveSummary: { type: Type.STRING },
                infrastructureStatus: { type: Type.STRING },
                nextOperationalWindow: { type: Type.STRING },
              },
              required: [
                "capHeadline",
                "urgency",
                "severity",
                "executiveSummary",
                "infrastructureStatus",
                "nextOperationalWindow",
              ],
            },
          },
        }
      );

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({ ok: true, modelUsed, sitrep: parsed });
    } catch (err: unknown) {
      sendGeminiError(res, err, "SITREP generation failed.");
    }
  });

  app.post("/api/voice-command", async (req, res) => {
    try {
      const { transcript, activeUnit, disasterContext } = req.body as {
        transcript?: string;
        activeUnit?: string;
        disasterContext?: {
          incidentName?: string;
          isDemoData?: boolean;
          markers?: Array<{
            id: string;
            title: string;
            severity: string;
            category: string;
            details: string;
            damageInfo: string;
            affectedSummary: string;
            recommendedAction: string;
            coordinates: string;
            isDemoData?: boolean;
          }>;
          directives?: Array<{
            id: string;
            priority: number;
            title: string;
            description: string;
            recommendedAction: string;
            status: string;
          }>;
          agents?: Array<{
            name: string;
            summary: string;
            confidence: number;
            status: string;
          }>;
        };
      };

      const cleanTranscript = (transcript ?? "").trim();
      if (!cleanTranscript) {
        res.status(400).json({ error: "Voice transcript cannot be empty." });
        return;
      }
      if (cleanTranscript.length > 1000) {
        res.status(400).json({ error: "Voice transcript exceeds maximum length." });
        return;
      }

      const validMarkerIds = new Set(
        (disasterContext?.markers ?? []).map((m) => m.id)
      );

      const ai = getGeminiClient();

      const prompt = `Operator Voice Query: "${cleanTranscript}"
Current Command Centre View: ${activeUnit || "overview"}

GROUNDED RESQ AI DISASTER DATA (DEMO DATA — DO NOT INVENT ANY OTHER LOCATIONS OR STATS):
${JSON.stringify(disasterContext ?? {}, null, 2)}

Instructions:
1. Answer the operator's question accurately using ONLY the provided RESQ AI DEMO DATA above. Never invent locations, coordinates, numbers, or events.
2. Mention briefly that the telemetry is simulated DEMO DATA when summarizing incidents or locations.
3. Format "spokenAnswer" as 2 to 4 clear, natural spoken sentences (no markdown bullets, asterisks, or emojis) ready for browser speech synthesis.
4. Set map control fields accurately:
   - If the user asks to show/highlight "high severity" or "high-severity" locations (or severe incidents), set severityFilter to "HIGH_OR_CRITICAL" (or "HIGH" if specifically asking only for HIGH) and include matching marker IDs in highlightedMarkerIds, and set focusMarkerId to the highest-priority match.
   - If the user asks for "critical" locations specifically, set severityFilter to "CRITICAL", include CRITICAL marker IDs in highlightedMarkerIds, and set focusMarkerId to the primary critical marker.
   - If the user asks about the most affected area, include that marker ID in highlightedMarkerIds and focusMarkerId (keep severityFilter as "ALL" or "UNCHANGED" unless filtering was requested).
   - If the user asks to show all locations or reset the map, set severityFilter to "ALL" and highlightedMarkerIds to [].
   - For general summary or response recommendations, keep severityFilter as "UNCHANGED" unless map filtering helps, and optionally highlight key relevant markers.
   - If the user explicitly asks to show/focus locations on the map and activeUnit is neither "overview" nor "disaster-map", set recommendedNavigationUnit to "disaster-map", otherwise "UNCHANGED" (or "emergency-response" only if explicitly asking to open the dispatch desk).`;

      const { response, modelUsed } = await generateContentWithRetryAndFallback(
        ai,
        {
          contents: prompt,
          useLowThinking: true,
          config: {
            systemInstruction:
              "You are the RESQ AI Tactical Voice Assistant. Be concise, accurate, calm, and strictly grounded in the provided DEMO DATA disaster records. Never fabricate locations or disaster data.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                spokenAnswer: { type: Type.STRING },
                severityFilter: {
                  type: Type.STRING,
                  enum: [
                    "UNCHANGED",
                    "ALL",
                    "CRITICAL",
                    "HIGH",
                    "MODERATE",
                    "LOW",
                    "HIGH_OR_CRITICAL",
                  ],
                },
                highlightedMarkerIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                focusMarkerId: { type: Type.STRING },
                recommendedNavigationUnit: {
                  type: Type.STRING,
                  enum: [
                    "UNCHANGED",
                    "overview",
                    "disaster-map",
                    "emergency-response",
                    "damage-assessment",
                    "ai-agents",
                    "reports",
                  ],
                },
                basedOnDemoData: { type: Type.BOOLEAN },
              },
              required: [
                "spokenAnswer",
                "severityFilter",
                "highlightedMarkerIds",
                "focusMarkerId",
                "recommendedNavigationUnit",
                "basedOnDemoData",
              ],
            },
          },
        }
      );

      const parsed = JSON.parse((response.text ?? "{}").trim()) as {
        spokenAnswer?: string;
        severityFilter?: string;
        highlightedMarkerIds?: string[];
        focusMarkerId?: string;
        recommendedNavigationUnit?: string;
        basedOnDemoData?: boolean;
      };

      // Sanitize marker IDs strictly against known app markers so nothing invented can slip through
      const safeHighlights = (parsed.highlightedMarkerIds ?? []).filter((id) =>
        validMarkerIds.has(id)
      );
      const safeFocus =
        parsed.focusMarkerId && validMarkerIds.has(parsed.focusMarkerId)
          ? parsed.focusMarkerId
          : "";

      res.json({
        ok: true,
        modelUsed,
        voiceResponse: {
          spokenAnswer:
            parsed.spokenAnswer?.trim() ||
            "Operational status retrieved from RESQ AI demo telemetry.",
          severityFilter: parsed.severityFilter || "UNCHANGED",
          highlightedMarkerIds: safeHighlights,
          focusMarkerId: safeFocus,
          recommendedNavigationUnit:
            parsed.recommendedNavigationUnit || "UNCHANGED",
          basedOnDemoData: true,
        },
      });
    } catch (err: unknown) {
      sendGeminiError(res, err, "Failed to process voice command with Gemini.");
    }
  });

  app.post("/api/briefing-request", (req, res) => {
    const { fullName, agency, email, region } = req.body as {
      fullName?: string;
      agency?: string;
      email?: string;
      region?: string;
    };

    if (!fullName?.trim() || !agency?.trim() || !email?.includes("@")) {
      res.status(400).json({ error: "Please provide full name, agency, and a valid work email." });
      return;
    }

    res.json({
      ok: true,
      ticketId: `REQ-${Math.floor(100000 + Math.random() * 900000)}`,
      message: `Briefing scheduled for ${fullName.trim()} (${agency.trim()}${region ? ` · ${region.trim()}` : ""}).`,
    });
  });

  app.use("/api/*", (req, res) => {
    res.status(404).json({
      ok: false,
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`RESQ AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
