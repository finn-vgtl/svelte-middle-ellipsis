import { type CutText, ELLIPSIS } from "./cutText";

/**
 * What the ellipsis sticks to when the text wraps: the end after it, the head before it, or nothing
 * on a single line. A word joiner keeps the ellipsis on that side's line, and a `<wbr>` on its
 * other side lets the text break there instead. Without both, the last word before the ellipsis
 * and the end wrap as one block, so one more character can push the block to the next line while a
 * few more let it fit again, and the search for the longest cut that fits misses it.
 */
type Glue = "none" | "end" | "head";

const WORD_JOINER = "⁠";

/** The ellipsis as drawn, with the word joiner on the side it sticks to. */
function ellipsisText(glue: Glue): string {
	if (glue === "end") return ELLIPSIS + WORD_JOINER;
	if (glue === "head") return WORD_JOINER + ELLIPSIS;
	return ELLIPSIS;
}

/**
 * Fills the probe like the drawn text: each part isolated, so text in another direction keeps to
 * its side of the ellipsis, and the ellipsis glued as `glue` says. Without `cut`, the whole text.
 */
function fillProbe(
	probe: HTMLElement,
	whole: string,
	cut: CutText | undefined,
	glue: Glue,
) {
	if (!cut) {
		probe.textContent = whole;
		return;
	}
	const isolate = (content: string) => {
		const element = document.createElement("bdi");
		element.textContent = content;
		return element;
	};
	const ellipsis = document.createElement("span");
	ellipsis.textContent = ellipsisText(glue);
	const pieces: Node[] = [isolate(cut.before), ellipsis, isolate(cut.after)];
	if (glue === "end") pieces.splice(1, 0, document.createElement("wbr"));
	if (glue === "head") pieces.splice(2, 0, document.createElement("wbr"));
	probe.replaceChildren(...pieces);
}

/**
 * Whether the text in a probe that wraps it and clamps it to its line count fits: no line is
 * hidden by the clamp and nothing sticks out at the side. Counting the lines through the clamp
 * holds up where a fallback font, such as for emoji, makes some lines taller than others.
 */
function fitsWrapped(probe: HTMLElement): boolean {
	// Both are whole pixels. A hidden line adds a whole line's height, so a pixel is to spare.
	return (
		probe.scrollHeight <= probe.clientHeight + 1 &&
		probe.scrollWidth <= probe.clientWidth + 1
	);
}

export type { Glue };
export { ellipsisText, fillProbe, fitsWrapped };
