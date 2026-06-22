/** Web Notifications helpers. No-ops gracefully when unsupported or denied. */

export async function requestNotificationPermission(): Promise<void> {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "default") {
    try { await Notification.requestPermission(); } catch { /* ignore */ }
  }
}

export function notify(title: string, body: string): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "granted") {
    try { new Notification(title, { body }); } catch { /* ignore */ }
  }
}

export function modeLabel(mode: number): string {
  return mode === 1 ? "dead-drop" : mode === 2 ? "whisper" : "DM";
}
