import type { SplitFunction, SplitIndices } from "./types";

interface SplitText {
	/** The part that always stays visible at the beginning. Empty when there is no head. */
	head: string;
	/** The part that shrinks first and gets the ellipsis. */
	start: string;
	/** The part that always stays visible. Empty when there is nothing to keep at the end. */
	end: string;
	/**
	 * Where the ellipsis settles, as a fraction of the width from the start of the text. Set with a
	 * head or a ratio, which keep no end; `undefined` keeps the end instead.
	 */
	ratio?: number;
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

/** `value` as a whole number of characters: rounded down, and 0 when negative or not finite. */
function wholeCount(value: number | undefined): number {
	return typeof value === "number" && Number.isFinite(value)
		? Math.max(0, Math.floor(value))
		: 0;
}

/** An index into `text`, rounded down, clamped to the text and moved to a character boundary. */
function toOffset(text: string, index: number): number {
	return snapToCharacter(text, Math.min(Math.floor(index), text.length));
}

/**
 * Splits `text` into a head and an end that stay visible and a start between them that may be
 * truncated, as `split` decides.
 *
 * `split` returns UTF-16 offsets into `text`, as string methods like `lastIndexOf` do. An offset
 * inside a character moves to the beginning of that character. With a head or a ratio, the end is
 * not kept. A missing, negative or non-finite end means no end, so the text is truncated at its
 * end; an invalid head or ratio is ignored.
 *
 * When the end leaves nothing before it, all of the text goes into the start, so text that is
 * short enough still gets an ellipsis at the end instead of overflowing.
 */
function splitText(text: string, split: SplitFunction): SplitText {
	const result = split(text);
	const indices: SplitIndices =
		typeof result === "number" ? { end: result } : (result ?? {});

	const head = isIndex(indices.head) ? toOffset(text, indices.head) : 0;
	const ratio =
		typeof indices.ratio === "number" && Number.isFinite(indices.ratio)
			? Math.min(1, Math.max(0, indices.ratio))
			: undefined;

	if (head > 0) {
		return {
			head: text.slice(0, head),
			start: text.slice(head),
			end: "",
			ratio: ratio ?? 1,
		};
	}
	if (ratio !== undefined) return { head: "", start: text, end: "", ratio };

	const end = isIndex(indices.end) ? toOffset(text, indices.end) : text.length;
	if (end === 0) return { head: "", start: text, end: "" };
	return { head: "", start: text.slice(0, end), end: text.slice(end) };
}

/** The offset after the first `count` characters of `text`. */
function firstCharacters(text: string, count: number): number {
	const whole = wholeCount(count);
	if (whole === 0) return 0;
	const ends = characterEnds(text);
	return ends[Math.min(whole, ends.length) - 1] ?? 0;
}

/** The offset where the last `count` characters of `text` begin, or `text.length` for none. */
function lastCharacters(text: string, count: number): number {
	const whole = wholeCount(count);
	if (whole === 0) return text.length;
	const ends = characterEnds(text);
	if (ends.length <= whole) return 0;
	return ends[ends.length - 1 - whole];
}

/** Moves `index` back by `count` characters, never before the beginning of the text. */
function backBy(text: string, index: number, count: number): number {
	const ends = [0, ...characterEnds(text)].filter((end) => end <= index);
	return ends[Math.max(0, ends.length - 1 - wholeCount(count))];
}

interface HeadOptions {
	/**
	 * Where the ellipsis settles once the head takes up that much of the width, as a fraction from
	 * the start of the text, from `0` to `1`, so the head shrinks from then on along with what
	 * follows it. `0.5` keeps the ellipsis in the middle. By default, everything after the head goes
	 * first. See `ratio`.
	 * @default 1
	 */
	ratio?: number;
	/** How to split text without the delimiter. By default, it is truncated at its end. */
	otherwise?: SplitFunction;
}

interface TailOptions {
	/** Characters before the delimiter or extension that stay visible too. @default 0 */
	before?: number;
	/** How to split text without the delimiter or extension. By default, it is truncated at its end. */
	otherwise?: SplitFunction;
}

/** No split: the text is truncated at its end. */
const none: SplitFunction = (text) => text.length;

/**
 * Keeps the beginning of the text visible: the first `count` characters, or everything up to and
 * including the first `delimiter`. Everything after it is cut at its beginning, so the ellipsis
 * sits right after the head. Once nothing else is left, the head is cut at its end, like plain
 * `text-overflow: ellipsis`. With `ratio`, the ellipsis settles at that fraction of the width
 * instead, and both sides shrink from then on.
 *
 * ```svelte
 * <MiddleEllipsis text={id} split={head("-")} />
 * ```
 */
function head(
	count: number,
	options?: Pick<HeadOptions, "ratio">,
): SplitFunction;
function head(delimiter: string, options?: HeadOptions): SplitFunction;
function head(
	keep: number | string,
	{ ratio, otherwise = none }: HeadOptions = {},
): SplitFunction {
	return (text) => {
		if (typeof keep === "number")
			return { head: firstCharacters(text, keep), ratio };
		const index = keep === "" ? -1 : text.indexOf(keep);
		if (index < 0) return otherwise(text);
		return { head: index + keep.length, ratio };
	};
}

/**
 * Keeps the end of the text visible: the last `count` characters, or everything from the last
 * `delimiter` on, the delimiter included, such as the file name of a path with `tail("/")`. The
 * ellipsis sits right before it.
 *
 * ```svelte
 * <MiddleEllipsis text={path} split={tail("/")} />
 * ```
 */
function tail(count: number): SplitFunction;
function tail(delimiter: string, options?: TailOptions): SplitFunction;
function tail(
	keep: number | string,
	{ before = 0, otherwise = none }: TailOptions = {},
): SplitFunction {
	return (text) => {
		if (typeof keep === "number") return lastCharacters(text, keep);
		const index = keep === "" ? -1 : text.lastIndexOf(keep);
		if (index < 0) return otherwise(text);
		return backBy(text, index, before);
	};
}

/**
 * Keeps the ellipsis at `fraction` of the width, from the start of the text, at every width: `0.5`
 * in the middle, `1 / 3` after the first third. Both sides shrink as the space narrows. Clamped to
 * `0`–`1`.
 *
 * ```svelte
 * <MiddleEllipsis text={hash} split={ratio(1 / 3)} />
 * ```
 */
function ratio(fraction: number): SplitFunction {
	return () => ({ ratio: fraction });
}

/**
 * Keeps the file extension visible, such as `.pdf`, and `before` characters of the name before
 * it. Works on bare file names and on paths with `/` or `\` separators. A name that starts with a
 * dot, like `.bashrc`, has no extension.
 *
 * ```svelte
 * <MiddleEllipsis text="quarterly-report-v2.pdf" split={fileName({ before: 2 })} />
 * ```
 */
function fileName({
	before = 0,
	otherwise = none,
}: TailOptions = {}): SplitFunction {
	return (text) => {
		const nameStart =
			Math.max(text.lastIndexOf("/"), text.lastIndexOf("\\")) + 1;
		const dot = text.lastIndexOf(".");
		if (dot <= nameStart) return otherwise(text);
		return Math.max(nameStart, backBy(text, dot, before));
	};
}

export type { HeadOptions, SplitText, TailOptions };
export { characterEnds, fileName, head, ratio, splitText, tail };
