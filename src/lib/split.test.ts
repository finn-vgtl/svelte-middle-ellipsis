import { describe, expect, it } from "vitest";

import { afterLast, fileName, splitText } from "./split";

describe("splitText", () => {
	it("keeps the last characters at the end", () => {
		expect(splitText("quarterly-report.pdf", 6)).toEqual({
			head: "",
			start: "quarterly-repo",
			end: "rt.pdf",
		});
	});

	it("puts text that is no longer than the end into the start", () => {
		expect(splitText("a.pdf", 6)).toEqual({
			head: "",
			start: "a.pdf",
			end: "",
		});
		expect(splitText("ab.pdf", 6)).toEqual({
			head: "",
			start: "ab.pdf",
			end: "",
		});
	});

	it("doesn't split with an end of 0, a negative or a non-finite end", () => {
		for (const endChars of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
			expect(splitText("filename.txt", endChars)).toEqual({
				head: "",
				start: "filename.txt",
				end: "",
			});
		}
	});

	it("rounds a fractional end down", () => {
		expect(splitText("abcdef", 2.9)).toEqual({
			head: "",
			start: "abcd",
			end: "ef",
		});
	});

	it("counts emoji, flags and combining marks as one character", () => {
		expect(splitText("👋🌍😊🐶", 3)).toEqual({
			head: "",
			start: "👋",
			end: "🌍😊🐶",
		});
		expect(splitText("trip🇩🇪🇫🇷", 2)).toEqual({
			head: "",
			start: "trip",
			end: "🇩🇪🇫🇷",
		});
		expect(splitText("family👨‍👩‍👧", 1)).toEqual({
			head: "",
			start: "family",
			end: "👨‍👩‍👧",
		});
		expect(splitText("cafés", 2)).toEqual({
			head: "",
			start: "caf",
			end: "és",
		});
	});

	it("handles empty text", () => {
		expect(splitText("", 6)).toEqual({ head: "", start: "", end: "" });
	});

	describe("with a split function", () => {
		it("takes an offset as where the end begins", () => {
			expect(
				splitText("a/b/file.txt", 6, (text) => text.lastIndexOf("/")),
			).toEqual({
				head: "",
				start: "a/b",
				end: "/file.txt",
			});
		});

		it("takes a head and an end", () => {
			expect(
				splitText("IMG_20261128_4021.jpg", 6, () => ({ head: 4, end: 12 })),
			).toEqual({
				head: "IMG_",
				start: "20261128",
				end: "_4021.jpg",
			});
		});

		it("falls back to endChars for a missing, negative or non-finite end", () => {
			for (const end of [undefined, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
				expect(splitText("filename.txt", 4, () => ({ head: 2, end }))).toEqual({
					head: "fi",
					start: "lename",
					end: ".txt",
				});
			}
			expect(splitText("filename.txt", 4, () => -1).end).toBe(".txt");
		});

		it("has no end when the end is the text's length", () => {
			expect(splitText("filename.txt", 4, (text) => text.length)).toEqual({
				head: "",
				start: "filename.txt",
				end: "",
			});
		});

		it("ignores an invalid head", () => {
			for (const head of [-1, Number.NaN]) {
				expect(splitText("abcdef", 2, () => ({ head })).head).toBe("");
			}
		});

		it("clamps offsets past the end of the text", () => {
			expect(splitText("abcdef", 2, () => ({ head: 2, end: 99 }))).toEqual({
				head: "ab",
				start: "cdef",
				end: "",
			});
		});

		it("moves offsets inside a character to its beginning", () => {
			// The flag is two code points, four code units, from 4 to 8.
			expect(splitText("trip🇩🇪x", 0, () => ({ head: 6, end: 8 }))).toEqual({
				head: "trip",
				start: "🇩🇪",
				end: "x",
			});
		});

		it("puts all of the text into the start when head and end leave nothing between them", () => {
			expect(splitText("abcdef", 2, () => ({ head: 4, end: 2 }))).toEqual({
				head: "",
				start: "abcdef",
				end: "",
			});
		});
	});
});

describe("afterLast", () => {
	it("keeps everything from the last delimiter on", () => {
		expect(splitText("src/lib/split.ts", 6, afterLast("/")).end).toBe(
			"/split.ts",
		);
	});

	it("keeps characters before the delimiter", () => {
		expect(
			splitText("report-v2.pdf", 6, afterLast(".", { before: 2 })).end,
		).toBe("v2.pdf");
	});

	it("keeps a head", () => {
		expect(
			splitText("~/Projects/app/src/index.ts", 6, afterLast("/", { head: 2 })),
		).toEqual({
			head: "~/",
			start: "Projects/app/src",
			end: "/index.ts",
		});
	});

	it("falls back to endChars without the delimiter", () => {
		expect(splitText("Makefile", 3, afterLast("/")).end).toBe("ile");
		expect(splitText("Makefile", 3, afterLast("")).end).toBe("ile");
	});

	it("doesn't move the end into the head", () => {
		expect(splitText("a/bcdef", 3, afterLast("/", { head: 3 }))).toEqual({
			head: "a/b",
			start: "c",
			end: "def",
		});
		// The end stops at the head, which leaves nothing to truncate in between.
		expect(
			splitText("ab/cdef", 3, afterLast("/", { before: 9, head: 1 })),
		).toEqual({ head: "", start: "ab/cdef", end: "" });
	});
});

describe("fileName", () => {
	it("keeps the extension", () => {
		expect(splitText("quarterly-report.pdf", 6, fileName()).end).toBe(".pdf");
	});

	it("keeps characters of the name before the extension", () => {
		expect(
			splitText("quarterly-report-v2.pdf", 6, fileName({ before: 2 })).end,
		).toBe("v2.pdf");
	});

	it("keeps only the last extension", () => {
		expect(splitText("backup.tar.gz", 6, fileName()).end).toBe(".gz");
	});

	it("looks at the file name of a path", () => {
		expect(splitText("C:\\Users\\me\\notes", 2, fileName()).end).toBe("es");
		expect(splitText("site.v2/README", 2, fileName()).end).toBe("ME");
		expect(
			splitText("a.b/very-long-name.md", 6, fileName({ before: 99 })).end,
		).toBe("very-long-name.md");
	});

	it("treats a leading dot as part of the name", () => {
		expect(splitText("config/.bashrc", 3, fileName()).end).toBe("hrc");
	});
});
