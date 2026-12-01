import { useEffect, useState } from "react";
import { PlatformLanding } from "./components/PlatformLanding";
import { CommandCentre } from "./components/command/CommandCentre";
import type { AppView, CommandUnit } from "./types/resq";

export default function App() {
  const [view, setView] = useState<AppView>(() =>
    window.location.hash === "#command-centre" ? "command-centre" : "platform"
  );
  const [initialUnit, setInitialUnit] = useState<CommandUnit>("overview");
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === "#command-centre") {
        setView("command-centre");
      } else if (window.location.hash === "#platform") {
        setView("platform");
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const launchCommandCentre = (unit: CommandUnit = "overview") => {
    setInitialUnit(unit);
    setView("command-centre");
    window.location.hash = "#command-centre";
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const returnToPlatform = () => {
    setView("platform");
    window.location.hash = "#platform";
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  return (
    <>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{" "}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{" "}
            for instructions to update your account.
          </span>
        </div>
      )}

      {view === "command-centre" ? (
        <CommandCentre
          initialUnit={initialUnit}
          onReturnToPlatform={returnToPlatform}
        />
      ) : (
        <PlatformLanding onLaunchCommandCentre={launchCommandCentre} />
      )}
    </>
  );
}

