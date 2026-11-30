<!--
	@component
	Truncates text in the middle and keeps the end visible, with the ellipsis right up against it.

	```svelte
	<MiddleEllipsis text="quarterly-report-final-v2.pdf" split={tail(8)} />
	```

	Give it a constrained width through its container or `style="max-width: …"`. See
	https://github.com/finn-vgtl/svelte-middle-ellipsis for all props.
-->
<script lang="ts" module>
	import { tail } from "./split";

	const defaultSplit = tail(6);
</script>

<script lang="ts">
	import { type CutText, cutText, cutToFit } from "./cutText";
	import {
		breaksAfter,
		breaksBefore,
		ellipsisText,
		fillProbe,
		fitsWrapped,
		type Glue,
	} from "./probe";
	import { splitText } from "./split";
	import type { MiddleEllipsisProps } from "./types";

	let {
		text,
		split = defaultSplit,
		showTitle = true,
		truncated = $bindable(false),
		lines: linesProp = 1,
		title,
		class: className,
		...rest
	}: MiddleEllipsisProps = $props();

	const parts = $derived(splitText(text, split));
	/** The line count as a whole number of at least `1`. */
	const lines = $derived(
		Number.isFinite(linesProp) ? Math.max(1, Math.floor(linesProp)) : 1,
	);
	/**
	 * What the ellipsis sticks to. Over several lines, there is no ratio: a head keeps the ellipsis
	 * after it, and without one, the ellipsis precedes the end.
	 */
	const glue: Glue = $derived(
		lines === 1 ? "none" : parts.head ? "head" : "end",
	);

	let textElement = $state<HTMLSpanElement>();
	let probeElement = $state<HTMLSpanElement>();

	/** The truncated text drawn over the full text, or `undefined` while the full text shows. */
	let cut = $state<CutText>();
	/** Whether the selection includes the text, which then shows as selected as a whole. */
	let selected = $state(false);

	// The full text keeps its place in the layout, so its width only changes with the available
	// width, which the observer sees, and drawing over it never feeds back into it. A new text or a
	// font that finishes loading changes what fits without resizing it, so both re-measure.
	$effect(() => {
		const element = textElement;
		const probe = probeElement;
		if (!element || !probe) return;
		const current = parts;
		const currentGlue = glue;
		const whole = current.head + current.start + current.end;

		const measure = () => {
			let next: CutText | undefined;
			if (currentGlue === "none") {
				probe.style.width = "";
				next = cutText(
					current,
					element.getBoundingClientRect().width,
					(value) => {
						fillProbe(probe, whole, value, currentGlue);
						return probe.getBoundingClientRect().width;
					},
				);
			} else {
				// Wraps at the width of the full text, which fills the space.
				probe.style.width = `${element.getBoundingClientRect().width}px`;
				// A ratio is not supported over several lines and is left out.
				next = cutToFit(current, (value) => {
					fillProbe(probe, whole, value, currentGlue);
					return fitsWrapped(probe);
				});
			}
			// Left in the probe, the last candidate would end up in copied text in WebKit.
			probe.textContent = "";
			cut = next;
			truncated = next !== undefined;
		};
		measure();

		// Measuring inside the observer callback would apply its changes in the same rendering step,
		// which browsers report as a ResizeObserver loop error. The next frame is soon enough.
		let frame = 0;
		const scheduleMeasure = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(measure);
		};

		const observer = new ResizeObserver(scheduleMeasure);
		observer.observe(element);
		document.fonts?.addEventListener("loadingdone", scheduleMeasure);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			document.fonts?.removeEventListener("loadingdone", scheduleMeasure);
		};
	});

	// The full text is selected as a whole, and is transparent while truncated, so the drawn text
	// shows the selection instead.
	$effect(() => {
		const element = textElement;
		if (!element || !cut) {
			selected = false;
			return;
		}
		const update = () => {
			const selection = document.getSelection();
			selected =
				!!selection &&
				!selection.isCollapsed &&
				selection.containsNode(element, true);
		};
		update();
		document.addEventListener("selectionchange", update);
		return () => document.removeEventListener("selectionchange", update);
	});
</script>

<!--
	The full text sets the size, is what screen readers read and what selecting copies, and shows
	until the browser has measured, as when rendered on the server, truncated at its end. Once
	measured and too wide, it turns transparent and the text cut to fit is drawn over it. The drawn
	text is generated content, which can't be selected, copied or found, and is hidden from screen
	readers.
-->
<span
	dir="auto"
	{...rest}
	class={className ? `middle-ellipsis ${className}` : "middle-ellipsis"}
	class:multi-line={lines > 1}
	style:--lines={lines > 1 ? lines : undefined}
	title={title ?? (showTitle && truncated ? text : undefined)}
	><span class="slot" class:cut class:selected
		><span class="text" bind:this={textElement}>{text}</span
		>{#if cut}<span class="drawn" aria-hidden="true"
				><span class="line"
					><bdi class="piece" data-text={cut.before}></bdi
					>{#if breaksBefore(glue, cut)}<wbr />{/if}<span
						class="piece"
						data-text={ellipsisText(glue)}
					></span
					>{#if breaksAfter(glue, cut)}<wbr />{/if}<bdi
						class="piece"
						data-text={cut.after}
					></bdi></span
				></span
			>{/if}</span
	><span class="probe" aria-hidden="true" bind:this={probeElement}></span></span
>

<style>
	.middle-ellipsis {
		display: inline-flex;
		max-width: 100%;
		min-width: 0;
		white-space: pre;
	}

	/* Over several lines, takes its width from its container and wraps anywhere it must. */
	.multi-line {
		display: block;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	/*
		Holds the full text and the drawn text over it in one grid cell, so both are laid out alike
		and share their baseline to the fraction of a pixel.
	*/
	.slot {
		display: grid;
		grid-template-columns: minmax(0, auto);
		min-width: 0;
	}

	.text,
	.drawn {
		grid-area: 1 / 1;
		min-width: 0;
		overflow: hidden;
	}

	.text {
		text-overflow: ellipsis;
		-webkit-user-select: all;
		user-select: all;
	}

	/*
		Clamped to the line count, which also cuts the text at its end before the browser measures
		it. The drawn text is clamped alike, so a cut left over from a wider space, which wraps over
		more lines until the next measure, doesn't grow the box for a frame. The probe too, so a line
		the clamp hides shows it doesn't fit.
	*/
	.multi-line .text,
	.multi-line .drawn,
	.multi-line > .probe {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: var(--lines);
		line-clamp: var(--lines);
		overflow: hidden;
	}

	.cut > .text {
		text-overflow: clip;
		color: transparent;
		-webkit-text-fill-color: transparent;
		text-shadow: none;
	}

	.cut > .text::selection {
		color: transparent;
		-webkit-text-fill-color: transparent;
		background: transparent;
	}

	/* Comes after the full text, so it is painted over it. */
	.drawn {
		pointer-events: none;
		-webkit-user-select: none;
		user-select: none;
	}

	.selected .line {
		background: Highlight;
		color: HighlightText;
	}

	.piece::before {
		content: attr(data-text);
	}

	/* Measures candidate text in the inherited font. */
	.probe {
		position: absolute;
		visibility: hidden;
		pointer-events: none;
		-webkit-user-select: none;
		user-select: none;
	}
</style>
