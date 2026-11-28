<!--
	@component
	File names in a resizable box that narrows once on load, so the ellipsis shows up without any
	interaction, then stays where it stopped for the visitor to drag. Starts narrowed when motion is
	reduced, and stops the moment the handle is used.
-->
<script lang="ts">
	import { MiddleEllipsis, tail } from "#lib";

	import Resizable from "./Resizable.svelte";

	const files = [
		"quarterly-report-final-version-2.pdf",
		"IMG_20261114_183522_HDR.jpg",
		"Invoice 2026-0417 — Example Corp.pdf",
		"🎉 launch-party-photos 🇩🇪.zip",
	];

	/** How narrow the box ends up, as a share of the width it starts at. */
	const END = 0.55;
	const DURATION = 2400;

	let frame: HTMLDivElement | undefined = $state();
	let width = $state<number>();
	let animating = false;

	$effect(() => {
		const element = frame;
		if (!element) return;
		const full = element.clientWidth;
		const target = Math.round(full * END);
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
			width = target;
			return;
		}

		const ease = (t: number) => 1 - (1 - t) ** 3;
		let id = 0;
		let start: number | undefined;
		animating = true;
		width = full;
		const step = (time: number) => {
			start ??= time;
			const progress = Math.min(1, (time - start) / DURATION);
			width = Math.round(full + (target - full) * ease(progress));
			if (progress < 1 && animating) id = requestAnimationFrame(step);
			else animating = false;
		};
		// A beat at full width first, so the names are seen whole before they are cut.
		const delay = setTimeout(() => {
			id = requestAnimationFrame(step);
		}, 600);

		// Any use of the handle hands the width over to the visitor.
		const stop = () => {
			animating = false;
			clearTimeout(delay);
			cancelAnimationFrame(id);
		};
		element.addEventListener("pointerdown", stop);
		element.addEventListener("keydown", stop);
		return () => {
			stop();
			element.removeEventListener("pointerdown", stop);
			element.removeEventListener("keydown", stop);
		};
	});
</script>

<div class="frame" bind:this={frame}>
	<Resizable bind:width label="Resize the file list">
		<ul class="files boxed">
			{#each files as file (file)}
				<li><MiddleEllipsis text={file} split={tail(8)} /></li>
			{/each}
		</ul>
	</Resizable>
	<p class="hint">Drag the handle.</p>
</div>

<style>
	.frame {
		width: 100%;
	}

	.frame :global(.resizable) {
		background: var(--surface);
	}

	.hint {
		margin: 0.75rem 0 0;
		font-size: 0.85rem;
		color: var(--text-muted);
	}
</style>
