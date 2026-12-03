import { describe, expect, it } from "vitest";
import { formatMoney, formatNumber, toNumber } from "../src/lib/format.js";
import { isUuid, parseSafeKey, parseSearchQuery, parseSportId, parseUuid } from "../src/lib/validation.js";

describe("validation helpers", () => {
  it("validates and normalizes UUIDs", () => {
    const valid = "123E4567-E89B-12D3-A456-426614174000";
    expect(isUuid(valid)).toBe(true);
    expect(parseUuid(` ${valid} `)).toBe(valid.toLowerCase());
    expect(parseUuid("not-a-uuid")).toBeNull();
    expect(parseUuid(undefined)).toBeNull();
  });

  it("allows only known ClubOS sport IDs", () => {
    expect(parseSportId("soccer")).toBe("soccer");
    expect(parseSportId("american_football")).toBe("american_football");
    expect(parseSportId("cricket")).toBe("cricket");
    expect(parseSportId("tennis")).toBeNull();
    expect(parseSportId("soccer; DROP TABLE players")).toBeNull();
  });

  it("sanitizes search queries and keys", () => {
    expect(parseSearchQuery("  Striker\u0000Test  ")).toBe("StrikerTest");
    expect(parseSearchQuery("a".repeat(100), 10)).toHaveLength(10);
    expect(parseSafeKey("full_back")).toBe("full_back");
    expect(parseSafeKey("bad-key!")).toBeNull();
  });
});

describe("format helpers", () => {
  it("formats numbers and money safely", () => {
    expect(toNumber("42.5")).toBe(42.5);
    expect(toNumber(null)).toBeNull();
    expect(formatMoney(1_500_000, "GBP", true)).toBe("£1.5M");
    expect(formatMoney(null, "USD")).toBe("—");
    expect(formatNumber(74.234, 1)).toBe("74.2");
  });
});
