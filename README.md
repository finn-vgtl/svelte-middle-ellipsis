# svelte-middle-ellipsis

Middle ellipsis for Svelte 5. Truncates long text in the middle and keeps the end in view, so file names keep their extension and IDs keep their last digits.

```
quarterly-report-final-version-2.pdf  →  quarterly-repo…sion-2.pdf
```

The layout is CSS: the start is a flex item with `text-overflow: ellipsis`, the end never shrinks. That approach follows the [`MiddleEllipsis` component in Proton's web clients](https://github.com/ProtonMail/WebClients/blob/main/packages/components/components/ellipsis/MiddleEllipsis.tsx). On its own it still leaves a gap: the ellipsis follows the last character that fits, and the rest of the start stays empty, up to almost a character wide. This component measures that leftover space and moves the end over by it with a transform, so the ellipsis sits right against the end at any width.

**[Documentation and live demo →](https://middle-ellipsis.finn-vgtl.dev)**

## Installation

```sh
npm install svelte-middle-ellipsis
```

Requires Svelte `^5.7.0`.

## Usage

```svelte
<script lang="ts">
	import { MiddleEllipsis } from "svelte-middle-ellipsis";
</script>

<div style="width: 12rem">
	<MiddleEllipsis text="quarterly-report-final-version-2.pdf" endChars={8} />
</div>
```

The component is an inline flex box with `max-width: 100%`. Constrain its container, or give it a `max-width` of its own, and it truncates when the text runs out of room. Font, size and colour are inherited.

- **Tooltip** — while the text is truncated, the full text is shown in the native tooltip. Set `showTitle={false}` and read `bind:truncated` to show your own.
- **Accessibility** — screen readers read the full text once, as one word. The visible parts are hidden from them; copying a selection still copies the full text.
- **Characters** — `endChars` counts grapheme clusters, so an emoji, a flag or a letter with an accent is never cut in half.
- **Direction** — `dir="auto"` by default, so right-to-left text keeps its end on the left, and left-to-right text stays left-to-right on a right-to-left page. Only pass a `dir` that matches the text: forcing `dir="rtl"` on Latin text makes browsers cut off its beginning instead of its middle.
- **Joined scripts** — in Arabic and other scripts whose letters join, the gap after the ellipsis is left as is. WebKit changes the shape of the letter before the ellipsis, so closing the gap could make the end overlap it.
- **Long ends** — when the end alone is wider than the space, the start disappears and the end is truncated at its own end.
- **SSR** — the split happens during rendering, so the server sends the truncated layout. Closing the gap and `truncated` wait for the browser.

## Props

| Prop        | Type      | Default | Description                                                                                      |
| ----------- | --------- | ------- | ------------------------------------------------------------------------------------------------ |
| `text`      | `string`  | —       | The text to display, on a single line with whitespace preserved. Required.                       |
| `endChars`  | `number`  | `6`     | Characters that stay visible at the end. Emoji and flags count as one. `0` truncates at the end. |
| `showTitle` | `boolean` | `true`  | Shows the full text in the native tooltip while truncated. A `title` you pass wins.              |
| `truncated` | `boolean` | `false` | Bindable, read-only. Whether the text is currently truncated.                                    |

All other attributes (`class`, `style`, `id`, `data-*`, event handlers) are forwarded to the host `<span>`. Prop types are exported as `MiddleEllipsisProps`.

## Development

```sh
pnpm install
pnpm dev       # demo site
pnpm test      # browser tests via Vitest and Playwright
pnpm check     # type-check
pnpm lint      # Biome
pnpm package   # build the library into dist/
pnpm check:svelte-floor # check dist/ against the lowest supported Svelte
pnpm changelog # draft the next version's changelog entries
```

See [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

## License

MIT. See [LICENSE](LICENSE).
