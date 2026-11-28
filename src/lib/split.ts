import type { SplitFunction, SplitIndices } from "./types";

interface SplitText {
	/** The part that always stays visible at the beginning. Empty when there is no head. */
	head: string;
	/** The part that shrinks first and gets the ellipsis. */
	start: string;
	/** The part that always stays visible. Empty when there is nothing to keep at the end. */
	end: string;
}

let segmenter: Intl.Segmenter | null | undefined;

/**
 * The user-perceived characters of `text`. Splits by grapheme cluster where `Intl.Segmenter` is
 * available, so flags, emoji ZWJ sequences and combining marks stay whole. Falls back to code
 * points, which still keeps surrogate pairs together.
 */
function graphemes(text: string): string[] {
	if (segmenter === undefined) {
		segmenter =
			typeof Intl !== "undefined" && "Segmenter" in Intl
				? new Intl.Segmenter(undefined, { granularity: "grapheme" })
				: null;
	}
	if (!segmenter) return Array.from(text);
	return Array.from(segmenter.segment(text), ({ segment }) => segment);
}

/** The UTF-16 offsets in `text` where a user-perceived character ends, in ascending order. */
function characterEnds(text: string): number[] {
	const ends: number[] = [];
	let offset = 0;
	for (const character of graphemes(text)) {
		offset += character.length;
		ends.push(offset);
	}
	return ends;
}

/** The offset of the character boundary at or before `index`, so no character is cut in half. */
function snapToCharacter(text: string, index: number): number {
	let boundary = 0;
	for (const end of characterEnds(text)) {
		if (end > index) break;
		boundary = end;
	}
	return boundary;
}

/** Whether `value` is a usable index: a finite number that isn't negative. */
function isIndex(value: number | undefined): value is number {
	return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** The offset where the last `count` characters of `text` begin, or `text.length` for none. */
function lastCharacters(text: string, count: number): number {
	const whole = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
	if (whole === 0) return text.length;
	const ends = characterEnds(text);
	if (ends.length <= whole) return 0;
	return ends[ends.length - 1 - whole];
}

/**
 * Splits `text` into a head and an end that stay visible and a start between them that may be
 * truncated.
 *
 * `split` returns UTF-16 offsets into `text`, as string methods like `lastIndexOf` do. An offset
 * inside a character moves to the beginning of that character. A missing, negative or non-finite
 * end falls back to the last `endChars` characters; a missing or invalid head means no head.
 *
 * When the head and the end leave nothing between them, all of the text goes into the start, so
 * text that is short enough still gets an ellipsis at the end instead of overflowing.
 */
function splitText(
	text: string,
	endChars: number,
	split?: SplitFunction,
): SplitText {
	const result = split?.(text);
	const indices: SplitIndices =
		typeof result === "number" ? { end: result } : (result ?? {});

	const head = isIndex(indices.head)
		? snapToCharacter(text, Math.min(Math.floor(indices.head), text.length))
		: 0;
	let end = isIndex(indices.end)
		? snapToCharacter(text, Math.min(Math.floor(indices.end), text.length))
		: lastCharacters(text, endChars);
	if (end < head) end = head;

	if (end === head) return { head: "", start: text, end: "" };
	return {
		head: text.slice(0, head),
		start: text.slice(head, end),
		end: text.slice(end),
	};
}

interface SplitOptions {
	/** Characters before the delimiter or extension that stay visible too. @default 0 */
	before?: number;
	/**
	 * Characters at the beginning that stay visible while the ellipsis is left of the middle. With a
	 * head, the end isn't kept, so the delimiter or extension and `before` have no effect.
	 * @default 0
	 */
	head?: number;
}

/** Moves `index` back by `count` characters, never before `floor`. */
function backBy(text: string, index: number, count: number, floor: number) {
	const whole = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
	const ends = [0, ...characterEnds(text)].filter((end) => end <= index);
	const moved = ends[Math.max(0, ends.length - 1 - whole)];
	return Math.max(floor, moved);
}

/** The offset after the first `count` characters of `text`. */
function firstCharacters(text: string, count: number | undefined): number {
	const whole =
		count !== undefined && Number.isFinite(count)
			? Math.max(0, Math.floor(count))
			: 0;
	if (whole === 0) return 0;
	const ends = characterEnds(text);
	return ends[Math.min(whole, ends.length) - 1] ?? 0;
}

/**
 * Keeps everything from the last `delimiter` on visible, the delimiter included, such as the file
 * name of a path with `afterLast("/")`. When the text has no delimiter, `endChars` applies.
 *
 * ```svelte
 * <MiddleEllipsis text={path} split={afterLast("/")} />
 * ```
 */
function afterLast(
	delimiter: string,
	{ before = 0, head }: SplitOptions = {},
): SplitFunction {
	return (text) => {
		const headEnd = firstCharacters(text, head);
		const index = delimiter === "" ? -1 : text.lastIndexOf(delimiter);
		if (index < headEnd) return { head: headEnd };
		return { head: headEnd, end: backBy(text, index, before, headEnd) };
	};
}

/**
 * Keeps the file extension visible, such as `.pdf`, and `before` characters of the name before
 * it. Works on bare file names and on paths with `/` or `\` separators. A name that starts with a
 * dot, like `.bashrc`, has no extension; without an extension, `endChars` applies.
 *
 * ```svelte
 * <MiddleEllipsis text="quarterly-report-v2.pdf" split={fileName({ before: 2 })} />
 * ```
 */
function fileName({ before = 0, head }: SplitOptions = {}): SplitFunction {
	return (text) => {
		const headEnd = firstCharacters(text, head);
		const nameStart =
			Math.max(text.lastIndexOf("/"), text.lastIndexOf("\\")) + 1;
		const dot = text.lastIndexOf(".");
		if (dot <= nameStart || dot < headEnd) return { head: headEnd };
		return {
			head: headEnd,
			end: backBy(text, dot, before, Math.max(headEnd, nameStart)),
		};
	};
}

export type { SplitOptions, SplitText };
export { afterLast, characterEnds, fileName, splitText };
