import { describe, expect, it } from "vitest";
import { formatMessage, type Catalog } from "@/lib/i18n/format";
import type { Translate } from "@/lib/i18n/catalogs";
import { refsFor, say, tell } from "@/lib/i18n/say";

const xx: Catalog = {
  "server.wifiOff": "[wifi off]",
  "server.cantGetWifi": "[no wifi: {error}]",
};
const t: Translate = (key, params) =>
  formatMessage({ locale: "xx", catalog: xx, fallback: {} }, key, params);
/** What the page gets: the refs as JSON. */
const sent = (text: string) =>
  JSON.parse(JSON.stringify(refsFor(text))).refs as ReturnType<
    typeof refsFor
  >["refs"];

describe("server messages", () => {
  it("are English on the server and translated on the page", () => {
    const text = say("server.wifiOff");
    expect(text).toBe("Wi-Fi is off. Turn it on and try again.");
    expect(tell(t, text, sent(text))).toBe("[wifi off]");
  });

  it("translate a message inside a message, also from String(error)", () => {
    const inner = new Error(say("server.wifiOff"));
    const text = say("server.cantGetWifi", { error: String(inner) });
    expect(text).toBe(
      "Can't getWifi: Error: Wi-Fi is off. Turn it on and try again.",
    );
    expect(tell(t, text, sent(text))).toBe("[no wifi: [wifi off]]");
  });

  it("remember fixed texts however many others follow", () => {
    const text = say("server.wifiOff");
    for (let i = 0; i < 2000; i++) say("server.cantGetWifi", { error: `${i}` });
    expect(tell(t, text, sent(text))).toBe("[wifi off]");
    expect(refsFor("Can't getWifi: 0")).toEqual({});
  });

  it("write decimals the page's way", () => {
    const text = say("server.speeds", {
      down: { value: 312.1, digits: 2 },
      up: { value: 0, digits: 2 },
    });
    expect(text).toBe("312.10 / 0.00 Mbps");
    const de: Catalog = { "server.speeds": "{down} / {up} Mbit/s" };
    const german: Translate = (key, params) =>
      formatMessage({ locale: "de", catalog: de, fallback: {} }, key, params);
    expect(tell(german, text, sent(text))).toBe("312,10 / 0,00 Mbit/s");
  });

  it("show text nobody knows as it is", () => {
    const text = say("server.cantGetWifi", { error: "ENOENT <iw>" });
    expect(tell(t, text, sent(text))).toBe("[no wifi: ENOENT <iw>]");
    expect(refsFor("ENOENT", undefined, "")).toEqual({});
    expect(tell(t, "constructor", {})).toBe("constructor");
  });
});
