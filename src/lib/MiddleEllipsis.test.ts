import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import type { CutText } from "./cutText";
import MiddleEllipsis from "./MiddleEllipsis.svelte";
import { fillProbe, fitsWrapped } from "./probe";
import { characterEnds, fileName, head, ratio, splitText, tail } from "./split";
import type { MiddleEllipsisProps } from "./types";

const TEXT = "quarterly-report-final-version-2.pdf";
const PATH = "src/routes/settings/notifications/+page.svelte";

const rect = (element: Element) => element.getBoundingClientRect();

const mount = async (props: MiddleEllipsisProps) => {
	const screen = await render(MiddleEllipsis, {
		props: { style: "font: 16px monospace", ...props },
	});
	const host = screen.container.firstElementChild as HTMLElement;
	const text = host.querySelector(".text") as HTMLElement;
	const slot = host.querySelector(".slot") as HTMLElement;
	/** The drawn text in parts, or `undefined` while the full text shows. */
	const drawn = () => {
		const pieces = host.querySelectorAll<HTMLElement>(".drawn .piece");
		if (pieces.length === 0) return undefined;
		const [before, ellipsis, after] = [...pieces];
		return {
			before: before.dataset.text ?? "",
			after: after.dataset.text ?? "",
			pieces: { before, ellipsis, after },
			line: host.querySelector(".line") as HTMLElement,
		};
	};
	/**
	 * The width of one character, in the monospace font the tests use by default. Measured apart
	 * from the text, which a long text would make look narrower than it is.
	 */
	const character = () => {
		const probe = document.createElement("span");
		probe.style.position = "absolute";
		probe.textContent = "0".repeat(10);
		host.append(probe);
		const width = rect(probe).width / 10;
		probe.remove();
		return width;
	};
	return { ...screen, host, text, slot, drawn, character };
};

/** Waits until the text is drawn cut, and returns how. */
const cutOf = async (
	drawn: () => ReturnType<Awaited<ReturnType<typeof mount>>["drawn"]>,
) => {
	await vi.waitFor(() => expect(drawn()).toBeDefined());
	return drawn() as NonNullable<ReturnType<typeof drawn>>;
};

/** Collects the errors a ResizeObserver reports when its callback changes the layout it observes. */
const resizeObserverLoops = () => {
	const errors: string[] = [];
	const listener = (event: ErrorEvent) => {
		if (event.message.includes("ResizeObserver loop"))
			errors.push(event.message);
	};
	window.addEventListener("error", listener);
	return {
		errors,
		stop: () => window.removeEventListener("error", listener),
	};
};

describe("MiddleEllipsis", () => {
	describe("layout", () => {
		it("shows the full text when it fits", async () => {
			const { host, text, drawn } = await mount({ text: TEXT });
			expect(drawn()).toBeUndefined();
			expect(text.textContent).toBe(TEXT);
			expect(getComputedStyle(text).color).not.toBe("rgba(0, 0, 0, 0)");
			expect(host.hasAttribute("title")).toBe(false);
		});

		it("cuts the middle and keeps the end", async () => {
			const { host, drawn } = await mount({ text: TEXT });
			host.style.maxWidth = "150px";
			const { before, after } = await cutOf(drawn);
			expect(after).toBe("-2.pdf");
			expect(before.length).toBeGreaterThan(0);
			expect(TEXT.startsWith(before)).toBe(true);
		});

		it("fills the space with as many characters as fit", async () => {
			const { host, slot, drawn, character } = await mount({ text: TEXT });
			const width = character();
			host.style.maxWidth = `${15.5 * width}px`;
			const { before, line } = await cutOf(drawn);
			// Eight characters, the ellipsis and the six of the end make fifteen.
			expect([...before].length).toBe(8);
			expect(rect(line).width).toBeLessThanOrEqual(rect(slot).width + 0.01);
		});

		it("draws the ellipsis between the parts, in one line", async () => {
			const { host, drawn } = await mount({ text: TEXT });
			host.style.maxWidth = "150px";
			const { pieces } = await cutOf(drawn);
			expect(rect(pieces.ellipsis).left).toBeCloseTo(
				rect(pieces.before).right,
				1,
			);
			expect(rect(pieces.after).left).toBeCloseTo(
				rect(pieces.ellipsis).right,
				1,
			);
			expect(rect(pieces.after).top).toBe(rect(pieces.before).top);
		});

		it("draws over the full text, on the same line", async () => {
			const { host, text, drawn } = await mount({ text: TEXT });
			host.style.maxWidth = "150px";
			await cutOf(drawn);
			expect(getComputedStyle(text).color).toBe("rgba(0, 0, 0, 0)");
			const box = rect(host.querySelector(".drawn") as HTMLElement);
			expect(box.toJSON()).toEqual(rect(text).toJSON());
		});

		it("keeps the drawn text inside the space at every width", async () => {
			// Left-to-right, with a right-to-left run where the text is cut.
			const mixed = "docs/דוחות-רבעוניים-סופיים/report.pdf";
			const afterSlash = (text: string) => text.lastIndexOf("/");
			for (const [text, split] of [
				[PATH, afterSlash],
				[PATH, (text: string) => ({ head: 4, end: afterSlash(text) })],
				[PATH, head("/")],
				[PATH, ratio(1 / 3)],
				[mixed, afterSlash],
				["مستند-التقرير-الفصلي-النهائي.docx", undefined],
			] as const) {
				const { host, slot, drawn, unmount } = await mount({
					text,
					split,
					style: "font: 17.6px sans-serif",
				});
				const full = rect(host).width;
				for (let width = 20; width < full - 1; width += 7.3) {
					host.style.maxWidth = `${width}px`;
					await vi.waitFor(() => {
						const cut = drawn();
						expect(cut).toBeDefined();
						const { before, after, line } = cut as NonNullable<typeof cut>;
						const context = `${text} at ${width.toFixed(1)}px: "${before}…${after}"`;
						expect(rect(line).width, context).toBeLessThanOrEqual(
							rect(slot).width + 0.01,
						);
					});
				}
				unmount();
			}
		});

		it("notices an overflow of less than a pixel", async () => {
			const { host } = await mount({ text: TEXT });
			// A size where the text and a narrower box round to the same whole pixel, which is all
			// that scrollWidth and clientWidth tell apart.
			let full = 0;
			for (let size = 16; size < 17; size += 0.05) {
				host.style.font = `${size}px sans-serif`;
				full = rect(host).width;
				if (full - (Math.round(full) - 0.5) > 0.2) break;
			}
			host.style.maxWidth = `${Math.round(full) - 0.45}px`;
			await vi.waitFor(() => expect(host.title).toBe(TEXT));
		});

		it("never gets wider than the space", async () => {
			const { host, slot } = await mount({ text: TEXT });
			host.style.maxWidth = "80px";
			expect(rect(host).width).toBeCloseTo(80, 0);
			expect(rect(slot).right).toBeLessThanOrEqual(rect(host).right + 0.01);
		});
	});

	describe("direction", () => {
		it("keeps the end on the left in right-to-left text", async () => {
			const { host, drawn } = await mount({
				text: "דוח-רבעוני-סופי-גרסה-2.pdf",
				style: "font: 16px sans-serif; max-width: 101px",
			});
			expect(host.dir).toBe("auto");
			const { pieces } = await cutOf(drawn);
			expect(rect(pieces.ellipsis).right).toBeLessThanOrEqual(
				rect(pieces.before).left + 0.5,
			);
			expect(rect(pieces.after).right).toBeLessThanOrEqual(
				rect(pieces.ellipsis).left + 0.5,
			);
		});

		it("keeps the ellipsis between the parts in mixed text", async () => {
			const { host, drawn } = await mount({
				text: "docs/דוחות-רבעוניים-סופיים/report.pdf",
				split: (text) => text.lastIndexOf("/"),
				style: "font: 16px sans-serif",
			});
			// A few characters short, so the cut falls in the right-to-left run in any font.
			host.style.maxWidth = `${rect(host).width - 30}px`;
			const { before, pieces } = await cutOf(drawn);
			expect(before).toMatch(/^docs\/[֐-׿]/);
			expect(rect(pieces.ellipsis).left).toBeGreaterThanOrEqual(
				rect(pieces.before).right - 0.5,
			);
			expect(rect(pieces.after).left).toBeGreaterThanOrEqual(
				rect(pieces.ellipsis).right - 0.5,
			);
		});
	});

	describe("forced direction", () => {
		it("puts the end on the left of Latin text with dir=rtl", async () => {
			const { host, drawn } = await mount({ text: TEXT, dir: "rtl" });
			host.style.maxWidth = "150px";
			const { after, pieces } = await cutOf(drawn);
			expect(after).toBe("-2.pdf");
			expect(rect(pieces.after).right).toBeLessThanOrEqual(
				rect(pieces.before).left + 0.5,
			);
		});
	});

	describe("split", () => {
		it("keeps the head and cuts what follows it", async () => {
			const { host, drawn } = await mount({ text: PATH, split: head("/") });
			host.style.maxWidth = `${rect(host).width / 2}px`;
			const { before, after } = await cutOf(drawn);
			expect(before).toBe("src/");
			expect(after.length).toBeGreaterThan(0);
			expect(PATH.endsWith(after)).toBe(true);
		});
	});

	describe("truncated", () => {
		it("updates when the available width changes", async () => {
			const loops = resizeObserverLoops();
			const { host } = await mount({ text: TEXT });
			expect(host.hasAttribute("title")).toBe(false);

			for (const width of ["120px", "", "155px", "90px", ""]) {
				host.style.maxWidth = width;
				const expected = width ? TEXT : null;
				await vi.waitFor(() =>
					expect(host.getAttribute("title")).toBe(expected),
				);
			}
			loops.stop();
			expect(loops.errors).toEqual([]);
		});

		it("updates when the text changes", async () => {
			const { host, rerender, drawn } = await mount({
				text: "short.txt",
				style: "font: 16px monospace; max-width: 150px",
			});
			expect(host.hasAttribute("title")).toBe(false);
			await rerender({ text: TEXT });
			await vi.waitFor(() => expect(host.title).toBe(TEXT));
			expect(drawn()?.after).toBe("-2.pdf");
		});
	});

	describe("title", () => {
		it("can be turned off", async () => {
			const { host } = await mount({
				text: TEXT,
				showTitle: false,
				style: "font: 16px monospace; max-width: 100px",
			});
			expect(host.hasAttribute("title")).toBe(false);
		});

		it("prefers a title that is passed in", async () => {
			const { host } = await mount({ text: TEXT, title: "Report" });
			expect(host.title).toBe("Report");
		});
	});

	describe("attachments", () => {
		it("runs them on the host, where they see the title", async () => {
			const titles: (string | null)[] = [];
			let attachedTo: Element | undefined;
			const { host } = await mount({
				text: TEXT,
				style: "font: 16px monospace; max-width: 150px",
				[createAttachmentKey()]: (element: HTMLElement) => {
					attachedTo = element;
					const observer = new MutationObserver(() =>
						titles.push(element.getAttribute("title")),
					);
					observer.observe(element, { attributeFilter: ["title"] });
					return () => observer.disconnect();
				},
			});
			expect(attachedTo).toBe(host);
			await vi.waitFor(() => expect(titles).toContain(TEXT));
		});
	});

	describe("accessibility", () => {
		it("exposes the full text once and hides the drawn text", async () => {
			const { host, text, drawn } = await mount({ text: TEXT });
			host.style.maxWidth = "150px";
			await cutOf(drawn);
			expect(host.hasAttribute("aria-label")).toBe(false);
			expect(text.textContent).toBe(TEXT);
			expect(text.closest("[aria-hidden]")).toBeNull();
			expect(host.querySelector(".drawn")?.getAttribute("aria-hidden")).toBe(
				"true",
			);
			expect(host.querySelector(".probe")?.getAttribute("aria-hidden")).toBe(
				"true",
			);
		});
	});

	describe("selection", () => {
		const select = (element: Element) => {
			const selection = document.getSelection() as Selection;
			selection.selectAllChildren(element);
			return selection;
		};

		it("selects the text as a whole", async () => {
			const { text } = await mount({ text: TEXT });
			const style = getComputedStyle(text);
			expect(style.userSelect || style.webkitUserSelect).toBe("all");
		});

		it("copies exactly the full text while truncated", async () => {
			const { host, text, drawn } = await mount({ text: TEXT });
			host.style.maxWidth = "150px";
			await cutOf(drawn);
			// Selecting any of the text selects all of it.
			const selection = select(text);
			expect(selection.toString()).toBe(TEXT);
			selection.removeAllRanges();
		});

		it("shows the drawn text as selected while the text is", async () => {
			const { host, drawn } = await mount({ text: TEXT });
			host.style.maxWidth = "150px";
			const { line } = await cutOf(drawn);
			const unselected = getComputedStyle(line).backgroundColor;

			const selection = select(host);
			await vi.waitFor(() =>
				expect(getComputedStyle(line).backgroundColor).not.toBe(unselected),
			);
			selection.removeAllRanges();
			await vi.waitFor(() =>
				expect(getComputedStyle(line).backgroundColor).toBe(unselected),
			);
		});

		it("hides the native highlight of the full text while truncated", async () => {
			const { host, text, drawn } = await mount({ text: TEXT });
			host.style.maxWidth = "150px";
			await cutOf(drawn);
			const highlight = getComputedStyle(text, "::selection");
			expect(highlight.backgroundColor).toBe("rgba(0, 0, 0, 0)");
		});
	});

	describe("attributes", () => {
		it("detects the direction from the text unless one is passed", async () => {
			expect((await mount({ text: TEXT })).host.dir).toBe("auto");
			expect((await mount({ text: TEXT, dir: "rtl" })).host.dir).toBe("rtl");
		});

		it("adds a passed class to its own", async () => {
			const { host } = await mount({ text: TEXT, class: "file-name" });
			expect(host.className).toContain("middle-ellipsis");
			expect(host.className).toContain("file-name");
		});
	});

	describe("lines", () => {
		const TITLE =
			"Quarterly planning notes for the platform team offsite, 2026-11-30";

		/** The tops of the lines an inline element is laid out on, a pixel apart at least. */
		const lineTops = (element: Element | Range) => {
			const tops: number[] = [];
			for (const { top, width } of element.getClientRects()) {
				if (width > 0 && tops.every((other) => Math.abs(other - top) > 1))
					tops.push(top);
			}
			return tops;
		};

		const SIDEBAR_PATH = "src/routes/settings/notifications/email/+page.svelte";

		/** Whether the ellipsis and the first character of `after` fit on a line of `width` together. */
		const fitsBeside = (host: HTMLElement, after: string, width: number) => {
			const probe = document.createElement("span");
			probe.style.cssText = "position: absolute; white-space: pre";
			probe.textContent = `…${after.slice(0, characterEnds(after)[0])}`;
			host.append(probe);
			const fits = rect(probe).width <= width;
			probe.remove();
			return fits;
		};

		/** The rectangle of the first or last line an inline element is on. */
		const firstLine = (element: Element) => element.getClientRects()[0];
		const lastLine = (element: Element) => {
			const rects = element.getClientRects();
			return rects[rects.length - 1];
		};

		it("wraps without cutting while the text fits in the lines", async () => {
			const { host, text, drawn } = await mount({
				text: TITLE,
				lines: 3,
				style: "font: 16px monospace; width: 300px",
			});
			expect(getComputedStyle(host).display).toBe("block");
			expect(drawn()).toBeUndefined();
			expect(host.hasAttribute("title")).toBe(false);
			const range = document.createRange();
			range.selectNodeContents(text);
			expect(lineTops(range).length).toBe(3);
		});

		it("cuts the middle on the last line and keeps the end", async () => {
			const { host, drawn } = await mount({
				text: TITLE,
				lines: 2,
				split: tail(10),
				style: "font: 16px monospace; width: 200px",
			});
			const { before, after, line } = await cutOf(drawn);
			expect(after).toBe("2026-11-30");
			expect(TITLE.startsWith(before)).toBe(true);
			expect(lineTops(line).length).toBe(2);
			expect(host.title).toBe(TITLE);
		});

		it("draws exactly the lines, as high as the clamped full text", async () => {
			for (const lines of [2, 3]) {
				const { host, text, drawn, unmount } = await mount({
					text: TITLE.repeat(3),
					lines,
					style: "font: 16px monospace; width: 150px",
				});
				const single = await mount({
					text: "x",
					style: "font: 16px monospace",
				});
				const lineHeight = rect(single.host).height;
				single.unmount();
				const { line } = await cutOf(drawn);
				const box = host.querySelector(".drawn") as HTMLElement;
				expect(lineTops(line).length).toBe(lines);
				expect(rect(box).height).toBeCloseTo(lines * lineHeight, 1);
				expect(rect(text).height).toBeCloseTo(lines * lineHeight, 1);
				unmount();
			}
		});

		it("never grows past the lines while narrowing, before it measures again", async () => {
			const { host, text, drawn } = await mount({
				text: TITLE.repeat(2),
				lines: 2,
				style: "font: 16px monospace; width: 300px",
			});
			await cutOf(drawn);
			const height = rect(host).height;
			expect(rect(text).height).toBeCloseTo(height, 1);
			// Laid out at once, before the component sees the new width: the previous cut is still
			// drawn, and wraps over more lines than fit.
			for (const width of [250, 200, 150, 100]) {
				host.style.width = `${width}px`;
				expect(rect(host).height, `at ${width}px`).toBeCloseTo(height, 1);
			}
		});

		it("cuts the end at its beginning once it needs all the lines", async () => {
			const { drawn } = await mount({
				text: PATH,
				lines: 2,
				split: tail("/"),
				style: "font: 16px monospace; width: 50px",
			});
			const { before, after, line } = await cutOf(drawn);
			expect(before).toBe("");
			expect("/+page.svelte".endsWith(after)).toBe(true);
			expect(after.length).toBeLessThan("/+page.svelte".length);
			expect(lineTops(line).length).toBeLessThanOrEqual(2);
		});

		it("keeps the head and cuts what follows it", async () => {
			const { drawn } = await mount({
				text: PATH,
				lines: 2,
				split: head("/"),
				style: "font: 16px monospace; width: 120px",
			});
			const { before, after } = await cutOf(drawn);
			expect(before).toBe("src/");
			expect(PATH.endsWith(after)).toBe(true);
		});

		it("ignores a ratio", async () => {
			const { drawn } = await mount({
				text: PATH,
				lines: 2,
				split: ratio(0.5),
				style: "font: 16px monospace; width: 120px",
			});
			const { before, after } = await cutOf(drawn);
			expect(after).toBe("");
			expect(PATH.startsWith(before)).toBe(true);
		});

		it("clamps the full text, which shows until measured", async () => {
			const { text } = await mount({
				text: TITLE,
				lines: 2,
				style: "font: 16px monospace; width: 100px",
			});
			const style = getComputedStyle(text);
			expect(style.webkitLineClamp).toBe("2");
			expect(style.overflow).toBe("hidden");
		});

		it("copies exactly the full text while truncated", async () => {
			const { text, drawn } = await mount({
				text: TITLE,
				lines: 2,
				style: "font: 16px monospace; width: 150px",
			});
			await cutOf(drawn);
			const selection = document.getSelection() as Selection;
			selection.selectAllChildren(text);
			expect(selection.toString()).toBe(TITLE);
			selection.removeAllRanges();
		});

		it("keeps the end on the left in right-to-left text", async () => {
			const { drawn } = await mount({
				text: "דוח רבעוני סופי של צוות הפלטפורמה גרסה 2.pdf",
				lines: 2,
				split: fileName(),
				style: "font: 16px sans-serif; width: 120px",
			});
			const { after, pieces } = await cutOf(drawn);
			expect(after).toBe(".pdf");
			const ellipsis = rect(pieces.ellipsis);
			const end = firstLine(pieces.after);
			expect(Math.abs(end.top - ellipsis.top)).toBeLessThan(1);
			expect(end.right).toBeLessThanOrEqual(ellipsis.left + 0.5);
		});

		it("keeps the end whole when it fits in the lines on its own", async () => {
			const { host, drawn } = await mount({
				text: SIDEBAR_PATH,
				lines: 2,
				split: tail("/"),
				style: "font: 16px sans-serif",
			});
			const widthOf = (value: string) => {
				const probe = document.createElement("span");
				probe.style.cssText = "position: absolute; white-space: pre";
				probe.textContent = value;
				host.append(probe);
				const width = rect(probe).width;
				probe.remove();
				return width;
			};
			// Too narrow for the ellipsis and the end on one line, and wide enough for them on two
			// lines, wherever the browser breaks them: some break after the slash.
			const narrowest = widthOf("+page.svelte");
			const widest = widthOf("…/+page.svelte");
			for (const share of [0.1, 0.5, 0.9]) {
				const width = narrowest + share * (widest - narrowest);
				host.style.width = `${width}px`;
				await vi.waitFor(() =>
					expect(drawn()?.after, `at ${width}px`).toBe("/+page.svelte"),
				);
			}
		});

		describe("at every width", () => {
			const cases = [
				["a title", TITLE, tail(10)],
				["a path", PATH, tail("/")],
				[
					"a URL",
					"https://example.com/very/long/path/to/some/resource?query=string&other=value",
					tail(12),
				],
				[
					"right-to-left text",
					"דוח רבעוני סופי של צוות הפלטפורמה גרסה 2.pdf",
					fileName(),
				],
				[
					"mixed Arabic and Latin text",
					"مستند التقرير الفصلي النهائي report final.docx",
					fileName(),
				],
				[
					"emoji, which a fallback font makes taller",
					"Team offsite 🎉 photos and notes 📸 from the mountains 🏔️, v12",
					tail(3),
				],
				["a head", PATH, head("/")],
			] as const;

			/** The longest of `candidates` that fits, scanning all of them. */
			const longest = (
				candidates: string[],
				fits: (candidate: string) => boolean,
			) =>
				candidates
					.filter(fits)
					.reduce(
						(best, candidate) =>
							candidate.length > best.length ? candidate : best,
						"",
					);
			const prefixes = (text: string) =>
				characterEnds(text)
					.slice(0, -1)
					.map((end) => text.slice(0, end).trimEnd());
			const suffixes = (text: string) =>
				[0, ...characterEnds(text).slice(0, -1)]
					.slice(1)
					.map((start) => text.slice(start).trimStart());

			for (const [name, text, split] of cases) {
				it(`finds the longest cut and keeps the ellipsis in place, with ${name}`, async () => {
					const parts = splitText(text, split);
					const glue = parts.head ? "head" : "end";
					let checked = 0;
					for (const lines of [2, 3]) {
						const { host, drawn, unmount } = await mount({
							text,
							split,
							lines,
							style: "font: 16px sans-serif",
						});
						const probe = host.querySelector(".probe") as HTMLElement;
						// The width of the text on one line, so that it needs more than the lines below.
						host.style.width = "max-content";
						host.style.whiteSpace = "pre";
						const full = rect(host).width;
						host.style.whiteSpace = "";
						for (let share = 0.2; share < 0.85; share += 0.05) {
							const width = (share * full) / lines;
							host.style.width = `${width}px`;
							const cut = await vi.waitFor(() => {
								const value = drawn();
								expect(value, `cut at ${width}px`).toBeDefined();
								expect(rect(probe).width).toBeCloseTo(width, 1);
								return value as NonNullable<typeof value>;
							});
							const { before, after, pieces, line } = cut;
							const context = `${lines} lines at ${width}px: "${before}…${after}"`;

							const fits = (value: CutText) => {
								fillProbe(probe, text, value, glue);
								const result = fitsWrapped(probe);
								probe.textContent = "";
								return result;
							};
							let best: string;
							let found: string;
							if (glue === "head" && before === parts.head) {
								best = longest(suffixes(parts.start), (suffix) =>
									fits({ before, after: suffix }),
								);
								found = after;
							} else if (glue === "end" && after === parts.end) {
								best = longest(prefixes(parts.start), (prefix) =>
									fits({ before: prefix, after }),
								);
								found = before;
							} else {
								continue;
							}
							expect(found, context).toBe(best);
							checked++;
							expect(lineTops(line).length, context).toBeLessThanOrEqual(lines);

							// The ellipsis shares its line with the end after it, or the head before it.
							const ellipsis = rect(pieces.ellipsis);
							// Unless not even the ellipsis and the first character of the end fit on one line.
							if (glue === "end" && after && fitsBeside(host, after, width)) {
								expect(
									Math.abs(firstLine(pieces.after).top - ellipsis.top),
									context,
								).toBeLessThan(1);
							}
							// Unless the head and the ellipsis don't fit on one line together.
							const headWidth = rect(pieces.before).width + ellipsis.width;
							if (glue === "head" && before && headWidth <= width) {
								expect(
									Math.abs(lastLine(pieces.before).top - ellipsis.top),
									context,
								).toBeLessThan(1);
							}
						}
						unmount();
					}
					expect(checked).toBeGreaterThan(5);
				});
			}
		});
	});
});
