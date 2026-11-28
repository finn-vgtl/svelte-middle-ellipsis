<!--
	@component
	A box with a handle on its right edge to drag it narrower or wider, or to resize it with the
	arrow keys once focused. It never grows past the width available to it, so a narrower viewport
	never leaves it overflowing.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	let {
		children,
		width = $bindable(),
		minWidth = 64,
		label = "Resize",
	}: {
		children: Snippet;
		/** The width set by dragging, in pixels. Unset fills the available width. */
		width?: number;
		/** The narrowest the box gets, in pixels. */
		minWidth?: number;
		/** The accessible name of the handle. */
		label?: string;
	} = $props();

	let box = $state<HTMLDivElement>();
	/** The widest the box gets: the width of its container. */
	let maxWidth = $state(0);
	/** The width the box is drawn at, for the handle's value. */
	let shown = $state(0);

	$effect(() => {
		const element = box;
		const parent = element?.parentElement;
		if (!element || !parent) return;
		const observer = new ResizeObserver(() => {
			const style = getComputedStyle(parent);
			maxWidth = Math.floor(
				parent.clientWidth -
					Number.parseFloat(style.paddingLeft) -
					Number.parseFloat(style.paddingRight),
			);
			shown = Math.round(element.getBoundingClientRect().width);
		});
		observer.observe(parent);
		observer.observe(element);
		return () => observer.disconnect();
	});

	const clamp = (value: number) =>
		Math.round(
			Math.min(Math.max(value, minWidth), Math.max(minWidth, maxWidth)),
		);

	const onPointerDown = (event: PointerEvent) => {
		if (!box || event.button !== 0) return;
		event.preventDefault();
		const handle = event.currentTarget as HTMLElement;
		handle.setPointerCapture(event.pointerId);
		const startX = event.clientX;
		const startWidth = box.getBoundingClientRect().width;
		// Dragging the right edge to the left narrows the box, also in a right-to-left page.
		const direction = getComputedStyle(box).direction === "rtl" ? -1 : 1;
		const move = (moveEvent: PointerEvent) => {
			width = clamp(startWidth + (moveEvent.clientX - startX) * direction);
		};
		const end = () => {
			handle.removeEventListener("pointermove", move);
			handle.removeEventListener("pointerup", end);
			handle.removeEventListener("pointercancel", end);
		};
		handle.addEventListener("pointermove", move);
		handle.addEventListener("pointerup", end);
		handle.addEventListener("pointercancel", end);
	};

	const onKeydown = (event: KeyboardEvent) => {
		const step = event.shiftKey ? 50 : 10;
		const keys: Record<string, number> = {
			ArrowLeft: shown - step,
			ArrowDown: shown - step,
			ArrowRight: shown + step,
			ArrowUp: shown + step,
			Home: minWidth,
			End: maxWidth,
		};
		if (!(event.key in keys)) return;
		event.preventDefault();
		width = clamp(keys[event.key]);
	};
</script>

<div class="resizable" bind:this={box} style:width={width === undefined ? undefined : `${width}px`}>
	<div class="content">{@render children()}</div>
	<!-- A focusable separator is the ARIA pattern for a resize handle. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="handle"
		role="separator"
		aria-orientation="vertical"
		aria-label={label}
		aria-valuemin={minWidth}
		aria-valuemax={Math.max(minWidth, maxWidth)}
		aria-valuenow={shown}
		tabindex="0"
		onpointerdown={onPointerDown}
		onkeydown={onKeydown}
	></div>
</div>

<style>
	.resizable {
		position: relative;
		display: flex;
		max-width: 100%;
		min-width: 0;
		border: 1px dashed var(--border-strong);
		border-radius: var(--radius);
	}

	.content {
		flex: 1;
		min-width: 0;
	}

	.handle {
		flex: none;
		position: relative;
		width: 1.25rem;
		border-inline-start: 1px dashed var(--border-strong);
		border-start-end-radius: var(--radius);
		border-end-end-radius: var(--radius);
		background: var(--surface-muted);
		cursor: ew-resize;
		touch-action: none;
	}

	/* The grip: two short lines in the middle. */
	.handle::before {
		content: "";
		position: absolute;
		inset: 50% auto auto 50%;
		width: 5px;
		height: 1.5rem;
		translate: -50% -50%;
		border-inline: 1px solid var(--text-muted);
	}

	.handle:hover,
	.handle:focus-visible {
		background: var(--border);
	}

	.handle:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
