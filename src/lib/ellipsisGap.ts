import { characterEnds } from "./split";

/**
 * The empty space between the ellipsis and the far edge of a truncated `start` element.
 *
 * `text-overflow: ellipsis` draws the ellipsis right after the last character that still fits
 * together with it, and leaves the rest of the box empty, up to almost a character wide. This
 * repeats that rule: it finds the longest run of whole characters that fits beside an ellipsis as
 * wide as `ellipsis`, and returns the width left over.
 *
 * Returns `0` when the start isn't truncated or has no text.
 */
function ellipsisGap(start: HTMLElement, ellipsis: HTMLElement): number {
	const node = start.firstChild;
	if (!(node instanceof Text) || start.scrollWidth <= start.clientWidth) {
		return 0;
	}

	const available =
		start.getBoundingClientRect().width -
		ellipsis.getBoundingClientRect().width;
	if (available <= 0) return 0;

	const range = document.createRange();
	const widthUpTo = (offset: number) => {
		range.setStart(node, 0);
		range.setEnd(node, offset);
		return range.getBoundingClientRect().width;
	};

	// Text widths only grow with more characters, so the longest prefix that fits is a binary search.
	const ends = characterEnds(node.data);
	let low = 0;
	let high = ends.length - 1;
	let fitting = 0;
	while (low <= high) {
		const middle = (low + high) >> 1;
		const width = widthUpTo(ends[middle]);
		if (width <= available + 0.01) {
			fitting = width;
			low = middle + 1;
		} else {
			high = middle - 1;
		}
	}

	return Math.max(0, available - fitting);
}

export { ellipsisGap };
