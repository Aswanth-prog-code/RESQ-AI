import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Minimize2,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import type {
  AgentUnit,
  AuditEvent,
  CommandUnit,
  MapMarker,
  TriageDirective,
  VoiceCommandResponse,
} from "../../types/resq";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

type VoiceStatus =
  | "idle"
  | "requesting_permission"
  | "listening"
  | "processing"
  | "speaking";

interface VoiceAssistantPanelProps {
  activeUnit: CommandUnit;
  markers: MapMarker[];
  directives: TriageDirective[];
  agents: AgentUnit[];
  onApplyVoiceAction: (action: VoiceCommandResponse) => void;
  onFocusMarker: (markerId: string) => void;
  onLogEvent?: (
    source: string,
    badge: string,
    message: string,
    tone?: AuditEvent["tone"]
  ) => void;
}

const SAMPLE_VOICE_COMMANDS = [
  "Show high severity disaster locations.",
  "What is the most affected area?",
  "Give me a summary of the current disaster situation.",
  "Recommend emergency response actions.",
  "Show the critical locations on the map.",
];

export const VoiceAssistantPanel: React.FC<VoiceAssistantPanelProps> = ({
  activeUnit,
  markers,
  directives,
  agents,
  onApplyVoiceAction,
  onFocusMarker,
  onLogEvent,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [responseText, setResponseText] = useState("");
  const [highlightedMarkers, setHighlightedMarkers] = useState<MapMarker[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micPermissionState, setMicPermissionState] = useState<
    "unknown" | "granted" | "denied"
  >("unknown");

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const latestFinalTranscriptRef = useRef("");
  const autoSpeakRef = useRef(autoSpeak);
  const markersRef = useRef(markers);
  const directivesRef = useRef(directives);
  const agentsRef = useRef(agents);
  const activeUnitRef = useRef(activeUnit);

  autoSpeakRef.current = autoSpeak;
  markersRef.current = markers;
  directivesRef.current = directives;
  agentsRef.current = agents;
  activeUnitRef.current = activeUnit;

  const getSpeechRecognitionCtor = (): SpeechRecognitionCtor | null => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  };

  const speechRecognitionSupported =
    typeof window !== "undefined" && Boolean(getSpeechRecognitionCtor());
  const speechSynthesisSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus((prev) => (prev === "speaking" ? "idle" : prev));
  }, []);

  const speakResponse = useCallback((text: string) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      !text.trim()
    ) {
      setStatus("idle");
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 1.02;
      utterance.pitch = 1.0;

      utterance.onstart = () => setStatus("speaking");
      utterance.onend = () => setStatus("idle");
      utterance.onerror = () => setStatus("idle");

      setStatus("speaking");
      window.speechSynthesis.speak(utterance);
    } catch {
      setStatus("idle");
    }
  }, []);

  const submitVoiceQuery = useCallback(
    async (rawQuery: string) => {
      const cleaned = rawQuery.trim();
      if (!cleaned) {
        setErrorMessage("No speech detected. Speak a command or enter a query.");
        setStatus("idle");
        return;
      }

      setErrorMessage(null);
      setStatus("processing");
      stopSpeaking();

      try {
        const res = await fetch("/api/voice-command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: cleaned,
            activeUnit: activeUnitRef.current,
            disasterContext: {
              incidentName: "Cyclone Vajra — Brahmaputra Delta (DEMO DATA)",
              isDemoData: true,
              markers: markersRef.current.map((m) => ({
                id: m.id,
                title: m.title,
                severity: m.severity,
                category: m.category,
                details: m.details,
                damageInfo: m.damageInfo,
                affectedSummary: m.affectedSummary,
                recommendedAction: m.recommendedAction,
                coordinates: m.coordinates,
                isDemoData: m.isDemoData,
              })),
              directives: directivesRef.current.map((d) => ({
                id: d.id,
                priority: d.priority,
                title: d.title,
                description: d.description,
                recommendedAction: d.recommendedAction,
                status: d.status,
              })),
              agents: agentsRef.current.map((a) => ({
                name: a.name,
                summary: a.summary,
                confidence: a.confidence,
                status: a.status,
              })),
            },
          }),
        });

        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          const textBody = await res.text();
          setErrorMessage(
            `Unexpected non-JSON response (HTTP ${res.status}) from /api/voice-command. ${
              textBody.includes("Starting Server")
                ? "Backend returned a proxy warmup/503 page."
                : "Verify the Express backend server is running."
            }`
          );
          setStatus("idle");
          return;
        }

        const data = (await res.json()) as {
          error?: string;
          voiceResponse?: VoiceCommandResponse;
        };

        if (!res.ok || !data.voiceResponse) {
          setErrorMessage(
            data.error ||
              `Backend returned HTTP ${res.status} while processing voice command.`
          );
          setStatus("idle");
          return;
        }

        const voiceResponse = data.voiceResponse;
        setResponseText(voiceResponse.spokenAnswer);

        const highlightIds = Array.isArray(voiceResponse.highlightedMarkerIds)
          ? voiceResponse.highlightedMarkerIds
          : [];
        const matchedMarkers = markersRef.current.filter((m) =>
          highlightIds.includes(m.id)
        );
        setHighlightedMarkers(matchedMarkers);

        onApplyVoiceAction({
          ...voiceResponse,
          highlightedMarkerIds: highlightIds,
        });
        onLogEvent?.(
          "VOICE OPS",
          "GEMINI RESPONSE",
          `Query: "${cleaned}" → ${voiceResponse.spokenAnswer}`,
          "primary"
        );

        if (autoSpeakRef.current && speechSynthesisSupported) {
          speakResponse(voiceResponse.spokenAnswer);
        } else {
          setStatus("idle");
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : "Network error reaching /api/voice-command.";
        setErrorMessage(
          `Request failed contacting /api/voice-command (${msg}). Verify the Express backend server is running.`
        );
        setStatus("idle");
      }
    },
    [onApplyVoiceAction, onLogEvent, speakResponse, speechSynthesisSupported, stopSpeaking]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop race if already ended
      }
    }
  }, []);

  const startListening = useCallback(async () => {
    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      setErrorMessage(
        "Web Speech API SpeechRecognition is not supported in this browser. Type or select a command below."
      );
      return;
    }

    stopSpeaking();
    setErrorMessage(null);
    setInterimTranscript("");
    latestFinalTranscriptRef.current = "";

    // Explicitly request microphone permission if MediaDevices API is present
    if (navigator.mediaDevices?.getUserMedia) {
      setStatus("requesting_permission");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        setMicPermissionState("granted");
      } catch (err: unknown) {
        const name = err instanceof Error ? err.name : "";
        setMicPermissionState("denied");
        setStatus("idle");
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setErrorMessage(
            "Microphone permission denied. Allow mic access in browser settings or type a query below."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setErrorMessage(
            "No microphone device detected. Connect a mic or type a query below."
          );
        } else {
          setErrorMessage(
            "Could not access microphone. You can still type or click a sample command."
          );
        }
        return;
      }
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;

    let hadError = false;

    recognition.onstart = () => {
      setStatus("listening");
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalChunk = "";
      let interimChunk = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalChunk += piece;
        } else {
          interimChunk += piece;
        }
      }

      if (finalChunk.trim()) {
        latestFinalTranscriptRef.current = `${latestFinalTranscriptRef.current} ${finalChunk}`.trim();
        setTranscript(latestFinalTranscriptRef.current);
      }
      setInterimTranscript(interimChunk.trim());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      hadError = true;
      setStatus("idle");
      setInterimTranscript("");
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setMicPermissionState("denied");
        setErrorMessage(
          "Microphone permission blocked. Enable microphone access or type your command below."
        );
      } else if (event.error === "no-speech") {
        setErrorMessage("No speech heard. Click Start Listening and speak clearly.");
      } else if (event.error === "audio-capture") {
        setErrorMessage("Audio capture failed. Check your microphone input.");
      } else if (event.error !== "aborted") {
        setErrorMessage(`Speech recognition error (${event.error}).`);
      }
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setInterimTranscript("");
      if (hadError) return;

      const captured = latestFinalTranscriptRef.current.trim();
      if (captured) {
        void submitVoiceQuery(captured);
      } else {
        setStatus((prev) => (prev === "listening" ? "idle" : prev));
      }
    };

    try {
      recognition.start();
    } catch {
      setStatus("idle");
      setErrorMessage("Failed to start browser SpeechRecognition.");
    }
  }, [stopSpeaking, submitVoiceQuery]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const isListening = status === "listening";
  const isProcessing = status === "processing";
  const isSpeaking = status === "speaking";
  const isRequestingMic = status === "requesting_permission";

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          aria-expanded="false"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-surface-container-lowest/95 border border-primary-container/60 text-on-surface shadow-[0_8px_30px_rgba(0,217,255,0.25)] backdrop-blur-xl hover:border-primary-container transition-all cursor-pointer"
          aria-label="Open RESQ AI Voice Assistant"
        >
          <span className="relative flex h-3 w-3" aria-hidden="true">
            {(isListening || isSpeaking) && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-container opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-container" />
          </span>
          <Mic className="w-4 h-4 text-primary-container" aria-hidden="true" />
          <span className="font-display text-xs font-semibold tracking-wide">
            RESQ Voice Ops
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="RESQ AI Voice Assistant"
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] sm:w-[410px] max-h-[84vh] flex flex-col rounded-xl bg-surface-container-lowest/95 backdrop-blur-xl border border-primary-container/45 shadow-[0_18px_50px_rgba(0,0,0,0.65)] overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-surface-container-low/90 border-b border-outline-variant/30 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary-container/15 border border-primary-container/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-primary-container" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-sm font-semibold text-on-surface truncate">
                AI Voice Assistant
              </h2>
              <span className="px-1.5 py-0.5 rounded bg-tertiary-container/15 border border-tertiary-container/40 font-mono text-[9px] font-bold text-tertiary-container">
                DEMO DATA
              </span>
            </div>
            <div className="font-mono text-[10px] text-outline flex items-center gap-1.5">
              <span
                className={`inline-block w-1.5 h-1.5 rounded-full ${
                  isListening
                    ? "bg-primary-container animate-pulse"
                    : isSpeaking
                    ? "bg-secondary animate-pulse"
                    : isProcessing
                    ? "bg-tertiary-container animate-pulse"
                    : "bg-outline"
                }`}
              />
              <span className="uppercase">
                {status === "requesting_permission"
                  ? "Requesting Mic Permission"
                  : status === "listening"
                  ? "Listening..."
                  : status === "processing"
                  ? "Querying Gemini AI..."
                  : status === "speaking"
                  ? "Speaking Response"
                  : "Standby · Ready"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-pressed={autoSpeak}
            onClick={() => {
              if (autoSpeak && isSpeaking) stopSpeaking();
              setAutoSpeak((v) => !v);
            }}
            className={`p-1.5 rounded transition-colors ${
              autoSpeak
                ? "text-secondary hover:bg-secondary/10"
                : "text-outline hover:text-on-surface hover:bg-surface-container-high"
            }`}
            title={
              autoSpeak
                ? "Spoken AI output enabled (click to mute)"
                : "Spoken AI output muted (click to enable)"
            }
            aria-label={autoSpeak ? "Mute voice output" : "Enable voice output"}
          >
            {autoSpeak ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            aria-expanded="true"
            onClick={() => setIsOpen(false)}
            className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            title="Minimize Voice Assistant"
            aria-label="Minimize Voice Assistant"
          >
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Voice Assistant Controls and Transcript"
        className="p-4 space-y-3.5 overflow-y-auto"
      >
        {/* Mic Controls + Listening Animation */}
        <div className="p-3 rounded-lg bg-surface-container-low/80 border border-outline-variant/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={isProcessing || isRequestingMic}
              aria-label={isListening ? "Stop listening" : "Start voice input"}
              className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-all shrink-0 cursor-pointer disabled:opacity-60 ${
                isListening
                  ? "bg-error text-on-error shadow-[0_0_24px_rgba(255,77,77,0.45)]"
                  : "bg-primary-container text-on-primary shadow-[0_0_20px_rgba(0,217,255,0.3)] hover:bg-primary"
              }`}
            >
              {isListening && (
                <>
                  <span className="absolute -inset-1.5 rounded-full border-2 border-error/70 animate-ping pointer-events-none" />
                  <span className="absolute -inset-3 rounded-full border border-primary-container/40 animate-pulse pointer-events-none" />
                </>
              )}
              {isProcessing || isRequestingMic ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isListening ? (
                <Square className="w-4 h-4 fill-current" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-display text-xs font-semibold text-on-surface">
                  {isListening
                    ? "Listening for Command"
                    : isRequestingMic
                    ? "Allow Microphone Access"
                    : isProcessing
                    ? "Analyzing Telemetry..."
                    : "Voice Input"}
                </span>
                {micPermissionState === "denied" && (
                  <MicOff className="w-3.5 h-3.5 text-error" />
                )}
              </div>

              {/* Listening Equalizer Animation */}
              {isListening ? (
                <div className="flex items-end gap-1 h-4" aria-hidden="true">
                  <span className="w-1 h-2 bg-primary-container rounded-full animate-bounce" />
                  <span
                    className="w-1 h-4 bg-secondary rounded-full animate-bounce"
                    style={{ animationDelay: "120ms" }}
                  />
                  <span
                    className="w-1 h-2.5 bg-primary-container rounded-full animate-bounce"
                    style={{ animationDelay: "240ms" }}
                  />
                  <span
                    className="w-1 h-3.5 bg-secondary rounded-full animate-bounce"
                    style={{ animationDelay: "360ms" }}
                  />
                  <span
                    className="w-1 h-2 bg-primary-container rounded-full animate-bounce"
                    style={{ animationDelay: "480ms" }}
                  />
                  <span className="font-mono text-[10px] text-primary ml-1.5">
                    SPEAK NOW
                  </span>
                </div>
              ) : (
                <p className="font-mono text-[10px] text-on-surface-variant">
                  {speechRecognitionSupported
                    ? "Press Start to speak or type below"
                    : "SpeechRecognition unavailable · Type below"}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 shrink-0">
            {!isListening ? (
              <button
                type="button"
                onClick={startListening}
                disabled={isProcessing || isRequestingMic || !speechRecognitionSupported}
                className="px-2.5 py-1 rounded bg-primary-container/15 border border-primary-container/50 text-primary font-mono text-[10px] font-semibold hover:bg-primary-container/25 disabled:opacity-40 transition-colors"
              >
                Start
              </button>
            ) : (
              <button
                type="button"
                onClick={stopListening}
                className="px-2.5 py-1 rounded bg-error/20 border border-error/60 text-error font-mono text-[10px] font-semibold hover:bg-error/30 transition-colors"
              >
                Stop
              </button>
            )}

            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="px-2.5 py-1 rounded bg-tertiary-container/20 border border-tertiary-container/60 text-tertiary-container font-mono text-[10px] font-semibold hover:bg-tertiary-container/30 transition-colors whitespace-nowrap"
              >
                Stop Speaking
              </button>
            )}
          </div>
        </div>

        {/* Browser Capability / Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="p-2.5 rounded bg-error-container/30 border border-error/40 text-error text-xs flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Recognized Transcript Area */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[10px] text-outline uppercase">
            <label htmlFor="voice-command-input">Recognised Speech / Command</label>
            {interimTranscript && (
              <span className="text-primary animate-pulse">LIVE STREAM</span>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitVoiceQuery(transcript);
            }}
            className="flex gap-1.5"
          >
            <input
              id="voice-command-input"
              type="text"
              value={
                interimTranscript
                  ? `${transcript} ${interimTranscript}`.trim()
                  : transcript
              }
              onChange={(e) => setTranscript(e.target.value)}
              placeholder='Try: "Show high severity disaster locations"'
              aria-label="Recognized voice transcript or typed command"
              className="flex-1 min-w-0 rounded bg-surface-container-low border border-outline-variant/40 px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container focus:border-primary-container"
            />
            <button
              type="submit"
              disabled={isProcessing || !transcript.trim()}
              aria-label="Send command to Gemini AI"
              className="px-2.5 py-1.5 rounded bg-primary-container text-on-primary hover:bg-primary disabled:opacity-40 transition-colors shrink-0"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* AI Spoken Response Area */}
        <div
          aria-live="polite"
          className="p-3 rounded-lg bg-surface-container-low/90 border border-outline-variant/30 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-secondary uppercase font-semibold">
              Gemini Tactical Response
            </span>
            <div className="flex items-center gap-1.5">
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-error/20 border border-error/50 text-error font-mono text-[10px] font-semibold hover:bg-error/30"
                >
                  <VolumeX className="w-3 h-3" aria-hidden="true" />
                  <span>Stop Speaking</span>
                </button>
              ) : (
                responseText &&
                speechSynthesisSupported && (
                  <button
                    type="button"
                    onClick={() => speakResponse(responseText)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary/15 border border-secondary/40 text-secondary font-mono text-[10px] font-semibold hover:bg-secondary/25"
                  >
                    <Volume2 className="w-3 h-3" aria-hidden="true" />
                    <span>Speak</span>
                  </button>
                )
              )}
            </div>
          </div>

          {isProcessing ? (
            <div className="flex items-center gap-2 text-xs text-primary font-mono py-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Synthesizing live response from RESQ DEMO DATA...</span>
            </div>
          ) : responseText ? (
            <p className="text-xs text-on-surface leading-relaxed">
              {responseText}
            </p>
          ) : (
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Ask a voice question about active flood zones, high-severity
              incidents, or recommended rescue dispatches.
            </p>
          )}

          {/* Highlighted Map Locations Linked from Gemini Response */}
          {highlightedMarkers.length > 0 && (
            <div className="pt-2 border-t border-outline-variant/25 space-y-1.5">
              <div className="font-mono text-[10px] text-primary uppercase">
                Map Locations Highlighted ({highlightedMarkers.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {highlightedMarkers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onFocusMarker(m.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-primary-container/15 border border-primary-container/40 text-primary font-mono text-[10px] hover:bg-primary-container/25 transition-colors"
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[200px]">{m.title}</span>
                    <span className="text-outline">({m.severity})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sample Voice Commands */}
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] text-outline uppercase">
            Sample Disaster Commands (Speak or Click)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_VOICE_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  setTranscript(cmd);
                  void submitVoiceQuery(cmd);
                }}
                className="text-left px-2 py-1 rounded bg-surface-container-high/70 border border-outline-variant/30 hover:border-primary-container/50 text-[11px] text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-50"
              >
                &ldquo;{cmd}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
