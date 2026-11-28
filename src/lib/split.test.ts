import { describe, expect, it } from "vitest";

import { fileName, head, ratio, splitText, tail } from "./split";

const parts = (start: string, end = "") => ({ head: "", start, end });

describe("splitText", () => {
	it("takes an offset as where the end begins", () => {
		expect(splitText("a/b/file.txt", (text) => text.lastIndexOf("/"))).toEqual(
			parts("a/b", "/file.txt"),
		);
	});

	it("has no end for a missing, negative or non-finite end", () => {
		for (const end of [undefined, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
			expect(splitText("filename.txt", () => ({ end }))).toEqual(
				parts("filename.txt"),
			);
		}
		expect(splitText("filename.txt", () => -1)).toEqual(parts("filename.txt"));
	});

	it("has no end when the end is the text's length", () => {
		expect(splitText("filename.txt", (text) => text.length)).toEqual(
			parts("filename.txt"),
		);
	});

	it("keeps all of the text as the end when the end begins at 0", () => {
		expect(splitText("abc", () => 0)).toEqual(parts("", "abc"));
	});

	it("takes a head, which keeps no end and is kept as long as it fits", () => {
		expect(
			splitText("IMG_20261128_4021.jpg", () => ({ head: 4, end: 12 })),
		).toEqual({
			head: "IMG_",
			start: "20261128_4021.jpg",
			end: "",
			ratio: 1,
		});
	});

	it("takes a ratio, with or without a head", () => {
		expect(splitText("abcdef", () => ({ ratio: 0.25 }))).toEqual({
			...parts("abcdef"),
			ratio: 0.25,
		});
		expect(splitText("abcdef", () => ({ head: 2, ratio: 0.25 }))).toEqual({
			head: "ab",
			start: "cdef",
			end: "",
			ratio: 0.25,
		});
	});

	it("clamps a ratio to 0–1 and ignores a non-finite one", () => {
		expect(splitText("abc", () => ({ ratio: 2 })).ratio).toBe(1);
		expect(splitText("abc", () => ({ ratio: -1 })).ratio).toBe(0);
		expect(splitText("abc", () => ({ ratio: Number.NaN }))).toEqual(
			parts("abc"),
		);
	});

	it("ignores an invalid or zero head", () => {
		for (const h of [-1, Number.NaN, 0]) {
			expect(splitText("abcdef", () => ({ head: h, end: 4 }))).toEqual(
				parts("abcd", "ef"),
			);
		}
	});

	it("clamps offsets past the end of the text", () => {
		expect(splitText("abcdef", () => ({ end: 99 }))).toEqual(parts("abcdef"));
		expect(splitText("abcdef", () => ({ head: 99 })).head).toBe("abcdef");
	});

	it("moves offsets inside a character to its beginning", () => {
		// The flag is two code points, four code units, from 4 to 8.
		expect(splitText("trip🇩🇪x", () => 6)).toEqual(parts("trip", "🇩🇪x"));
		expect(splitText("trip🇩🇪x", () => ({ head: 6 })).head).toBe("trip");
	});

	it("handles empty text", () => {
		expect(splitText("", tail(6))).toEqual(parts(""));
	});
});

describe("tail", () => {
	describe("with a count", () => {
		it("keeps the last characters", () => {
			expect(splitText("quarterly-report.pdf", tail(6))).toEqual(
				parts("quarterly-repo", "rt.pdf"),
			);
		});

		it("keeps text that is no longer than the end as the end", () => {
			expect(splitText("a.pdf", tail(6))).toEqual(parts("", "a.pdf"));
			expect(splitText("ab.pdf", tail(6))).toEqual(parts("", "ab.pdf"));
		});

		it("has no end with 0, a negative or a non-finite count", () => {
			for (const count of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
				expect(splitText("filename.txt", tail(count))).toEqual(
					parts("filename.txt"),
				);
			}
		});

		it("rounds a fractional count down", () => {
			expect(splitText("abcdef", tail(2.9))).toEqual(parts("abcd", "ef"));
		});

		it("counts emoji, flags and combining marks as one character", () => {
			expect(splitText("👋🌍😊🐶", tail(3))).toEqual(parts("👋", "🌍😊🐶"));
			expect(splitText("trip🇩🇪🇫🇷", tail(2))).toEqual(parts("trip", "🇩🇪🇫🇷"));
			expect(splitText("family👨‍👩‍👧", tail(1))).toEqual(
				parts("family", "👨‍👩‍👧"),
			);
			expect(splitText("cafés", tail(2))).toEqual(parts("caf", "és"));
		});
	});

	describe("with a delimiter", () => {
		it("keeps everything from the last delimiter on", () => {
			expect(splitText("src/lib/split.ts", tail("/")).end).toBe("/split.ts");
		});

		it("keeps characters before the delimiter", () => {
			expect(splitText("report-v2.pdf", tail(".", { before: 2 })).end).toBe(
				"v2.pdf",
			);
			expect(splitText("ab.pdf", tail(".", { before: 9 }))).toEqual(
				parts("", "ab.pdf"),
			);
		});

		it("truncates at the end without the delimiter", () => {
			expect(splitText("Makefile", tail("/"))).toEqual(parts("Makefile"));
			expect(splitText("Makefile", tail(""))).toEqual(parts("Makefile"));
		});

		it("splits as `otherwise` says without the delimiter", () => {
			expect(splitText("Makefile", tail("/", { otherwise: tail(3) })).end).toBe(
				"ile",
			);
		});
	});
});

describe("head", () => {
	it("keeps the first characters", () => {
		expect(splitText("abcdef", head(2))).toMatchObject({
			head: "ab",
			start: "cdef",
			ratio: 1,
		});
		expect(splitText("👋🌍😊", head(1)).head).toBe("👋");
	});

	it("truncates at the end with a count of 0", () => {
		expect(splitText("abcdef", head(0))).toEqual(parts("abcdef"));
	});

	it("keeps everything up to and including the first delimiter", () => {
		expect(splitText("~/Projects/app/index.ts", head("/")).head).toBe("~/");
		expect(splitText("ab--cd", head("--")).head).toBe("ab--");
	});

	it("takes a ratio", () => {
		expect(splitText("ab-cd", head("-", { ratio: 0.25 })).ratio).toBe(0.25);
		expect(splitText("abcdef", head(2, { ratio: 1 })).ratio).toBe(1);
	});

	it("splits as `otherwise` says without the delimiter", () => {
		expect(splitText("abcdef", head("/"))).toEqual(parts("abcdef"));
		expect(splitText("abcdef", head("/", { otherwise: tail(2) })).end).toBe(
			"ef",
		);
	});
});

describe("ratio", () => {
	it("keeps no head and no end", () => {
		expect(splitText("abcdef", ratio(1 / 3))).toEqual({
			...parts("abcdef"),
			ratio: 1 / 3,
		});
	});
});

describe("fileName", () => {
	it("keeps the extension", () => {
		expect(splitText("quarterly-report.pdf", fileName()).end).toBe(".pdf");
	});

	it("keeps characters of the name before the extension", () => {
		expect(
			splitText("quarterly-report-v2.pdf", fileName({ before: 2 })).end,
		).toBe("v2.pdf");
	});

	it("keeps only the last extension", () => {
		expect(splitText("backup.tar.gz", fileName()).end).toBe(".gz");
	});

	it("looks at the file name of a path", () => {
		expect(
			splitText("a.b/very-long-name.md", fileName({ before: 99 })).end,
		).toBe("very-long-name.md");
	});

	it("truncates at the end without an extension, or as `otherwise` says", () => {
		expect(splitText("C:\\Users\\me\\notes", fileName())).toEqual(
			parts("C:\\Users\\me\\notes"),
		);
		expect(
			splitText("site.v2/README", fileName({ otherwise: tail(2) })).end,
		).toBe("ME");
		// A leading dot is part of the name.
		expect(
			splitText("config/.bashrc", fileName({ otherwise: tail(3) })).end,
		).toBe("hrc");
	});
});
