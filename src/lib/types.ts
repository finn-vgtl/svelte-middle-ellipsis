import type { HTMLAttributes } from "svelte/elements";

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

export type { MiddleEllipsisProps };
