import { characterEnds, type SplitText } from "./split";

const ELLIPSIS = "…";

/** Truncated text, drawn as `before`, an ellipsis, then `after`. */
interface CutText {
	before: string;
	after: string;
}

/**
 * Finds the most whole characters at the beginning of `text` that `fits` accepts, with spaces
 * before the ellipsis dropped. Longer runs only get wider, so this is a binary search. All of
 * `text` is a candidate only with `whole`. Returns `undefined` when not even no characters fit.
 */
function longestPrefix(
	text: string,
	fits: (prefix: string) => boolean,
	whole = false,
): string | undefined {
	if (!fits("")) return undefined;
	const ends = characterEnds(text);
	let best = "";
	let low = 0;
	let high = ends.length - (whole ? 1 : 2);
	while (low <= high) {
		const middle = (low + high) >> 1;
		const candidate = text.slice(0, ends[middle]).trimEnd();
		if (fits(candidate)) {
			best = candidate;
			low = middle + 1;
		} else {
			high = middle - 1;
		}
	}
	return best;
}

/** Like `longestPrefix`, for the end of `text`, with spaces after the ellipsis dropped. */
function longestSuffix(
	text: string,
	fits: (suffix: string) => boolean,
	whole = false,
): string | undefined {
	if (!fits("")) return undefined;
	// Where each character begins, from the second on, and the first too with `whole`.
	const starts = [0, ...characterEnds(text).slice(0, -1)].slice(whole ? 0 : 1);
	let best = "";
	let low = 0;
	let high = starts.length - 1;
	while (low <= high) {
		const middle = (low + high) >> 1;
		const candidate = text.slice(starts[middle]).trimStart();
		if (fits(candidate)) {
			best = candidate;
			high = middle - 1;
		} else {
			low = middle + 1;
		}
	}
	return best;
}

/**
 * Cuts a text to fit in `available` pixels, or returns `undefined` when all of it fits. When not
 * even the ellipsis fits, it is drawn alone and clipped.
 *
 * Without a ratio, the start is cut at its end, so the ellipsis sits right before the end. Once the
 * start is gone, the end is cut at its beginning, so the ellipsis stays where it was.
 *
 * With a head, the head stays whole and everything after it is cut at its beginning, so the
 * ellipsis sits right after the head. Once the ellipsis reaches `ratio` of the width, both sides
 * shrink and it stays there; with a ratio of `1`, that means the head is cut at its end once
 * nothing follows it. Without a head, the ellipsis is at the ratio at every width.
 *
 * `measure` gives the width of the text as drawn, so kerning, letters that change shape at the cut
 * and mixed directions count as they look. Without `cut`, it measures the whole text.
 */
function cutText(
	{ head, start, end, ratio }: SplitText,
	available: number,
	measure: (cut?: CutText) => number,
): CutText | undefined {
	if (measure() <= available + 0.01) return undefined;
	const fits = (cut: CutText) => measure(cut) <= available + 0.01;
	const nothing = { before: "", after: "" };

	if (ratio === undefined) {
		const before = longestPrefix(start, (prefix) =>
			fits({ before: prefix, after: end }),
		);
		if (before !== undefined) return { before, after: end };
		// The ellipsis stays in front of the end, which loses its beginning instead.
		const after = longestSuffix(end, (suffix) =>
			fits({ before: "", after: suffix }),
		);
		return after === undefined ? nothing : { before: "", after };
	}

	const ellipsis = measure(nothing);
	if (ellipsis > available + 0.01) return nothing;
	// The parts are drawn isolated from each other, so their widths add up.
	const widthOf = (cut: CutText) => measure(cut) - ellipsis;
	const space = available - ellipsis;
	const leading = ratio * space;

	// Until the ellipsis reaches the ratio, only what follows the head is cut.
	if (head && widthOf({ before: head, after: "" }) <= leading + 0.01) {
		const after = longestSuffix(start, (suffix) =>
			fits({ before: head, after: suffix }),
		);
		if (after !== undefined) return { before: head, after };
	}

	// From then on, the side after the ellipsis keeps up to its share of the space, and the side
	// before it gets the rest, so the ellipsis stays at the ratio to within a character.
	const after =
		longestSuffix(
			start,
			(suffix) =>
				widthOf({ before: "", after: suffix }) <= space - leading + 0.01,
			true,
		) ?? "";
	// Without a head, both sides come from the same text, so the side before stops where the
	// side after begins.
	const source = head || start.slice(0, start.length - after.length);
	const before =
		longestPrefix(source, (prefix) => fits({ before: prefix, after }), true) ??
		"";
	return { before, after };
}

export type { CutText };
export { cutText, ELLIPSIS };
