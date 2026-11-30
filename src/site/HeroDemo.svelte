<!--
	@component
	Different kinds of text, each with the split that suits it, in a resizable box that narrows once on load, so the ellipsis shows up without any
	interaction, then stays where it stopped for the visitor to drag. Starts narrowed when motion is
	reduced, and stops the moment the handle is used.
-->
<script lang="ts">
	import { fileName, head, MiddleEllipsis, ratio, tail } from "#lib";

	import Resizable from "./Resizable.svelte";

	const rows = [
		{
			kind: "File",
			text: "quarterly-report-final-version-2.pdf",
			split: fileName({ before: 2 }),
		},
		{
			kind: "Path",
			text: "src/routes/settings/notifications/+page.svelte",
			split: tail("/"),
		},
		{
			kind: "Email",
			text: "jane.doe@example-corporation.com",
			split: head("@"),
		},
		{
			kind: "Invoice",
			text: "INV-2026-000417-EXAMPLE-CORP",
			split: head("-"),
		},
		{
			kind: "Hash",
			text: "sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
			split: ratio(2 / 3),
		},
	];

	/** How narrow the box ends up after loading, as a share of its width, but never below `END_MIN`. */
	const END = 0.7;
	const END_MIN = 200;
	/** As narrow as the box can be dragged, handle included: there, the rows show just the ellipsis. */
	const MIN = 141;
	const DURATION = 2400;

	let frame: HTMLDivElement | undefined = $state();
	let width = $state<number>();
	let animating = false;

	$effect(() => {
		const element = frame;
		if (!element) return;
		const full = element.clientWidth;
		const target = Math.min(full, Math.max(END_MIN, Math.round(full * END)));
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
	<Resizable bind:width minWidth={MIN} label="Resize the examples">
		<ul class="files boxed">
			{#each rows as row (row.kind)}
				<li>
					<span class="kind">{row.kind}</span>
					<MiddleEllipsis text={row.text} split={row.split} />
				</li>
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

	li {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
	}

	.kind {
		flex: none;
		width: 3.75rem;
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-muted);
	}

	/* On phones, each kind sits above its text, which keeps the whole width. */
	@media (max-width: 600px) {
		li {
			flex-direction: column;
			gap: 0.1rem;
		}
	}

	.hint {
		margin: 0.75rem 0 0;
		font-size: 0.85rem;
		color: var(--text-muted);
	}
</style>
