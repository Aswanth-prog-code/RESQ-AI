import React, { useEffect, useRef, useState } from "react";
import { X, CheckCircle2, Send, AlertCircle } from "lucide-react";

interface AgencyBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AgencyBriefingModal: React.FC<AgencyBriefingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [fullName, setFullName] = useState("");
  const [agency, setAgency] = useState("");
  const [email, setEmail] = useState("");
  const [region, setRegion] = useState("South Asia / Coastal Delta");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    ticketId: string;
    message: string;
  } | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setConfirmation(null);
        setError(null);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !agency.trim()) {
      setError("Please enter your full name and agency or command unit.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid official email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/briefing-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, agency, email, region }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit briefing request.");
      } else {
        setConfirmation({
          ticketId: data.ticketId,
          message: data.message,
        });
      }
    } catch {
      setError("Network error while contacting operations desk.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setConfirmation(null);
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/85 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="briefing-modal-title"
      aria-describedby="briefing-modal-subtitle"
    >
      <div className="w-full max-w-lg rounded-xl bg-surface-container border border-outline-variant/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/30 bg-surface-container-low">
          <div>
            <h2
              id="briefing-modal-title"
              className="font-display text-lg font-semibold text-on-surface"
            >
              Request Agency Briefing &amp; Tactical Demo
            </h2>
            <p
              id="briefing-modal-subtitle"
              className="text-xs text-on-surface-variant mt-0.5"
            >
              Civil Protection, NDRF, and Emergency Operations Coordination
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={resetAndClose}
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            aria-label="Close briefing request dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          {confirmation ? (
            <div className="space-y-4 text-center py-4">
              <div className="w-12 h-12 rounded-full bg-secondary/15 text-secondary flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="font-mono text-xs text-secondary tabular-nums">
                  DISPATCH REFERENCE: {confirmation.ticketId}
                </div>
                <h4 className="font-display text-xl font-semibold text-on-surface">
                  Briefing Request Confirmed
                </h4>
                <p className="text-sm text-on-surface-variant max-w-sm mx-auto">
                  {confirmation.message} Our geospatial mission team will send
                  access credentials and EO orbit calibration notes shortly.
                </p>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                className="px-5 py-2.5 rounded bg-primary-container text-on-primary font-display text-sm font-semibold hover:bg-primary transition-colors"
              >
                Return to Platform
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 p-3 rounded bg-error-container/30 border border-error/40 text-error text-xs"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="briefing-name"
                  className="block text-xs font-medium text-on-surface-variant mb-1.5"
                >
                  Commander / Coordinator Name
                </label>
                <input
                  id="briefing-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Major K. Sharma"
                  className="w-full rounded bg-surface-container-lowest border border-outline-variant/50 px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="briefing-agency"
                  className="block text-xs font-medium text-on-surface-variant mb-1.5"
                >
                  Agency / Response Organization
                </label>
                <input
                  id="briefing-agency"
                  type="text"
                  value={agency}
                  onChange={(e) => setAgency(e.target.value)}
                  placeholder="National Disaster Response Force (NDRF)"
                  className="w-full rounded bg-surface-container-lowest border border-outline-variant/50 px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="briefing-email"
                    className="block text-xs font-medium text-on-surface-variant mb-1.5"
                  >
                    Official Email
                  </label>
                  <input
                    id="briefing-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ops@agency.gov"
                    className="w-full rounded bg-surface-container-lowest border border-outline-variant/50 px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="briefing-region"
                    className="block text-xs font-medium text-on-surface-variant mb-1.5"
                  >
                    Primary AOI / Sector
                  </label>
                  <select
                    id="briefing-region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full rounded bg-surface-container-lowest border border-outline-variant/50 px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary-container"
                  >
                    <option>South Asia / Coastal Delta</option>
                    <option>Himalayan Seismic &amp; Landslide Belt</option>
                    <option>Indo-Pacific Cyclone Corridor</option>
                    <option>Global Humanitarian Operations</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2 rounded bg-surface-container-high text-on-surface-variant text-sm font-medium hover:text-on-surface transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded bg-primary-container text-on-primary font-display text-sm font-semibold hover:bg-primary transition-colors disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? "Submitting..." : "Submit Briefing Request"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
