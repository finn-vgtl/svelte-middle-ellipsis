import { describe, expect, it } from "vitest";

import { splitText } from "./split";

describe("splitText", () => {
	it("keeps the last characters at the end", () => {
		expect(splitText("quarterly-report.pdf", 6)).toEqual({
			start: "quarterly-repo",
			end: "rt.pdf",
		});
	});

	it("puts text that is no longer than the end into the start", () => {
		expect(splitText("a.pdf", 6)).toEqual({ start: "a.pdf", end: "" });
		expect(splitText("ab.pdf", 6)).toEqual({ start: "ab.pdf", end: "" });
	});

	it("doesn't split with an end of 0, a negative or a non-finite end", () => {
		for (const endChars of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
			expect(splitText("filename.txt", endChars)).toEqual({
				start: "filename.txt",
				end: "",
			});
		}
	});

	it("rounds a fractional end down", () => {
		expect(splitText("abcdef", 2.9)).toEqual({ start: "abcd", end: "ef" });
	});

	it("counts emoji, flags and combining marks as one character", () => {
		expect(splitText("👋🌍😊🐶", 3)).toEqual({ start: "👋", end: "🌍😊🐶" });
		expect(splitText("trip🇩🇪🇫🇷", 2)).toEqual({ start: "trip", end: "🇩🇪🇫🇷" });
		expect(splitText("family👨‍👩‍👧", 1)).toEqual({
			start: "family",
			end: "👨‍👩‍👧",
		});
		expect(splitText("cafés", 2)).toEqual({ start: "caf", end: "és" });
	});

	it("handles empty text", () => {
		expect(splitText("", 6)).toEqual({ start: "", end: "" });
	});
});
