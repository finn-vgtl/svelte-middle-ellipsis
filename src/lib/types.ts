import type { HTMLAttributes } from "svelte/elements";

/**
 * Where to split the text, as UTF-16 offsets into it, like the ones `indexOf` returns. An offset
 * inside a character, such as the middle of an emoji, moves to the beginning of that character.
 */
interface SplitIndices {
	/**
	 * Where the end begins. Everything from here on stays visible, with the ellipsis right before
	 * it. A missing, negative or non-finite value means no end, so the text is truncated at its end.
	 * Not kept with a head or a ratio.
	 */
	end?: number;
	/**
	 * Where the head ends. The head stays and everything after it is cut at its beginning. Once
	 * nothing else is left, the head is cut at its end. With a `ratio`, the ellipsis settles there
	 * instead, and both sides shrink. A missing, invalid or zero value means no head.
	 */
	head?: number;
	/**
	 * Where the ellipsis settles, as a fraction of the width from the start of the text, from `0`
	 * to `1`. With a head, once the head takes up that much; without one, at every width. Defaults
	 * to `1` with a head, so the head is kept as long as it fits. A non-finite value is ignored.
	 */
	ratio?: number;
}

/** Decides where to split `text`. A number is the offset where the end begins. */
type SplitFunction = (text: string) => number | SplitIndices;

interface MiddleEllipsisProps
	extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
	/**
	 * The text to display, with whitespace preserved. Rendered on a single line, or wrapped over up
	 * to `lines` lines.
	 */
	text: string;
	/**
	 * Decides what stays visible, from the text itself: the end, a head at the beginning, or where
	 * the ellipsis settles. Use the `head`, `tail`, `ratio` and `fileName` helpers, or a function
	 * that returns the offset where the end begins, or `{ head, end, ratio }`.
	 *
	 * @default tail(6)
	 */
	split?: SplitFunction;
	/**
	 * Shows the full text in the browser's native tooltip while the text is truncated. A `title`
	 * attribute you pass takes precedence and is shown at all times.
	 *
	 * @default true
	 */
	showTitle?: boolean;
	/**
	 * Whether the text is currently truncated. Read it with `bind:truncated`, for example to show
	 * a custom tooltip. Updates when the text, the available width or the fonts change. Always
	 * `false` during server-side rendering.
	 *
	 * @default false
	 */
	truncated?: boolean;
	/**
	 * How many lines the text may wrap over before it is cut in the middle. The ellipsis goes on
	 * the last line, right before the end, or right after the head with a `head` split. With more
	 * than one line, the component is block-level and takes its width from its container, the text
	 * wraps at spaces, and anywhere else a line has no room, and a `ratio` is ignored. A value
	 * that isn't a whole number of at least `1` is rounded down, or counts as `1`.
	 *
	 * @default 1
	 */
	lines?: number;
}

export type { MiddleEllipsisProps, SplitFunction, SplitIndices };
