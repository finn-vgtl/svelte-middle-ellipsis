import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import MiddleEllipsis from "./MiddleEllipsis.svelte";
import type { MiddleEllipsisProps } from "./types";

const TEXT = "quarterly-report-final-version-2.pdf";

const mount = async (props: MiddleEllipsisProps) => {
	const screen = await render(MiddleEllipsis, {
		props: { style: "font: 16px monospace", ...props },
	});
	const host = screen.container.firstElementChild as HTMLElement;
	const part = (name: "text" | "head" | "start" | "end") =>
		host.querySelector(`.${name}`) as HTMLElement | null;
	return { ...screen, host, part };
};

const rect = (element: Element) => element.getBoundingClientRect();

/**
 * Narrows the host so the start holds the ellipsis, six whole characters and about half of the
 * next, and returns the width that `text-overflow` leaves empty after the ellipsis. Measured, not
 * hardcoded, since the monospace font and its character width differ between systems. WebKit
 * rounds glyph advances, so results are only compared to half a pixel.
 */
const narrowToHalfACharacter = async (
	host: HTMLElement,
	start: HTMLElement,
	end: HTMLElement,
) => {
	// Monospace makes every character, the ellipsis included, the same width.
	const character = rect(end).width / 6;
	host.style.maxWidth = `${rect(end).width + 7.5 * character}px`;
	await vi.waitFor(() => expect(host.title).toBe(TEXT));

	const available = rect(start).width - character;
	return available - Math.floor(available / character + 1e-6) * character;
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
		it("doesn't truncate text that fits", async () => {
			const { host, part } = await mount({ text: TEXT });
			const start = part("start") as HTMLElement;
			expect(start.scrollWidth).toBeLessThanOrEqual(start.clientWidth);
			expect(host.hasAttribute("title")).toBe(false);
		});

		it("shrinks the start and keeps the end whole when space runs out", async () => {
			const { host, part } = await mount({
				text: TEXT,
				style: "font: 16px monospace; max-width: 150px",
			});
			const start = part("start") as HTMLElement;
			const end = part("end") as HTMLElement;

			expect(rect(host).width).toBeCloseTo(150, 0);
			expect(start.scrollWidth).toBeGreaterThan(start.clientWidth);
			expect(end.scrollWidth).toBeLessThanOrEqual(end.clientWidth);
			expect(end.textContent).toBe("-2.pdf");
			// The end never shrinks below its text and stays inside the host.
			expect(rect(end).right).toBeLessThanOrEqual(rect(host).right + 0.5);
		});

		it("moves the end up to the ellipsis", async () => {
			const { host, part } = await mount({ text: TEXT });
			const start = part("start") as HTMLElement;
			const end = part("end") as HTMLElement;
			const gap = await narrowToHalfACharacter(host, start, end);

			await vi.waitFor(() =>
				expect(rect(end).left).toBeCloseTo(rect(start).right - gap, 0),
			);
		});

		it("moves the end the other way in right-to-left text", async () => {
			const { part } = await mount({
				text: "דוח-רבעוני-סופי-גרסה-2.pdf",
				style: "font: 16px sans-serif; max-width: 101px",
			});
			const end = part("end") as HTMLElement;
			await vi.waitFor(() => {
				const shift = Number.parseFloat(end.style.translate);
				// Right, by less than one character.
				expect(shift).toBeGreaterThan(0);
				expect(shift).toBeLessThan(16);
			});
		});

		it("doesn't move the end in scripts whose letters join", async () => {
			const { host, part } = await mount({
				text: "مستند-التقرير-الفصلي-النهائي.docx",
				style: "font: 16px sans-serif; max-width: 101px",
			});
			await vi.waitFor(() => expect(host.hasAttribute("title")).toBe(true));
			expect((part("end") as HTMLElement).style.translate).toBe("");
		});

		it("doesn't move the end when nothing is truncated", async () => {
			const { part } = await mount({ text: TEXT });
			expect((part("end") as HTMLElement).style.translate).toBe("");
		});

		it("never makes the end wider than the available space", async () => {
			const { host, part } = await mount({
				text: TEXT,
				endChars: 30,
				style: "font: 16px monospace; max-width: 80px",
			});
			const end = part("end") as HTMLElement;
			expect(rect(end).right).toBeLessThanOrEqual(rect(host).right + 0.5);
			expect(rect(part("start") as HTMLElement).width).toBe(0);
		});

		it("truncates at the end when there is nothing to keep", async () => {
			const { part } = await mount({
				text: TEXT,
				endChars: 0,
				style: "font: 16px monospace; max-width: 100px",
			});
			expect(part("end")).toBeNull();
			const start = part("start") as HTMLElement;
			expect(start.scrollWidth).toBeGreaterThan(start.clientWidth);
		});

		it("preserves spaces at the split", async () => {
			const { part } = await mount({ text: "two words", endChars: 5 });
			const start = part("start") as HTMLElement;
			expect(start.textContent).toBe("two ");
			expect(start.scrollWidth).toBeGreaterThan(0);
			const space = document.createElement("span");
			space.style.cssText = "font: 16px monospace; white-space: pre";
			space.textContent = "two ";
			document.body.append(space);
			expect(rect(start).width).toBeCloseTo(rect(space).width, 1);
			space.remove();
		});
	});

	describe("head", () => {
		const split = () => ({ head: 9, end: TEXT.length - 6 });

		it("keeps the head whole while the start shrinks", async () => {
			const { part } = await mount({
				text: TEXT,
				split,
				style: "font: 16px monospace; max-width: 200px",
			});
			const head = part("head") as HTMLElement;
			const start = part("start") as HTMLElement;
			expect(head.textContent).toBe("quarterly");
			expect(head.scrollWidth).toBeLessThanOrEqual(head.clientWidth);
			expect(start.scrollWidth).toBeGreaterThan(start.clientWidth);
			expect(part("end")?.textContent).toBe("-2.pdf");
		});

		it("truncates the head once the start is gone, before the end", async () => {
			const { host, part } = await mount({
				text: TEXT,
				split,
				style: "font: 16px monospace; max-width: 100px",
			});
			const head = part("head") as HTMLElement;
			const end = part("end") as HTMLElement;
			expect(rect(part("start") as HTMLElement).width).toBe(0);
			expect(head.scrollWidth).toBeGreaterThan(head.clientWidth);
			expect(end.scrollWidth).toBeLessThanOrEqual(end.clientWidth);
			expect(rect(end).right).toBeLessThanOrEqual(rect(host).right + 0.5);
			await vi.waitFor(() => expect(host.title).toBe(TEXT));
		});

		it("moves the end up to the head's ellipsis", async () => {
			const { host, part } = await mount({ text: TEXT, split });
			const head = part("head") as HTMLElement;
			const end = part("end") as HTMLElement;
			const character = rect(end).width / 6;
			// The ellipsis, three whole characters and half of the next.
			host.style.maxWidth = `${rect(end).width + 4.5 * character}px`;

			await vi.waitFor(() =>
				expect(rect(end).left).toBeCloseTo(rect(head).right - character / 2, 0),
			);
		});

		it("hides the head from screen readers", async () => {
			const { part } = await mount({ text: TEXT, split });
			expect(part("head")?.getAttribute("aria-hidden")).toBe("true");
		});

		it("is left out without a head", async () => {
			const { part } = await mount({ text: TEXT });
			expect(part("head")).toBeNull();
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
			const { host, rerender } = await mount({
				text: "short.txt",
				style: "font: 16px monospace; max-width: 150px",
			});
			expect(host.hasAttribute("title")).toBe(false);
			await rerender({ text: TEXT });
			await vi.waitFor(() => expect(host.title).toBe(TEXT));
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
		it("exposes the full text once and hides the visible parts", async () => {
			const { host, part } = await mount({ text: TEXT });
			expect(host.hasAttribute("aria-label")).toBe(false);
			expect(part("text")?.textContent).toBe(TEXT);
			expect(part("text")?.hasAttribute("aria-hidden")).toBe(false);
			expect(part("start")?.getAttribute("aria-hidden")).toBe("true");
			expect(part("end")?.getAttribute("aria-hidden")).toBe("true");
		});

		it("leaves the hidden copy out of selections", async () => {
			const { part } = await mount({ text: TEXT });
			expect(getComputedStyle(part("text") as HTMLElement).userSelect).toBe(
				"none",
			);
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
