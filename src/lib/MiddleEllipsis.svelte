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
	import { type CutText, cutText, ELLIPSIS } from "./cutText";
	import { splitText } from "./split";
	import type { MiddleEllipsisProps } from "./types";

	let {
		text,
		split = defaultSplit,
		showTitle = true,
		truncated = $bindable(false),
		title,
		class: className,
		...rest
	}: MiddleEllipsisProps = $props();

	const parts = $derived(splitText(text, split));

	let textElement = $state<HTMLSpanElement>();
	let probeElement = $state<HTMLSpanElement>();

	/** The truncated text drawn over the full text, or `undefined` while the full text shows. */
	let cut = $state<CutText>();
	/** Whether the selection includes the text, which then shows as selected as a whole. */
	let selected = $state(false);

	/**
	 * Fills the probe like the drawn text: each part isolated, so text in another direction keeps
	 * to its side of the ellipsis.
	 */
	const fillProbe = (probe: HTMLElement, whole: string, value?: CutText) => {
		if (!value) {
			probe.textContent = whole;
			return;
		}
		const isolate = (content: string) => {
			const element = document.createElement("bdi");
			element.textContent = content;
			return element;
		};
		const ellipsis = document.createElement("span");
		ellipsis.textContent = ELLIPSIS;
		probe.replaceChildren(
			isolate(value.before),
			ellipsis,
			isolate(value.after),
		);
	};

	// The full text keeps its place in the layout, so its width only changes with the available
	// width, which the observer sees, and drawing over it never feeds back into it. A new text or a
	// font that finishes loading changes what fits without resizing it, so both re-measure.
	$effect(() => {
		const element = textElement;
		const probe = probeElement;
		if (!element || !probe) return;
		const current = parts;
		const whole = current.head + current.start + current.end;

		const measure = () => {
			const next = cutText(
				current,
				element.getBoundingClientRect().width,
				(value) => {
					fillProbe(probe, whole, value);
					return probe.getBoundingClientRect().width;
				},
			);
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
	title={title ?? (showTitle && truncated ? text : undefined)}
	><span class="slot" class:cut class:selected
		><span class="text" bind:this={textElement}>{text}</span
		>{#if cut}<span class="drawn" aria-hidden="true"
				><span class="line"
					><bdi class="piece" data-text={cut.before}></bdi><span
						class="piece"
						data-text={ELLIPSIS}
					></span><bdi class="piece" data-text={cut.after}></bdi></span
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
