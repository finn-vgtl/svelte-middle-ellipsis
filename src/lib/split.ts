interface SplitText {
	/** The part that shrinks and gets the ellipsis. */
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

/**
 * Splits `text` into a start that may be truncated and an end of `endChars` characters that stays
 * visible. When the text is no longer than `endChars`, all of it goes into the start, so short text
 * still gets an ellipsis at the end instead of overflowing.
 */
function splitText(text: string, endChars: number): SplitText {
	const count = Number.isFinite(endChars)
		? Math.max(0, Math.floor(endChars))
		: 0;
	if (count === 0) return { start: text, end: "" };

	const characters = graphemes(text);
	if (characters.length <= count) return { start: text, end: "" };

	return {
		start: characters.slice(0, -count).join(""),
		end: characters.slice(-count).join(""),
	};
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

export type { SplitText };
export { characterEnds, splitText };
