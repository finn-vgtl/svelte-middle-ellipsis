<script lang="ts">
	import { MiddleEllipsis } from "#lib";

	let { path }: { path: string } = $props();
	let truncated = $state(false);
	let expanded = $state(false);
</script>

<div class="row">
	<MiddleEllipsis text={path} showTitle={false} bind:truncated />
	{#if truncated}
		<button
			type="button"
			aria-expanded={expanded}
			onclick={() => (expanded = !expanded)}
		>
			{expanded ? "Hide" : "Show"} full path
		</button>
	{/if}
</div>
{#if expanded && truncated}
	<p>{path}</p>
{/if}

<style>
	.row {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}

	button {
		flex: none;
	}

	p {
		margin: 0.25rem 0 0;
		overflow-wrap: anywhere;
	}
</style>
