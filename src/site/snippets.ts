const PACKAGE = "svelte-middle-ellipsis";

const INSTALL_COMMANDS = {
	npm: `npm install ${PACKAGE}`,
	pnpm: `pnpm add ${PACKAGE}`,
	yarn: `yarn add ${PACKAGE}`,
	bun: `bun add ${PACKAGE}`,
} as const;

type PackageManager = keyof typeof INSTALL_COMMANDS;

const QUICK_START = `<script lang="ts">
	import { MiddleEllipsis } from "svelte-middle-ellipsis";
</script>

<div style="width: 12rem">
	<MiddleEllipsis
		text="quarterly-report-final-version-2.pdf"
		endChars={8}
	/>
</div>`;

const TRUNCATED_EXAMPLE = `<script lang="ts">
	import { MiddleEllipsis } from "svelte-middle-ellipsis";

	let { path }: { path: string } = $props();
	let truncated = $state(false);
</script>

<MiddleEllipsis text={path} showTitle={false} bind:truncated />
{#if truncated}
	<button type="button">Show full path</button>
{/if}`;

export type { PackageManager };
export { INSTALL_COMMANDS, QUICK_START, TRUNCATED_EXAMPLE };
