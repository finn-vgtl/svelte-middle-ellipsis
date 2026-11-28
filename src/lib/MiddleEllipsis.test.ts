import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import MiddleEllipsis from "./MiddleEllipsis.svelte";
import { head, ratio, tail } from "./split";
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
				[mixed, afterSlash],
				["مستند-التقرير-الفصلي-النهائي.docx", undefined],
			] as const) {
				const { host, slot, drawn, unmount } = await mount({
					text,
					split,
					style: "font: 17.6px sans-serif",
				});
				const full = rect(host).width;
				// One more character adds at most about the widest one, in whatever font is installed.
				// Letters that join can change shape, so a pixel more.
				const widest = Math.max(
					...[...new Set(text)].map((character) => {
						const probe = document.createElement("span");
						probe.textContent = character;
						host.append(probe);
						const width = rect(probe).width;
						probe.remove();
						return width;
					}),
				);
				for (let width = 20; width < full - 1; width += 3.3) {
					host.style.maxWidth = `${width}px`;
					await vi.waitFor(() => {
						const cut = drawn();
						expect(cut).toBeDefined();
						const { before, after, line } = cut as NonNullable<typeof cut>;
						const context = `${text} at ${width.toFixed(1)}px: "${before}…${after}"`;
						expect(rect(line).width, context).toBeLessThanOrEqual(
							rect(slot).width + 0.01,
						);
						// Never more than a character short.
						expect(rect(slot).width - rect(line).width, context).toBeLessThan(
							widest + 1,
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

		it("cuts the end at its beginning once nothing else is left", async () => {
			const { host, drawn, character } = await mount({ text: TEXT });
			// The ellipsis and three characters.
			host.style.maxWidth = `${4.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "", after: "pdf" }),
			);
		});

		it("keeps the ellipsis in front of the end as it narrows", async () => {
			const { host, drawn, character } = await mount({
				text: PATH,
				split: (text) => text.lastIndexOf("/"),
			});
			const width = character();
			for (let characters = 30; characters >= 2; characters--) {
				host.style.maxWidth = `${(characters + 0.5) * width}px`;
				await vi.waitFor(() => {
					const cut = drawn();
					expect(cut).toBeDefined();
					const { before, after } = cut as NonNullable<typeof cut>;
					// Never after the end: whatever is left of the end follows the ellipsis.
					expect(after.length).toBeGreaterThan(0);
					expect("/+page.svelte".endsWith(after)).toBe(true);
					expect(PATH.startsWith(before)).toBe(true);
				});
			}
		});

		it("shows the ellipsis alone when nothing else fits", async () => {
			const { host, drawn, character } = await mount({ text: TEXT });
			host.style.maxWidth = `${1.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "", after: "" }),
			);
		});

		it("truncates at the end when there is nothing to keep", async () => {
			const { host, drawn } = await mount({ text: TEXT, split: tail(0) });
			host.style.maxWidth = "100px";
			const { before, after } = await cutOf(drawn);
			expect(after).toBe("");
			expect(TEXT.startsWith(before)).toBe(true);
		});

		it("keeps spaces, except before the ellipsis", async () => {
			const text = "one  two  three  four.pdf";
			const { host, drawn, character } = await mount({ text, split: tail(4) });
			// "one  two  " and the ellipsis and ".pdf" would fit; the spaces before the ellipsis go.
			host.style.maxWidth = `${15.5 * character()}px`;
			await vi.waitFor(() => expect(drawn()?.before).toBe("one  two"));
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

	describe("head", () => {
		it("cuts everything after the head first, then the head at its end", async () => {
			const { host, drawn, character } = await mount({
				text: PATH,
				split: head("/"),
			});
			const ellipsis = document.createElement("span");
			ellipsis.textContent = "…";
			host.append(ellipsis);
			const ellipsisWidth = rect(ellipsis).width;
			ellipsis.remove();
			// The head is far wider than half, and still nothing of it is cut.
			host.style.maxWidth = `${ellipsisWidth + 6.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "src/", after: "te" }),
			);
			host.style.maxWidth = `${ellipsisWidth + 4.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "src/", after: "" }),
			);
			host.style.maxWidth = `${ellipsisWidth + 2.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "sr", after: "" }),
			);
		});

		it("keeps the whole head at every width it fits", async () => {
			const { host, drawn, unmount } = await mount({
				text: PATH,
				split: head("/"),
				style: "font: 17.6px sans-serif",
			});
			const full = rect(host).width;
			for (let width = 10; width < full - 1; width += 2.3) {
				host.style.maxWidth = `${width}px`;
				await vi.waitFor(() => {
					const cut = drawn();
					expect(cut).toBeDefined();
					const { before, after } = cut as NonNullable<typeof cut>;
					const context = `at ${width.toFixed(1)}px: "${before}…${after}"`;
					// Either the whole head and what fits of the rest, or part of the head alone.
					if (before === "src/")
						expect(PATH.endsWith(after), context).toBe(true);
					else {
						expect(after, context).toBe("");
						expect("src/".startsWith(before), context).toBe(true);
					}
				});
			}
			unmount();
		});
	});

	describe("head at a ratio of 0.5", () => {
		const split = () => ({ head: 9, end: TEXT.length - 6, ratio: 0.5 });

		it("keeps the head and cuts what follows it at its beginning", async () => {
			const { host, drawn, character } = await mount({ text: TEXT, split });
			// The head, the ellipsis and the last ten characters.
			host.style.maxWidth = `${20.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({
					before: "quarterly",
					after: "version-2.pdf".slice(-10),
				}),
			);
		});

		it("keeps the ellipsis in the middle once it gets there, cutting into the end", async () => {
			const { host, drawn, character } = await mount({ text: TEXT, split });
			// Half of the space beside the ellipsis holds five characters, the other half six. The
			// head is wider than half, so both sides shrink, and the end the split set is cut too.
			host.style.maxWidth = `${12.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "quarte", after: "2.pdf" }),
			);
		});

		it("keeps the whole head once centred when it fits", async () => {
			const { host, drawn, character } = await mount({
				text: PATH,
				split: () => ({ head: 4, ratio: 0.5 }),
			});
			const ellipsis = document.createElement("span");
			ellipsis.textContent = "…";
			host.append(ellipsis);
			const ellipsisWidth = rect(ellipsis).width;
			ellipsis.remove();
			// Half of the space beside the ellipsis holds three characters, and the rest the head.
			host.style.maxWidth = `${ellipsisWidth + 7.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "src/", after: "lte" }),
			);
		});

		it("stays balanced at every width once centred", async () => {
			const { host, drawn, unmount } = await mount({
				text: PATH,
				split: () => ({ head: 4, ratio: 0.5 }),
				style: "font: 17.6px sans-serif",
			});
			const full = rect(host).width;
			let centred = 0;
			for (let width = 30; width < full - 1; width += 2.3) {
				host.style.maxWidth = `${width}px`;
				await vi.waitFor(() => {
					const cut = drawn();
					expect(cut).toBeDefined();
					const { before, pieces } = cut as NonNullable<typeof cut>;
					if (before === "src/") {
						// Before the middle: everything after the head is wider than the head.
						expect(rect(pieces.after).width).toBeGreaterThanOrEqual(
							rect(pieces.before).width - 0.5,
						);
					} else {
						centred++;
						const difference =
							rect(pieces.before).width - rect(pieces.after).width;
						// Within a character either way.
						expect(Math.abs(difference)).toBeLessThan(17.6);
					}
				});
			}
			expect(centred).toBeGreaterThan(0);
			unmount();
		});
	});

	describe("ratio", () => {
		it("keeps the ellipsis at the ratio at every width", async () => {
			const { host, drawn, unmount } = await mount({
				text: PATH,
				split: ratio(1 / 3),
				style: "font: 17.6px sans-serif",
			});
			const full = rect(host).width;
			for (let width = 30; width < full - 1; width += 2.3) {
				host.style.maxWidth = `${width}px`;
				await vi.waitFor(() => {
					const cut = drawn();
					expect(cut).toBeDefined();
					const { before, after, pieces } = cut as NonNullable<typeof cut>;
					const context = `at ${width.toFixed(1)}px: "${before}…${after}"`;
					expect(PATH.startsWith(before), context).toBe(true);
					expect(PATH.endsWith(after), context).toBe(true);
					expect(before.length + after.length, context).toBeLessThan(
						PATH.length,
					);
					const sides = rect(pieces.before).width + rect(pieces.after).width;
					// Within a character either way.
					expect(
						Math.abs(rect(pieces.before).width - sides / 3),
						context,
					).toBeLessThan(17.6);
				});
			}
			unmount();
		});

		it("truncates at the end with a ratio of 1 and at the beginning with 0", async () => {
			const { host, drawn, unmount } = await mount({
				text: TEXT,
				split: ratio(1),
			});
			host.style.maxWidth = "100px";
			const cut = await cutOf(drawn);
			expect(cut.after).toBe("");
			expect(TEXT.startsWith(cut.before)).toBe(true);
			unmount();

			const second = await mount({ text: TEXT, split: ratio(0) });
			second.host.style.maxWidth = "100px";
			const other = await cutOf(second.drawn);
			expect(other.before).toBe("");
			expect(TEXT.endsWith(other.after)).toBe(true);
		});

		it("lets a head settle at the ratio", async () => {
			const { host, drawn, character } = await mount({
				text: PATH,
				split: head("/", { ratio: 0.25 }),
			});
			const ellipsis = document.createElement("span");
			ellipsis.textContent = "…";
			host.append(ellipsis);
			const ellipsisWidth = rect(ellipsis).width;
			ellipsis.remove();
			// "src/" is a quarter of 16 characters, so it stays whole beside twelve.
			host.style.maxWidth = `${ellipsisWidth + 16.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({
					before: "src/",
					after: PATH.slice(-12),
				}),
			);
			// A quarter of 12.5 characters is less than the head, so it is cut too: the side after
			// keeps nine characters, and the side before the remaining three.
			host.style.maxWidth = `${ellipsisWidth + 12.5 * character()}px`;
			await vi.waitFor(() =>
				expect(drawn()).toMatchObject({ before: "src", after: PATH.slice(-9) }),
			);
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
});
