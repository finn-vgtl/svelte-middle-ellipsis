import type { HTMLAttributes } from "svelte/elements";

/**
 * Where to split the text, as UTF-16 offsets into it, like the ones `indexOf` returns. An offset
 * inside a character, such as the middle of an emoji, moves to the beginning of that character.
 */
interface SplitIndices {
	/**
	 * Where the end begins. Everything from here on stays visible. A missing, negative or
	 * non-finite value falls back to `endChars`, so returning `text.lastIndexOf("/")` works for
	 * text without a `/`. Pass `text.length` for no end.
	 */
	end?: number;
	/**
	 * Where the head ends. With a head, the head stays and everything after it is cut at its
	 * beginning, until the ellipsis is in the middle of the text. From then on both sides shrink
	 * and the ellipsis stays in the middle. The end is not kept then. A missing or invalid value
	 * means no head.
	 */
	head?: number;
}

/** Decides where to split `text`. A number is the offset where the end begins. */
type SplitFunction = (text: string) => number | SplitIndices;

interface MiddleEllipsisProps
	extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
	/** The text to display. Rendered on a single line, with whitespace preserved. */
	text: string;
	/**
	 * How many characters stay visible at the end, such as a file extension and the last few
	 * characters of the name. Counted in user-perceived characters, so an emoji or a flag counts as
	 * one. `0` truncates at the end like plain `text-overflow: ellipsis`. Text that is no longer
	 * than this is truncated at the end too.
	 *
	 * @default 6
	 */
	endChars?: number;
	/**
	 * Decides which part stays visible at the end, and optionally at the beginning, from the
	 * text itself. Returns the offset where the end begins, or `{ head, end }`. Takes precedence
	 * over `endChars`, which still applies when the function returns no valid end. See the
	 * `afterLast` and `fileName` helpers.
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
}

export type { MiddleEllipsisProps, SplitFunction, SplitIndices };
