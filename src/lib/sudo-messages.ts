/**
 * The reasons a measurement gives when it needs the sudo password. Shared
 * by the server (sudo.ts, the scanners) and the measurement panel, which
 * asks for the password when it sees one. The MCP server matches them too.
 */

import { say } from "@/lib/i18n/say";

/** The preflight reason when sudo refuses the password. */
export const SUDO_PASSWORD_INVALID = say("server.sudoInvalid");

/** Both reasons below start with this (locales/en.json). */
const MISSING = "Please set sudo password.";

/** The macOS preflight reason when wdutil needs a password and has none. */
export function sudoPasswordMissing(desktopApp: boolean): string {
  return desktopApp ? say("server.sudoMissingApp") : say("server.sudoMissing");
}

/** Did this measurement fail for want of a (correct) sudo password? */
export function needsSudoPassword(reason: string): boolean {
  return reason.includes(MISSING) || reason.includes(SUDO_PASSWORD_INVALID);
}
