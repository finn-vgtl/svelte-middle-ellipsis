# Changelog

All notable changes to `svelte-middle-ellipsis` are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html). While the major version is `0`, a breaking change bumps the minor version.

## [Unreleased]

## [0.2.0] - 2026-11-30

### Added

- `lines` prop, which lets the text wrap over up to that many lines before it is cut in the middle, such as `lines={2}` for a card title that keeps its date. The ellipsis goes on the last line, right before the end, or right after the head with `head`. With more than one line, the component is block-level, wraps paths and URLs anywhere they have no room, and ignores `ratio`. Defaults to `1`, which keeps the single-line behaviour.

### Changed

- With a `ratio`, or a `head` with a `ratio` once the ellipsis has settled, each side of the ellipsis now keeps only what fits in its own share of the width. Before, the side before the ellipsis took whatever the other side left over, so a character more after the ellipsis could cost one before it, and the text shifted back and forth while the width grew. Now neither side loses a character as the space widens, for up to a character of unused space on each side.

## [0.1.0] - 2026-11-29

### Added

- `MiddleEllipsis`, a component that truncates text in the middle and keeps the end visible, with the ellipsis directly before it, without the gap `text-overflow: ellipsis` leaves after it. Shows the full text in the native tooltip while truncated, exposes whether it is truncated through `bind:truncated`, and gives screen readers the full text.
- `split` prop, which decides what stays visible, from the text itself. Defaults to `tail(6)`, the last six characters.
- `tail(count)` and `tail(delimiter)` helpers for `split`, to keep the last characters, or everything from the last delimiter on, such as the file name of a path, optionally with a few characters before it. Text no longer than what `tail` keeps keeps its end too: when it doesn't fit, it loses its beginning, such as `…tes.md` for `notes.md` with `tail(8)`.
- `head(count)` and `head(delimiter)` helpers, to keep the beginning instead. Everything after it is cut at its beginning first, and the head at its end once nothing else is left. With a `ratio`, such as `head("/", { ratio: 0.5 })`, the ellipsis settles at that fraction of the width once the head reaches it.
- `ratio(fraction)` helper, which keeps the ellipsis at a fraction of the width at every width, such as `ratio(1 / 3)` for after the first third.
- `fileName()` helper, to keep a file's extension, optionally with a few characters before it.
- `otherwise` option for the helpers that take a delimiter, which sets how text without the delimiter is split, such as `tail("/", { otherwise: tail(6) })`. Without it, that text is truncated at its end.

[Unreleased]: https://github.com/finn-vgtl/svelte-middle-ellipsis/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/finn-vgtl/svelte-middle-ellipsis/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/finn-vgtl/svelte-middle-ellipsis/releases/tag/v0.1.0
