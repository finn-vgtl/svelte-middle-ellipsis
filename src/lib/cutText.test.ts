import { describe, expect, it } from "vitest";

import { type CutText, cutText, cutToFit, ELLIPSIS } from "./cutText";
import {
	fileName,
	head,
	ratio,
	type SplitText,
	splitText,
	tail,
} from "./split";

const TEXT = "quarterly-report-final-version-2.pdf";
const PATH = "src/routes/settings/notifications/+page.svelte";

const segmenter = new Intl.Segmenter();
const characters = (text: string) =>
	[...segmenter.segment(text)].map(({ segment }) => segment);

/** A width for each character, in place of a font. The ellipsis counts as one character. */
type Widths = (character: string) => number;

/** Every character, and the ellipsis, one unit wide. */
const even: Widths = () => 1;

/** Characters of three different widths, so a run's width does not follow from its length. */
const uneven: Widths = (character) =>
	1 + ((character.codePointAt(0) ?? 0) % 3) / 2;

const widthOf = (text: string, widths: Widths) =>
	characters(text).reduce((sum, character) => sum + widths(character), 0);

/** Measures as the component does: the whole text without a cut, else both parts and the ellipsis. */
const measurer =
	({ head, start, end }: SplitText, widths: Widths) =>
	(cut?: CutText) =>
		cut
			? widthOf(cut.before, widths) + widths("…") + widthOf(cut.after, widths)
			: widthOf(head + start + end, widths);

const cut = (
	text: string,
	split: Parameters<typeof splitText>[1],
	available: number,
	widths = even,
) => {
	const parts = splitText(text, split);
	return cutText(parts, available, measurer(parts, widths));
};

/** Every available width from the ellipsis alone to just short of the full text. */
const widths = (text: string, step = 0.25, scale = even) => {
	const full = widthOf(text, scale);
	const all: number[] = [];
	for (let width = scale("…"); width < full; width += step) all.push(width);
	return all;
};

describe("cutText", () => {
	it("does not cut a text that fits", () => {
		expect(cut(TEXT, tail(6), 36)).toBeUndefined();
		expect(cut(TEXT, tail(6), 35.9)).toBeDefined();
	});

	it("cuts the start at its end and keeps the end", () => {
		// Eight characters, the ellipsis and the six of the end make fifteen.
		expect(cut(TEXT, tail(6), 15.5)).toEqual({
			before: "quarterl",
			after: "-2.pdf",
		});
	});

	it("drops spaces before the ellipsis and keeps the others", () => {
		// "one  two  " and the ellipsis and ".pdf" would fit; the spaces before the ellipsis go.
		expect(cut("one  two  three  four.pdf", tail(4), 15.5)?.before).toBe(
			"one  two",
		);
	});

	it("cuts the end at its beginning once nothing else is left", () => {
		// The ellipsis and three characters.
		expect(cut(TEXT, tail(6), 4.5)).toEqual({ before: "", after: "pdf" });
	});

	it("keeps the end of text no longer than the end, cut at its beginning", () => {
		// The ellipsis and six characters.
		expect(cut("notes.md", tail(8), 7.5)).toEqual({
			before: "",
			after: "tes.md",
		});
		expect(cut("notes.md", fileName(), 7.5)).toEqual({
			before: "not",
			after: ".md",
		});
	});

	it("shows the ellipsis alone when nothing else fits", () => {
		expect(cut(TEXT, tail(6), 1.5)).toEqual({ before: "", after: "" });
		expect(cut(TEXT, tail(6), 0.5)).toEqual({ before: "", after: "" });
	});

	it("truncates at the end when there is nothing to keep", () => {
		expect(cut(TEXT, tail(0), 10)).toEqual({
			before: TEXT.slice(0, 9),
			after: "",
		});
	});

	it("never cuts a character in half", () => {
		const text = "🇩🇪🇫🇷🇮🇹🇪🇸👨‍👩‍👧.txt";
		expect(cut(text, tail(4), 7.5)).toEqual({ before: "🇩🇪🇫🇷", after: ".txt" });
	});

	it("keeps the ellipsis in front of the end at every width", () => {
		const split = (text: string) => text.lastIndexOf("/");
		for (const width of widths(PATH)) {
			const { before, after } = cut(PATH, split, width) as CutText;
			const context = `at ${width}: "${before}…${after}"`;
			expect(PATH.startsWith(before), context).toBe(true);
			expect("/+page.svelte".endsWith(after), context).toBe(true);
			if (width >= 2) expect(after, context).not.toBe("");
		}
	});

	describe("at every width", () => {
		const afterSlash = (text: string) => text.lastIndexOf("/");
		const cases = [
			["an end", PATH, afterSlash],
			["a head and an end", PATH, () => ({ head: 4, end: afterSlash(PATH) })],
			["a head", PATH, head("/")],
			["a head at a ratio", PATH, head("/", { ratio: 0.25 })],
			["a ratio", PATH, ratio(1 / 3)],
			["nothing to keep", TEXT, tail(0)],
		] as const;

		for (const [name, text, split] of cases) {
			for (const [scale, scaleName] of [
				[even, "even"],
				[uneven, "uneven"],
			] as const) {
				it(`fits with ${name}, in ${scaleName} widths`, () => {
					const parts = splitText(text, split);
					const measure = measurer(parts, scale);
					for (const width of widths(text, 0.25, scale)) {
						const result = cutText(parts, width, measure) as CutText;
						const context = `at ${width}: "${result.before}…${result.after}"`;
						expect(measure(result), context).toBeLessThanOrEqual(width);
						expect(text.startsWith(result.before), context).toBe(true);
						expect(text.endsWith(result.after), context).toBe(true);
					}
				});
			}
		}

		it("never takes a character from either side as the space widens", () => {
			for (const split of [
				ratio(1 / 3),
				ratio(0.5),
				head("/", { ratio: 0.25 }),
				() => ({ head: 4, ratio: 0.5 }),
				head("/"),
				afterSlash,
			]) {
				for (const scale of [even, uneven]) {
					const parts = splitText(PATH, split);
					const measure = measurer(parts, scale);
					let previous: CutText | undefined;
					for (const width of widths(PATH, 0.125, scale)) {
						const result = cutText(parts, width, measure) as CutText;
						if (previous) {
							const context = `at ${width}: "${previous.before}…${previous.after}" to "${result.before}…${result.after}"`;
							expect(
								characters(result.before).length,
								context,
							).toBeGreaterThanOrEqual(characters(previous.before).length);
							expect(
								characters(result.after).length,
								context,
							).toBeGreaterThanOrEqual(characters(previous.after).length);
						}
						previous = result;
					}
				}
			}
		});

		it("is never a character short without a ratio", () => {
			for (const scale of [even, uneven]) {
				const parts = splitText(PATH, afterSlash);
				const measure = measurer(parts, scale);
				for (const width of widths(PATH, 0.25, scale)) {
					const { before, after } = cutText(parts, width, measure) as CutText;
					const context = `at ${width}: "${before}…${after}"`;
					// One more character on whichever side is cut would not fit: the start while the end is whole.
					if (after === parts.end) {
						const more = characters(parts.start)
							.slice(0, characters(before).length + 1)
							.join("");
						expect(measure({ before: more, after }), context).toBeGreaterThan(
							width,
						);
					} else {
						const more = characters(parts.end)
							.slice(-(characters(after).length + 1))
							.join("");
						expect(
							measure({ before: "", after: more }),
							context,
						).toBeGreaterThan(width);
					}
				}
			}
		});
	});

	describe("head", () => {
		it("cuts everything after the head first, then the head at its end", () => {
			// The head is far wider than half, and still nothing of it is cut.
			expect(cut(PATH, head("/"), 7.5)).toEqual({
				before: "src/",
				after: "te",
			});
			expect(cut(PATH, head("/"), 5.5)).toEqual({ before: "src/", after: "" });
			expect(cut(PATH, head("/"), 3.5)).toEqual({ before: "sr", after: "" });
		});

		it("keeps the whole head at every width it fits", () => {
			for (const scale of [even, uneven]) {
				for (const width of widths(PATH, 0.25, scale)) {
					const { before, after } = cut(
						PATH,
						head("/"),
						width,
						scale,
					) as CutText;
					const context = `at ${width}: "${before}…${after}"`;
					// Either the whole head and what fits of the rest, or part of the head alone.
					if (before === "src/")
						expect(PATH.endsWith(after), context).toBe(true);
					else {
						expect(after, context).toBe("");
						expect("src/".startsWith(before), context).toBe(true);
						expect(widthOf("src/…", scale), context).toBeGreaterThan(width);
					}
				}
			}
		});
	});

	describe("head at a ratio of 0.5", () => {
		const split = () => ({ head: 9, end: TEXT.length - 6, ratio: 0.5 });

		it("keeps the head and cuts what follows it at its beginning", () => {
			// The head, the ellipsis and the last ten characters.
			expect(cut(TEXT, split, 20.5)).toEqual({
				before: "quarterly",
				after: TEXT.slice(-10),
			});
		});

		it("keeps the ellipsis in the middle once it gets there, cutting into the end", () => {
			// Each half of the space beside the ellipsis holds five characters and three quarters of
			// another. The head is wider than half, so both sides shrink, and the end the split set is
			// cut too. Neither side gets what the other leaves over.
			expect(cut(TEXT, split, 12.5)).toEqual({
				before: "quart",
				after: "2.pdf",
			});
		});

		it("cuts the head to its half once it is wider, even with space left over", () => {
			// Each half of the space beside the ellipsis holds three characters and three quarters of
			// another, so the head loses a character, though the half after it has room to spare.
			expect(cut(PATH, () => ({ head: 4, ratio: 0.5 }), 8.5)).toEqual({
				before: "src",
				after: "lte",
			});
			// With room for the head in its half, it is whole, and what follows it fills the rest.
			expect(cut(PATH, () => ({ head: 4, ratio: 0.5 }), 9.5)).toEqual({
				before: "src/",
				after: "elte",
			});
		});

		it("stays balanced at every width once centred", () => {
			const balanced = () => ({ head: 4, ratio: 0.5 });
			let centred = 0;
			for (const width of widths(PATH)) {
				const { before, after } = cut(PATH, balanced, width) as CutText;
				const context = `at ${width}: "${before}…${after}"`;
				if (before === "src/") {
					// Before the middle: everything after the head is about as wide as the head, or wider.
					expect(after.length, context).toBeGreaterThanOrEqual(
						before.length - 1,
					);
				} else {
					centred++;
					// Within a character either way.
					expect(
						Math.abs(before.length - after.length),
						context,
					).toBeLessThanOrEqual(1);
				}
			}
			expect(centred).toBeGreaterThan(0);
		});
	});

	describe("ratio", () => {
		it("keeps the ellipsis at the ratio at every width", () => {
			for (const width of widths(PATH)) {
				const { before, after } = cut(PATH, ratio(1 / 3), width) as CutText;
				const context = `at ${width}: "${before}…${after}"`;
				expect(before.length + after.length, context).toBeLessThan(PATH.length);
				// Within a character either way.
				const sides = before.length + after.length;
				expect(
					Math.abs(before.length - sides / 3),
					context,
				).toBeLessThanOrEqual(1);
			}
		});

		it("truncates at the end with a ratio of 1 and at the beginning with 0", () => {
			expect(cut(TEXT, ratio(1), 10)).toEqual({
				before: TEXT.slice(0, 9),
				after: "",
			});
			expect(cut(TEXT, ratio(0), 10)).toEqual({
				before: "",
				after: TEXT.slice(-9),
			});
		});

		it("lets a head settle at the ratio", () => {
			// "src/" is a quarter of 16 characters, so it stays whole beside twelve.
			expect(cut(PATH, head("/", { ratio: 0.25 }), 17.5)).toEqual({
				before: "src/",
				after: PATH.slice(-12),
			});
			// A quarter of 12.5 characters is less than the head, so it is cut too: the side after
			// keeps nine characters, and the side before the remaining three.
			expect(cut(PATH, head("/", { ratio: 0.25 }), 13.5)).toEqual({
				before: "src",
				after: PATH.slice(-9),
			});
		});
	});

	describe("cutToFit", () => {
		/**
		 * Wraps like `overflow-wrap: anywhere` in a monospace font: `columns` characters a line, the
		 * ellipsis counting as one, and fits in `lines` lines.
		 */
		const wrapped =
			(parts: SplitText, columns: number, lines: number) => (cut?: CutText) => {
				const drawn = cut
					? cut.before + ELLIPSIS + cut.after
					: parts.head + parts.start + parts.end;
				return Math.ceil(characters(drawn).length / columns) <= lines;
			};
		const cutWrapped = (
			text: string,
			split: Parameters<typeof splitText>[1],
			columns: number,
			lines: number,
		) => {
			const parts = splitText(text, split);
			return cutToFit(parts, wrapped(parts, columns, lines));
		};

		it("does not cut a text that fits in the lines", () => {
			expect(cutWrapped(TEXT, tail(6), 18, 2)).toBeUndefined();
			expect(cutWrapped(TEXT, tail(6), 17, 2)).toBeDefined();
		});

		it("fills the lines and keeps the end", () => {
			// Two lines of ten: thirteen characters, the ellipsis and the six of the end.
			expect(cutWrapped(TEXT, tail(6), 10, 2)).toEqual({
				before: TEXT.slice(0, 13),
				after: "-2.pdf",
			});
		});

		it("cuts the end at its beginning once it needs all the lines", () => {
			// Two lines of four hold the ellipsis and seven characters.
			expect(cutWrapped(PATH, tail("/"), 4, 2)).toEqual({
				before: "",
				after: ".svelte",
			});
		});

		it("keeps the head and cuts what follows it at its beginning", () => {
			expect(cutWrapped(PATH, head("/"), 5, 2)).toEqual({
				before: "src/",
				after: PATH.slice(-5),
			});
		});

		it("cuts the head at its end once nothing else fits", () => {
			expect(cutWrapped(PATH, head("/"), 2, 2)).toEqual({
				before: "src",
				after: "",
			});
		});

		it("ignores a ratio", () => {
			const parts = splitText(PATH, head("/", { ratio: 0.5 }));
			expect(cutToFit(parts, wrapped(parts, 5, 2))).toEqual({
				before: "src/",
				after: PATH.slice(-5),
			});
		});
	});
});
