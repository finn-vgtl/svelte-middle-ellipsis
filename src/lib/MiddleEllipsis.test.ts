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
	const part = (name: "text" | "start" | "end") =>
		host.querySelector(`:scope > .${name}`) as HTMLElement | null;
	return { ...screen, host, part };
};

const rect = (element: Element) => element.getBoundingClientRect();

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
			// Monospace makes every character, the ellipsis included, the same width.
			const { part } = await mount({
				text: TEXT,
				style: "font: 16px monospace; max-width: 155px",
			});
			const start = part("start") as HTMLElement;
			const end = part("end") as HTMLElement;
			const character = rect(end).width / 6;

			const available = rect(start).width - character;
			const gap = available - Math.floor(available / character) * character;
			expect(gap).toBeGreaterThan(1);
			await vi.waitFor(() =>
				expect(rect(end).left).toBeCloseTo(rect(start).right - gap, 1),
			);
		});

		it("moves the end the other way in right-to-left text", async () => {
			const { part } = await mount({
				text: TEXT,
				dir: "rtl",
				style: "font: 16px monospace; max-width: 155px",
			});
			const end = part("end") as HTMLElement;
			await vi.waitFor(() =>
				expect(Number.parseFloat(end.style.translate)).toBeGreaterThan(1),
			);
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

	describe("truncated", () => {
		it("updates when the available width changes", async () => {
			const { host } = await mount({ text: TEXT });
			expect(host.hasAttribute("title")).toBe(false);

			host.style.maxWidth = "120px";
			await vi.waitFor(() => expect(host.title).toBe(TEXT));

			host.style.maxWidth = "";
			await vi.waitFor(() => expect(host.hasAttribute("title")).toBe(false));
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
