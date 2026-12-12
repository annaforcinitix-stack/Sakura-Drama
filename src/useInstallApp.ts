import { useEffect, useState } from "react";
import type { InstallPrompt } from "./appTypes";

export function useInstallApp(nav: string, userUid?: string) {
  const [installedHere, setInstalledHere] = useState(false);
  const [standalone, setStandalone] = useState(() => window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [returningVisitor] = useState(() => localStorage.getItem("sakura:home-visited") === "yes");
  const [dismissInstallCard, setDismissInstallCard] = useState(false);
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const canInstallApp = !standalone && !installedHere && Boolean(installPrompt || appleMobile);

  useEffect(() => {
    if (nav === "Home" && userUid) localStorage.setItem("sakura:home-visited", "yes");
  }, [nav, userUid]);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const updateDisplay = () => setStandalone(display.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const handler = (event: Event) => {
      event.preventDefault();
      setInstalledHere(false);
      setInstallPrompt(event as InstallPrompt);
    };
    const installed = () => {
      setInstalledHere(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };
    display.addEventListener("change", updateDisplay);
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installed);
    return () => {
      display.removeEventListener("change", updateDisplay);
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) {
      if (appleMobile) setShowInstallHelp(true);
      return;
    }
    const prompt = installPrompt;
    setInstallPrompt(null);
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") {
        setInstalledHere(true);
        setShowInstallHelp(false);
      }
    } catch {
      setShowInstallHelp(true);
    }
  };

  return {
    appleMobile,
    canInstallApp,
    dismissInstallCard, setDismissInstallCard,
    installApp,
    returningVisitor,
    showInstallHelp, setShowInstallHelp,
  };
}
