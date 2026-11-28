import { sendBehaviorEvent } from "./api";

function getSessionId() {
  try {
    let sessionId = sessionStorage.getItem("stellar_session_id");

    if (!sessionId) {
      if (!window.crypto?.randomUUID) {
        return null;
      }

      sessionId = window.crypto.randomUUID();

      sessionStorage.setItem("stellar_session_id", sessionId);
    }

    return sessionId;
  } catch {
    return null;
  }
}

export async function trackBehaviorEvent(eventData) {
  const sessionId = getSessionId();

  if (!sessionId) {
    return;
  }

  try {
    await sendBehaviorEvent({
      ...eventData,
      sessionId,
    });
  } catch (error) {
    // Tracking failures must never interrupt shopping.
    console.warn("Unable to record behavior event:", error.message);
  }
}
