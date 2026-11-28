# svelte-middle-ellipsis

Middle ellipsis for Svelte 5. Truncates long text in the middle and keeps the end in view, so file names keep their extension and IDs keep their last digits.

```
quarterly-report-final-version-2.pdf  →  quarterly-repo…sion-2.pdf
```

The usual CSS approach puts the start in a flex item with `text-overflow: ellipsis` before an end that never shrinks, as the [`MiddleEllipsis` component in Proton's web clients](https://github.com/ProtonMail/WebClients/blob/main/packages/components/components/ellipsis/MiddleEllipsis.tsx) does. It leaves a gap: the ellipsis follows the last character that fits, and the rest of the start stays empty, up to almost a character wide. This component measures the text in its own font instead and cuts it to the most whole characters that fit together with the ellipsis and the end, so the ellipsis sits right against the end at any width.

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

- **Split** — `split` picks what stays visible from the text itself. It returns the UTF-16 offset where the end begins, or `{ head, end }` to keep a head at the beginning instead. Without a head, the middle goes first, then the end, so the ellipsis sits right before the end. With a head, the head stays and everything after it is cut at its beginning, so the ellipsis sits right after the head, until the ellipsis is in the middle of the text. From then on both sides shrink and it stays in the middle. With a head, the end is not kept. An offset inside a character moves to its beginning. A missing, negative or non-finite end falls back to `endChars`, so `(text) => text.lastIndexOf("/")` works for text without a `/`.
- **Tooltip** — while the text is truncated, the full text is shown in the native tooltip. Set `showTitle={false}` and read `bind:truncated` to show your own.
- **Accessibility** — screen readers read the full text once, as one word. The drawn text is hidden from them.
- **Selection** — truncated or not, the text is selected as a whole: dragging over any of it selects all of it, and copying gives exactly the full text.
- **Characters** — `endChars` counts grapheme clusters, so an emoji, a flag or a letter with an accent is never cut in half.
- **Direction** — `dir="auto"` by default, so right-to-left text keeps its end on the left, and left-to-right text stays left-to-right on a right-to-left page. Only pass a `dir` that matches the text: forcing `dir="rtl"` on Latin text puts its end on the left.
- **Long ends** — without a head, when the end and the ellipsis alone are wider than the space, the start disappears and the end loses its beginning, so the ellipsis stays in front of it: `…ge.svelte`.
- **SSR** — the server sends the full text, truncated at its end by `text-overflow: ellipsis`. Cutting it in the middle and `truncated` wait for the browser to measure it.

## Props

| Prop        | Type            | Default | Description                                                                                       |
| ----------- | --------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `text`      | `string`        | —       | The text to display, on a single line with whitespace preserved. Required.                        |
| `endChars`  | `number`        | `6`     | Characters that stay visible at the end. Emoji and flags count as one. `0` truncates at the end.  |
| `split`     | `SplitFunction` | —       | Picks the end, and optionally a head, from the text. Takes precedence over `endChars`. See below. |
| `showTitle` | `boolean`       | `true`  | Shows the full text in the native tooltip while truncated. A `title` you pass wins.               |
| `truncated` | `boolean`       | `false` | Bindable, read-only. Whether the text is currently truncated.                                     |

All other attributes (`class`, `style`, `id`, `data-*`, event handlers) are forwarded to the host `<span>`. Prop types are exported as `MiddleEllipsisProps`, `SplitFunction` and `SplitIndices`.

## Split helpers

```svelte
<script lang="ts">
	import { afterLast, fileName, MiddleEllipsis } from "svelte-middle-ellipsis";
</script>

<!-- "quarterly-rep…v2.pdf": the extension and two characters before it -->
<MiddleEllipsis text={file} split={fileName({ before: 2 })} />

<!-- "src/routes/settings/…/+page.svelte": the file name of a path -->
<MiddleEllipsis text={path} split={afterLast("/")} />

<!-- "INV-…EXAMPLE-CORP": the prefix up to the first "-", then the ellipsis right after it, until it is in the middle -->
<MiddleEllipsis text={id} split={(text) => ({ head: text.indexOf("-") + 1 })} />
```

- `afterLast(delimiter, options)` keeps everything from the last `delimiter` on, the delimiter included.
- `fileName(options)` keeps the extension, from the last `.` of the file name. It looks past `/` and `\` in paths, keeps only the last extension of `backup.tar.gz`, and treats `.bashrc` as a name without one.
- Both take `before`, characters before the delimiter or extension that stay visible too, and `head`, characters at the beginning that stay visible. Both count user-perceived characters. Without a delimiter or extension, `endChars` applies. With `head`, the end isn't kept, so the delimiter, the extension and `before` have no effect.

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
