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
 * Cuts a text so that `fits` accepts it, or returns `undefined` when all of it fits. Without
 * `cut`, `fits` checks the whole text. Needs no widths, so it works for any layout, such as text
 * wrapped over several lines, as long as a text that fits still fits with a character less. Has no
 * ratio: with a head, the ellipsis follows the head, and without one, it precedes the end.
 *
 * Without a head, the start is cut at its end, so the ellipsis sits right before the end. Once the
 * start is gone, the end is cut at its beginning, so the ellipsis stays where it was. When not even
 * the ellipsis fits, it is drawn alone and clipped.
 *
 * With a head, everything after the head is cut at its beginning, so the ellipsis sits right after
 * the head. Once nothing follows it, the head is cut at its end.
 */
function cutToFit(
	{ head, start, end }: Pick<SplitText, "head" | "start" | "end">,
	fits: (cut?: CutText) => boolean,
): CutText | undefined {
	if (fits()) return undefined;

	if (head) {
		if (fits({ before: head, after: "" })) {
			const after =
				longestSuffix(start, (suffix) =>
					fits({ before: head, after: suffix }),
				) ?? "";
			return { before: head, after };
		}
		const before =
			longestPrefix(
				head,
				(prefix) => fits({ before: prefix, after: "" }),
				true,
			) ?? "";
		return { before, after: "" };
	}

	const before = longestPrefix(start, (prefix) =>
		fits({ before: prefix, after: end }),
	);
	if (before !== undefined) return { before, after: end };
	// The ellipsis stays in front of the end, which loses its beginning instead.
	const after = longestSuffix(end, (suffix) =>
		fits({ before: "", after: suffix }),
	);
	return { before: "", after: after ?? "" };
}

/**
 * Cuts a text to fit in `available` pixels, or returns `undefined` when all of it fits. When not
 * even the ellipsis fits, it is drawn alone and clipped.
 *
 * Without a ratio, the text is cut as `cutToFit` does.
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
	const fits = (cut?: CutText) => measure(cut) <= available + 0.01;
	if (ratio === undefined) return cutToFit({ head: "", start, end }, fits);
	if (fits()) return undefined;
	const nothing = { before: "", after: "" };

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

	// From then on, each side keeps what fits in its own share of the space, so the ellipsis stays
	// at the ratio to within a character. Neither side takes what the other leaves over: that would
	// tie them together, and a character more on one side would cost the other one, so the text
	// would shift back and forth as the space widens. Each side only grows instead, for up to a
	// character of space left over on each.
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
		longestPrefix(
			source,
			(prefix) =>
				widthOf({ before: prefix, after: "" }) <= leading + 0.01 &&
				fits({ before: prefix, after }),
			true,
		) ?? "";
	return { before, after };
}

export type { CutText };
export { cutText, cutToFit, ELLIPSIS };
