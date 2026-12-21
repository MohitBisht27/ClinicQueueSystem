const SOUND_PREF_KEY = "base92_sound_alerts";
const BROWSER_PREF_KEY = "base92_browser_alerts";

export const getSoundAlertsEnabled = (defaultValue = true): boolean => {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return defaultValue;
    return raw === "true";
  } catch {
    return defaultValue;
  }
};

export const setSoundAlertsEnabled = (enabled: boolean): void => {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage write errors
  }
};

export type NotificationPermissionState =
  | "granted"
  | "denied"
  | "default"
  | "unsupported";

export const getNotificationPermissionState =
  (): NotificationPermissionState => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    return Notification.permission;
  };

export const getBrowserAlertsEnabled = (): boolean => {
  if (getNotificationPermissionState() !== "granted") {
    return false;
  }
  try {
    return localStorage.getItem(BROWSER_PREF_KEY) !== "false";
  } catch {
    return true;
  }
};

export const setBrowserAlertsEnabled = (enabled: boolean): void => {
  try {
    localStorage.setItem(BROWSER_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage write errors
  }
};

export const requestBrowserNotificationPermission =
  async (): Promise<NotificationPermissionState> => {
    const current = getNotificationPermissionState();
    if (current === "unsupported" || current === "denied") {
      return current;
    }
    if (current === "granted") {
      setBrowserAlertsEnabled(true);
      return "granted";
    }
    const result = await Notification.requestPermission();
    setBrowserAlertsEnabled(result === "granted");
    return result;
  };

export const showBrowserNotification = (
  title: string,
  body: string,
  tag?: string,
): void => {
  if (!getBrowserAlertsEnabled()) return;
  try {
    new Notification(title, { body, tag });
  } catch {
    // Ignore blocked/unsupported notification errors
  }
};

let sharedAudioCtx: AudioContext | null = null;

const getAudioContext = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
};

export const playTurnChime = async (): Promise<boolean> => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
    const startAt = ctx.currentTime + 0.02;

    notes.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const noteStart = startAt + index * 0.11;
      const noteEnd = noteStart + 0.22;

      osc.type = "sine";
      osc.frequency.setValueAtTime(frequency, noteStart);

      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.14, noteStart + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, noteEnd);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(noteStart);
      osc.stop(noteEnd + 0.02);
    });

    return true;
  } catch {
    return false;
  }
};
