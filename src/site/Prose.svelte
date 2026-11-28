<!--
	@component
	Text with code written in backticks, such as "Use `tail(6)`".
-->
<script lang="ts">
	let { text }: { text: string } = $props();
</script>

{#each text.split("`") as part, index (index)}{#if index % 2}<code>{part}</code
		>{:else}{part}{/if}{/each}
