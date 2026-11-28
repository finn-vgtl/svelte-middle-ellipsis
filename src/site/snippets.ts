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

const SPLIT_EXAMPLE = `<script lang="ts">
	import {
		afterLast,
		fileName,
		MiddleEllipsis,
	} from "svelte-middle-ellipsis";
</script>

<!-- The extension and two characters before it -->
<MiddleEllipsis text={file} split={fileName({ before: 2 })} />

<!-- The file name of a path, and its first four characters -->
<MiddleEllipsis text={path} split={afterLast("/", { head: 4 })} />

<!-- Your own rule: the prefix up to the first "-" and the last 4 -->
<MiddleEllipsis
	text={id}
	split={(text) => ({
		head: text.indexOf("-") + 1,
		end: text.length - 4,
	})}
/>`;

export type { PackageManager };
export { INSTALL_COMMANDS, QUICK_START, SPLIT_EXAMPLE, TRUNCATED_EXAMPLE };
