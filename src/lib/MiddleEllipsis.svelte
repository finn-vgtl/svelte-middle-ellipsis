<!--
	@component
	Truncates text in the middle and keeps the end visible, with the ellipsis right up against it.

	```svelte
	<MiddleEllipsis text="quarterly-report-final-v2.pdf" endChars={8} />
	```

	Give it a constrained width through its container or `style="max-width: …"`. See
	https://github.com/finn-vgtl/svelte-middle-ellipsis for all props.
-->
<script lang="ts">
	import { ellipsisGap } from "./ellipsisGap";
	import { splitText } from "./split";
	import type { MiddleEllipsisProps } from "./types";

	let {
		text,
		endChars = 6,
		split,
		showTitle = true,
		truncated = $bindable(false),
		title,
		class: className,
		...rest
	}: MiddleEllipsisProps = $props();

	const parts = $derived(splitText(text, endChars, split));

	let host = $state<HTMLSpanElement>();
	let headElement = $state<HTMLSpanElement>();
	let startElement = $state<HTMLSpanElement>();
	let ellipsisElement = $state<HTMLSpanElement>();

	/** How far the end moves towards the start, to close the gap after the ellipsis. */
	let shift = $state(0);
	let rtl = $state(false);

	// The start and then the head shrink with the available width, which the observer sees. A new
	// text or a font that finishes loading can change the overflow without resizing either, so both
	// re-measure. The shift is a transform, which doesn't change the layout, so measuring never loops.
	$effect(() => {
		const element = startElement;
		const head = headElement;
		const ellipsis = ellipsisElement;
		if (!host || !element || !ellipsis) return;
		const root = host;
		const hasEnd = parts.end !== "";
		const overflows = (part: HTMLElement | undefined) =>
			!!part && part.scrollWidth > part.clientWidth;

		const measure = () => {
			truncated = overflows(element) || overflows(head);
			rtl = getComputedStyle(root).direction === "rtl";
			// Once the start is gone, the head carries the ellipsis and leaves the gap instead.
			shift =
				truncated && hasEnd
					? ellipsisGap(element, ellipsis) ||
						(head ? ellipsisGap(head, ellipsis) : 0)
					: 0;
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
		if (head) observer.observe(head);
		document.fonts?.addEventListener("loadingdone", scheduleMeasure);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			document.fonts?.removeEventListener("loadingdone", scheduleMeasure);
		};
	});
</script>

<!--
	The start shrinks and gets the native text-overflow ellipsis; the end never shrinks. Both are
	flex items in one line, so the ellipsis sits directly before the end, wherever the start stops.
	The head and the start share the body, where the head takes up to all of its width: the start
	shrinks to nothing first, then the head is truncated, and the end only once the body is gone.

	The ellipsis leaves the rest of the start empty, up to almost a character wide, so the end is
	moved over by that much. Until the browser has measured it, as when rendered on the server,
	the gap shows.

	Screen readers get the full text from the hidden copy. The visible parts are hidden from them,
	since flex items are separate boxes and would be read as two words.
-->
<span
	dir="auto"
	{...rest}
	class={className ? `middle-ellipsis ${className}` : "middle-ellipsis"}
	title={title ?? (showTitle && truncated ? text : undefined)}
	bind:this={host}
	><span class="text">{text}</span><span class="probe" aria-hidden="true" bind:this={ellipsisElement}
		>…</span
	><span class="body"
		>{#if parts.head}<span class="head" aria-hidden="true" bind:this={headElement}
				>{parts.head}</span
			>{/if}<span class="start" aria-hidden="true" bind:this={startElement}>{parts.start}</span
		></span
	>{#if parts.end}<span
			class="end"
			aria-hidden="true"
			style:translate={shift ? `${rtl ? shift : -shift}px` : undefined}>{parts.end}</span
		>{/if}</span
>

<style>
	.middle-ellipsis {
		display: inline-flex;
		max-width: 100%;
		min-width: 0;
		white-space: pre;
	}

	/* Visually hidden, and left out of selections so copying doesn't duplicate the text. */
	.text {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		border: 0;
		user-select: none;
	}

	/* Measures how wide the ellipsis is in the inherited font. */
	.probe {
		position: absolute;
		visibility: hidden;
		pointer-events: none;
	}

	.body {
		display: flex;
		min-width: 0;
	}

	/* Truncated at its own end only once the start is gone. */
	.head {
		flex-shrink: 0;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* `overflow: hidden` also lets the flex item shrink below its content width. */
	.start {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* Truncated at its own end only when it is wider than everything available. */
	.end {
		flex-shrink: 0;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
