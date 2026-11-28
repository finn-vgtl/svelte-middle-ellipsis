import { characterEnds, type SplitText } from "./split";

const ELLIPSIS = "…";

/** Truncated text, drawn as `before`, an ellipsis, then `after`. */
interface CutText {
	before: string;
	after: string;
}

/**
 * Finds the longest run of whole characters at the beginning of `text` for which `build` gives
 * text that fits, leaving out `text` itself. Longer runs only get wider, so this is a binary
 * search. Spaces before the ellipsis are dropped. Returns `undefined` when even no characters
 * don't fit.
 */
function longestFitting(
	text: string,
	build: (prefix: string) => CutText,
	fits: (cut: CutText) => boolean,
): CutText | undefined {
	let best = build("");
	if (!fits(best)) return undefined;

	const ends = characterEnds(text);
	let low = 0;
	let high = ends.length - 2;
	while (low <= high) {
		const middle = (low + high) >> 1;
		const candidate = build(text.slice(0, ends[middle]).trimEnd());
		if (fits(candidate)) {
			best = candidate;
			low = middle + 1;
		} else {
			high = middle - 1;
		}
	}
	return best;
}

/**
 * Cuts the parts of a text to fit in `available` pixels, or returns `undefined` when the whole
 * text fits. The start shrinks first, then the head, and the end is cut at its own end last. When
 * not even the ellipsis fits, it is drawn alone and clipped.
 *
 * `measure` gives the width of the text as drawn, so kerning, letters that change shape at the cut
 * and mixed directions count as they look. Without `cut`, it measures the whole text.
 */
function cutText(
	{ head, start, end }: SplitText,
	available: number,
	measure: (cut?: CutText) => number,
): CutText | undefined {
	if (measure() <= available + 0.01) return undefined;
	const fits = (cut: CutText) => measure(cut) <= available + 0.01;

	return (
		longestFitting(
			start,
			(prefix) => ({ before: head + prefix, after: end }),
			fits,
		) ??
		(head
			? longestFitting(head, (prefix) => ({ before: prefix, after: end }), fits)
			: undefined) ??
		longestFitting(end, (prefix) => ({ before: prefix, after: "" }), fits) ?? {
			before: "",
			after: "",
		}
	);
}

export type { CutText };
export { cutText, ELLIPSIS };
