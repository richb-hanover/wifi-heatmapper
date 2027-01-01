/**
 * not-connected.ts - "this computer is not connected to Wi-Fi", kept apart
 * from every other reason a reading fails (permissions, a missing tool or
 * adapter, Wi-Fi switched off, output we can't parse). Only this one means
 * there may be no usable signal here, so only then can the spot be saved as
 * "no signal". Scanners set `notConnected` in their answer; nothing looks
 * at the message.
 */
import { say } from "@/lib/i18n/say";
import type { WifiScanResults } from "./types";

/** Wi-Fi is switched off: says nothing about the signal here. */
export class WifiOffError extends Error {
  constructor() {
    super(say("server.wifiOff"));
  }
}

export class NotConnectedError extends Error {
  constructor(message = say("server.notConnected")) {
    super(message);
  }
}

/** A scanner's answer for an error it caught. */
export function failedReading(
  err: unknown,
  wrap?: "server.cantGetWifi",
): WifiScanResults {
  if (err instanceof NotConnectedError) {
    return { SSIDs: [], reason: err.message, notConnected: true };
  }
  if (err instanceof WifiOffError) return { SSIDs: [], reason: err.message };
  const message = err instanceof Error ? err.message : String(err);
  return { SSIDs: [], reason: wrap ? say(wrap, { error: message }) : message };
}
