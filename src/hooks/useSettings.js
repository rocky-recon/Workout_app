import { useCallback, useEffect, useState } from "react";
import { applySettings, loadSettings, sanitizeSettings, saveSettings } from "../lib/settings.js";

/** Settings state that is validated, saved to this browser, and applied to <html>. */
export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    applySettings(settings);
    saveSettings(settings);
  }, [settings]);

  const update = useCallback(
    (key, value) => setSettings((prev) => sanitizeSettings({ ...prev, [key]: value })),
    []
  );

  return [settings, update];
}
