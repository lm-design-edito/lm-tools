# Changelog

Notable changes to `@design-edito/tools`, newest first. Paths are the ones a consumer
imports; what never reaches the published package is left out. Sections before
`0.5.44` were reconstructed from the commits between two version bumps.

## [latest]

- added - **components/Gallery** - `reducedMotionBehavior`, and a `--reduced-motion` root modifier. Under reduced motion every scroll the gallery makes is instant rather than smooth, in its `scrollTo` calls and in its stylesheet's `scroll-behavior`.
- added - **components/Sequencer** - `reducedMotionBehavior`, and a `--reduced-motion` root modifier. Under reduced motion `defaultPlay` and an `automatic` `play` command are withheld; a `user` `play` command starts it until the next `pause`, and the `play` prop does too unless the behavior is strict.
- added - **components/Video** - `reducedMotionBehavior`, and a `--reduced-motion` root modifier. Under reduced motion `autoPlay` and an `automatic` `play` command are withheld; the play button, a click on the picture, the element's own controls and a `user` `play` command start playback until the next pause, and the `play` prop does too unless the behavior is strict.
- added - **components/utils/commands** - `COMMAND_ORIGINS` and `CommandOrigin` newly exported from `types`: a command on the wire now carries `origin`, `'user'` or `'automatic'`. `sendCommands` takes it as a third argument, defaulting to `'automatic'`, and the visibility triggers send `'automatic'`. `CommandActions` handlers receive the `AddressedCommand`, origin included.
- added - **components/AutoScroller** - `AutoScroller` newly exported, under the public class `lm-auto-scroller`. Scrolls its own root, or every descendant `targetSelector` matches, at a constant `pixelsPerSecond` along `orientation`, negative going backwards — through `scrollBy`, from a float position, so it drives an `InfiniteStrip` as well as a plain scroller. `play` / `defaultPlay` hybrid, with `play` and `pause` commands; each scrolled element stops at its end, the component ending once all have, or jumps back to its start under `loop`. `onIsPlayingChanged`, `onIsEndedChanged`, `onEnded`, `onLooped`. Under reduced motion nothing starts it on its own — `defaultPlay` and an `automatic` `play` command are withheld, a `user` one starts it until the next `pause`, the `play` prop does too unless the behavior is strict — and it does not play behind an undisclosed `Disclaimer`. Root modifiers `--scrolling-itself`, `--playing`, `--ended`, `--reduced-motion` and `--visible`.
- added - **components/utils/reduced-motion** - `useReducedMotion(reducedMotionBehavior)` and `ReducedMotionProvider` newly exported, with `REDUCED_MOTION_BEHAVIORS`, `ReducedMotionBehavior`, `ReducedMotionProps` and `ReducedMotionState` in its `types`. The hook resolves the component's own behavior, else the nearest provider's, else `'respect'`, follows the user's `prefers-reduced-motion` setting and its changes, and returns `isReducedMotion` and `isControlledMotionAllowed`. Five behaviors: `'respect'` and `'strict'` apply reduced motion when the preference is set, `'always'` and `'always-strict'` whatever it says, `'ignore'` never reads it; the strict two refuse a controlling prop as well, so only a user's gesture starts motion.
- added - **components/InfiniteStrip** - `InfiniteStrip` newly exported, under the public class `lm-infinite-strip`. A natively scrollable strip with no end: the children are rendered once, then repeated in `aria-hidden`, `inert` copies until the strip is filled, and the scroll position is brought back by one period whenever it leaves `[period, 2 × period)`. `orientation` picks the axis, `noUserScroll` takes the scroll away from the reader while leaving it to a programmatic driver. A root that grows with its content rather than having a bounded length on its axis is kept to a single copy, flagged `--unbounded` and warned about once; copies never exceed fifty. Elements `set`, `set--copy` and `item`, root modifiers `--horizontal`, `--vertical`, `--no-user-scroll`, `--measured`, `--unbounded` and `--visible`, and the period as `data-period` and `--lm-infinite-strip-period` with its `-raw` twin.
- added - **components/\*** - every component module now exports `publicClassName` beside the component — `'lm-clippable'` from `components/Clippable`, and so on for all 26 — so a consumer can target the root class without writing the literal again.
- added - **agnostic/sanitization/svg** - `replaceIds(svgElement, options)` newly exported. Renames every `id` in a drawing and rewrites what points at one — an `href`, an `xlink:href`, a `url(#…)` in any attribute value — leaving alone a fragment carried by an absolute URL. `replacements` pins a name by its original one, anything left out takes `generatedIdPrefix` and a counter, and the element handed in is modified in place.
- changed - **components/Video** - the root's children are now four rows in reading order: `video-controls`, `times`, the subtitles and `timeline`. `time-controls` is gone: its two times are wrapped in a new `times` element, and `timeline` leaves it to become a direct child of the root, after the subtitles where it used to come before them. A stylesheet targeting `lm-video__time-controls`, or reaching `__timeline` through it, must be rewritten.
- changed - **agnostic/sanitization/svg** - `sanitizeSvg` carries ids over as they stand, the renaming having become `replaceIds`' job. Three things now hold whatever the options say rather than four: no `script` or `handler` element, no `on`-prefixed attribute, no executable scheme in a value. A reference is still refused where the policy refuses it — `local-only` accepts a `#foo` the drawing defines — but it is no longer rewritten. `SanitizeSvgOptions` loses `idReplacements` and `generatedIdPrefix`, `SanitizeSvgOutput` loses `idReplacements`.
- changed - **agnostic/sanitization/svg** - the tree is built over an explicit stack rather than by recursion, so nesting is bounded by memory rather than by the call stack.
- changed - **components/Svg** - owns the id namespacing: `idReplacements` pins a name by its original one, anything left out is namespaced after the component's own id. `generatedIdPrefix` is no longer reachable through `sanitization`, and `onSanitized` reports the sanitizer's verdict without the id map.
- changed - **agnostic/sanitization/svg** - the attribute allowlists are redistributed. `defaultGloballyAllowedAttributeNames` absorbs the 115 geometry, filter-primitive and animation names that were listed element by element, and `defaultAllowedAttributeNamesPerElement` keeps only `href` and `xlink:href`, on the fourteen elements that may carry one — the url-valued names being the ones where which element matters, every reference still read against `referencePolicy`. Nothing an element could carry before is refused now; what changes is that an attribute is kept whatever element carries it, so a `d` on a `<rect>` survives and the renderer ignores it.
- removed - **agnostic/sanitization/svg** - the `maximumElementDepth`, `maximumOutputNodeCount`, `maximumAttributeValueLength` and `maximumSourceCharacters` options, with the `maximum-element-depth-reached`, `maximum-output-node-count-reached` and `attribute-value-too-long` removal reasons. The DOCTYPE internal-subset refusal stays.
- removed - **agnostic/sanitization/svg** - the console warning each `dangerously`-prefixed option used to emit.

## [0.11.0] — 2026-12-04

- added - **agnostic/strings/strip-diacritics** - `stripDiacritics(string, remove = false)` newly exported. Folds an accented letter back to its base form through Unicode decomposition — "é" becomes "e", "ñ" becomes "n" — or, `remove: true`, drops it entirely instead. Case and punctuation untouched either way, same as every other string utility here.
- added - **styles** - a scale of durations on `:root, :host`, seven steps each doubling the one before: `--duration-xxs` at 50ms, `-xs` 100, `-s` 200, `-m` 400, `-l` 800, `-xl` 1600 and `-xxl` 3200. The same xxs–xxl ladder the borders, radii and shadows already use.
- added - **agnostic/time/dates/get-week-thursday** - `getWeekThursday(date)` newly exported. The Thursday of the same Monday-based week as a date, local time — the anchor every ISO-8601 week calculation below reduces to.
- added - **agnostic/time/dates/get-iso-week** - `getIsoWeek(date)` newly exported. A date's ISO-8601 week-numbering year and week number together — the week-year diverging from the calendar year for a handful of days each December/January.
- added - **agnostic/time/dates/get-iso-week-year** - `getIsoWeekYear(date)` newly exported. Just the week-numbering year, skipping the week-number math `getIsoWeek` does for a value nobody asked for.
- added - **agnostic/time/dates/iso-week-to-date** - `isoWeekToDate(isoWeekYear, isoWeekNumber)` newly exported. The Monday that opens a given ISO week — the reverse of `getIsoWeek`, and what a native `<input type="week">`'s value resolves to.
- added - **agnostic/sanitization/svg** - `sanitizeSvg(inputString, options)` newly exported. Turns an untrusted SVG source into DOM nodes safe to adopt into a document it must not reach: the source is parsed inertly as XML, then rebuilt node by node in the SVG namespace, carrying over only allowed elements and attributes. Four things hold whatever the options say — no `script` or `handler` element can be re-admitted, no attribute whose name starts with `on` survives, no `javascript:`, `vbscript:` or `data:text/html` value survives, and every `id` is renamed with its fragment references rewritten to match, so two sanitized drawings on one page cannot collide on `url(#a)`. The rest is policy, safe by default: `referencePolicy` (`local-only`, `allowed-hosts`, `dangerously-unfiltered`) decides what a reference may name, the three allowlists are overridable from the exported `defaultAllowedElementNames`, `defaultGloballyAllowedAttributeNames` and `defaultAllowedAttributeNamesPerElement`, four `dangerously`-prefixed options let SMIL, `foreignObject`, `<style>` and inline `style` back in — each warning on the console — and four limits bound depth, node count, attribute value length and source length. Returns the sanitized root, every removal with its reason, and the name each `id` was given.
- added - **components/Svg** - `Svg` newly exported, under the public class `lm-svg`. Renders an untrusted SVG as live DOM nodes a stylesheet can reach — the drawing is fetched from `url` or read from `source` (markup or an element, serialized and filtered like anything else), run through `sanitizeSvg`, and the nodes it returns are adopted into the component's own root. There is no wrapper: the root **is** the `<svg>`, carrying the sanitized drawing's own attributes and its class merged into `className`, so one element answers both to the theme that paints it and to the `viewBox` the file declared. `sanitization` passes options through, with `generatedIdPrefix` defaulting to the component's id; `onSanitized` reports the sanitizer's full verdict whatever came of it, `onLoaded` fires once the drawing is in the document and `onLoadFailed` on a failed fetch or an unusable source. `source` wins over `url` and needs no request, and a change of either aborts whatever was in flight. Root modifiers `--loading`, `--loaded` and `--failed`. A drawing nothing was said about is decorative — `aria-hidden` and `focusable='false'` — where `ariaLabel` makes it an image with that name, and a drawing that labels itself is left alone.
- added - **components/Icon** - `Icon` newly exported, under the public class `lm-icon`, with `IconRegistry`, `IconRegistryEntry` and `IconResolution` beside it. Renders a named drawing from a registry: `registryUrl` points at a `manifest.json` mapping each name to the files it is published as — a canonical one designed for no size in particular, and any number of files each designed for one — and the paths it holds are resolved against that URL. One request is made per registry, shared by every icon reading it and forgotten on failure rather than cached, so a transient error does not keep a page's icons from ever resolving. Which file is used follows one rule, **a drawing is scaled up and never down**: the largest file at or below `size`, else the canonical one, and only a registry holding neither leaves no way around scaling down — reported through `onResolved` as a `chosenSize` above `requestedSize`. `size` therefore selects a file and never sets a dimension, CSS keeping the rendered box; `size='auto'` reads it from the rendered root through a `ResizeObserver` and follows it, swapping as soon as the box drops below the current file's design size. A manifest that is not an object, or carries no `icons` object, fails the whole registry, where a single unreadable entry is warned about and skipped. Renders no element of its own: `components/Svg` owns the root, with `sanitization`, `ariaLabel`, `compId` and the loading handlers forwarded, and `--resolving`, `--resolved`, `--unknown` and `--failed` modifiers merged ahead of the consumer's `className`.
- changed - **agnostic/time/dates/format-date** - `W`/`WW` (ISO week number) and `GG`/`GGGG` (ISO week-numbering year) join the token grammar.
- changed - **agnostic/time/dates/parse-date** - reads the new week tokens back, resolving a week into a day the same way a literal `Y`/`M`/`D` would — `'{{GGGG}}-W{{WW}}'` reads as that week's Monday. A week number past the year's last one (53, most years' 52) is refused rather than rolled into another, the same way a 31st of February already was.
- changed - **styles** - the eleven `do-*` effects read the scale instead of writing their own numbers: `--do-<name>-delay` is `var(--duration-s)`, the 200ms it already was, and `--do-<name>-duration` is `var(--duration-l)`, **800ms where it was 1s** — the nearest step, so an animation left on its default is now a fifth shorter. Setting the input by hand is unaffected.
- changed - **agnostic/misc/crossenv/types** - `MinimalWindow` carries an optional `DOMParser`, beside the optional `navigator`. An injected window omitting it works as before, until something asks for it.

- fixed - **components/Scrllgngn** - a block whose `onScrolled` appears after the first measuring pass is now handed the last known context at once, where it used to hear nothing until the next scroll — the equality guard having no reason to re-emit while the reader sat still. It bit a callback registered late, typically from a dynamically imported consumer, on a block already inside its display zone.

## [0.10.0] — 2026-11-27

- added - **components/Drawer** - `toggleOnBar`, `false` by default. Set, a click anywhere in the bar toggles too; the toggler stays the only focusable control, and a click on it is not counted twice.
- changed - **components/Drawer** - one bar replaces the opener/closer pair. `openerContent`, `closerContent`, `openerBtnSelector` and `closerBtnSelector` are gone, and with them the runtime marking that branded a descendant of the injected content with `opener-btn` / `closer-btn`. In their place `titleContent` and `togglerContent` fill a `bar` holding a `title` block and a `toggler` — a real `<button type='button'>`, always rendered. The elements `opener`, `closer`, `opener-btn` and `closer-btn` no longer exist; the elements are now `bar`, `title`, `toggler` and `content`, the same in both states, with the root's `opened` / `closed` telling them apart.
- changed - **components/Drawer** - `onOpenerClicked` and `onCloserClicked` are one `onTogglerClicked`, called with the open state as it was, so the direction it is about to take is its negation.
- changed - **components/Disclaimer** - the dismiss toggler is a `<button type='button'>` and is **always rendered**, where it was a `<div>` carrying an `onClick` and only existed when `togglerContent` was given. A disclaimer with no toggler content was undismissable by keyboard and had no element to style; it now has an empty button a stylesheet fills. A consumer passing a `<button>` of its own as `togglerContent` must stop — that would now nest one button inside another.
- changed - **components/Gallery** - the previous, next and pagination controls are `<button type='button'>` where they were `<div>`s carrying an `onClick`, so they are focusable and announced as controls.
- changed - **components/Gallery** - `paginationContent` no longer falls back to the page index. Left out, the button renders empty; the index is already on the element as `data-page`, so a stylesheet reaches it with `content: attr(data-page)` and the component writes nothing.
- changed - **components/Gallery** - `prevButtonContent` and `nextButtonContent` no longer default to the words `prev` and `next`. Left out, the button renders empty and a stylesheet fills it, as everywhere else in the library — the component no longer chooses a word or a language on the consumer's behalf.
- changed - **components/Lightbox** - the control element classes drop their `-btn` suffix: `open`, `close`, `prev` and `next`, where they were `open-btn`, `close-btn`, `prev-btn` and `next-btn`. **The old class names no longer exist.**

## [0.9.0] — 2026-11-26

- changed - **styles** - the display classes lose their prefix: `.none`, `.block`, `.flex`, `.grid`, `.inline`, `.inline-block`, `.inline-flex` and `.inline-grid`, which is the shape position already had with `.absolute`, `.relative`, `.fixed` and `.sticky`. **The `disp-*` names are gone**, with no alias: a consumer writing `disp-flex` now gets no rule at all.
- changed - **styles** - `.hidden` adds `visibility: hidden` to the `opacity: 0` and the `pointer-events` / `user-select` it already carried. The element keeps its box and its place in the flow, as before, but now also leaves the tab order and the accessibility tree — a transparent link was still focusable and still announced. The one thing it costs is a fade on `.hidden` alone, `visibility` not being an animatable property; a fade belongs to the `do-fade` family.

## [0.8.0] — 2026-11-26

- added - **agnostic/strings/join-path** - `joinPath(...segments)` newly exported. Joins path segments with a single `/`, resolving `.` and `..` on the way and collapsing empty segments and repeated slashes. It works on strings alone, with no filesystem knowledge, so it runs in a browser where Node's `path.join` cannot. The result is absolute when the first segment starts with `/`, and a `..` that would climb above an absolute root is ignored rather than escaping it.
- added - **agnostic/strings/looks-like-email** - `looksLikeEmail(candidate)` and the `laxEmailPattern` it reads newly exported. Whether a string has the shape of an address — one `@`, no whitespace, a dot in the domain — and deliberately nothing more: it is there to tell a reader they mistyped, never to decide that an address is valid.
- added - **components/Sequencer** - `reverse` and `defaultReverse` props, the `direction:forward` / `direction:backward` command and the `--reverse` root modifier. The sequence runs down the items instead of up them, playing `itemMap` back to front; `forward` and `backward` name the items, so neither follows the direction the sequence happens to be running in.
- added - **components/Sequencer** - `alternate` prop. The sequence turns round at each end instead of starting over: alone it runs one round trip and comes home, with `loop` the round trips follow one another. **Each end takes two steps**, one for the pass arriving on it and one for the pass leaving it, so a lap stays `totalItems` steps and a round trip is two laps. The direction is the parity of the lap — `--reverse`, `onIsReversedChanged` and `data-lap` all follow it. An alternating sequence starts from `defaultReverse`, `reverse` and `alternate` being mutually exclusive: the types reject the pair, and an untyped caller writing both keeps `reverse` and gets a warning.
- added - **components/Sequencer** - `jump-first`, `jump-last`, `jump-forward-by:<n>` and `jump-backward-by:<n>` commands. The four name items, so they mean the same thing whichever way the sequence runs; the two `*-by` take a plain count, the direction being in the verb.
- added - **components/Sequencer** - `easing` and `reverseEasing` props, typed `SequencerEasing` — an `Ease` name from **agnostic/time/transitions** or a function of one's own. An item's dwell is its slice of the curve read as cumulative progress, so a curve redistributes a lap's time without changing it and `linear` gives every item one tick; `reverseEasing` is read from where a backward pass starts, and absent, that pass replays the forward dwells in reverse order. The clock is one timeout per step instead of an interval, scheduled from when the step became due.
- added - **components/Sequencer** - `onStarted` and `onEnded`, the instants of a lap — its first step arriving, its last step running out of time — where `onIsEndedChanged` is the sequence's state. Plus `onIsReversedChanged`, called once the effective direction changed.
- added - **components/Sequencer** - `--at-first` and `--at-last` root modifiers, on item `0` and on the last item. They name items, so they stay put whatever the direction, and the ends of a pass are `.--at-first:not(.--reverse)` and `.--at-last.--reverse`.
- added - **styles/visibility-triggers** - `activateVisibilityTriggers()` and `deactivateVisibilityTriggers()` newly exported. Watches the document for elements carrying `data-add|remove|toggle-when|once-visible|hidden` and applies those class lists as the element enters or leaves the viewport; `data-animate-on-visibility[-once]` is the shorthand for the `do-*` effect classes, adding `do--play` when visible and `do--init` when hidden.
- added - **agnostic/optim/throttle** - `throttle(fn, delayMs, options?)` newly exported. Wraps `fn` so it runs at most once every `delayMs`; `leading`/`trailing` options (both default `true`) decide whether a burst's first call runs immediately and whether one more call runs at the end with the latest arguments. Carries `cancel()`, `flush()` and `setDelay(delayMs)`.
- added - **agnostic/optim/debounce** - `debounce(fn, delayMs, options?)` newly exported. Wraps `fn` so it only runs once activity has stopped for `delayMs`; `leading` (default `false`) also runs the first call of a burst immediately, without double-running for a lone call. Carries `cancel()`, `flush()` and `setDelay(delayMs)`.
- changed - **components/Sequencer** - the component names two axes: an **item** is a place among the children, a **step** is one beat of the tempo, and `reverse` is what makes them run opposite ways. `totalSteps` is now `totalItems`, `stepMap` is `itemMap`, and the child attributes are `data-items` and `data-last-item`. **The old names no longer do anything.**
- changed - **components/Sequencer** - `onStepChanged` is `onItemChanged`, carrying `{ item, activeItem }`, and `onReachedFirstStep` / `onReachedLastStep` are `onReachedFirstItem` / `onReachedLastItem`. `step` and `defaultStep` keep their names, and hold the count they always held.
- changed - **components/Sequencer** - the published numbers are `data-item`, `data-active-item`, `data-total-items`, `data-tempo`, `data-lap` and `data-step`, each with its `--lm-sequencer-*` custom property. `data-step` is the count that keeps growing across laps, which was `--lm-sequencer-raw-step` and had no attribute; `--lm-sequencer-step` therefore no longer holds the place, which `--lm-sequencer-item` does.
- changed - **components/Sequencer** - `jump-start`, `jump-end` and the sign of `jump-by:<n>` are read on the steps where they used to name the items, so `jump-start` is where playback begins, `jump-end` where it stops — the step that brings an alternating sequence home rather than its far turn — and `jump-by:1` the next item played.
- changed - **components/Sequencer** - `tempo` is documented as counter ticks per minute, and a lap lasts `totalItems` ticks whatever an easing does inside it.
- changed - **components/Sequencer** - a child carries `--did-activate` when it has a turn at a step the lap has already played and `--will-activate` when it has one still to come, where the four modifiers `--is-first` / `--not-first` / `--is-last` / `--not-last` used to say it. Neither has a negation — a child with one turn carries at most one of them, one with several can carry both — and they are read on the steps, so `reverse` swaps them and `first` / `last` are left to the items.
- changed - **components/Sequencer** - `onLooped` fires on a turn as well as on a wrap, both being a lap boundary, and on a sequence that alternates without looping — which emits once, at its turn — where it used to fire only while `loop` was `true`.
- changed - **styles** - no `var()` fallback is left in the sheet: `--fs-current`, `--lh-current-px`, `--ease-out-circ`, `--aside-width` / `--aside-overflow` and the five `--underline-*` inputs are declared on `:root, :host` and read bare, so every name a consumer can set exists in the sheet. `--underline-color` defaults to `var(--text-color)` where it was the literal `black` — the same black today, but an underline now follows the text role.
- changed - **styles** - `--column-asides-width` and `--column-asides-overflow` are replaced by one pair per column size, `--column-<size>-asides-width` and `--column-<size>-asides-overflow`, declared on `:root, :host` and redeclared there at each breakpoint. Setting one now reaches that size alone instead of all seven, and the breakpoint ladder is readable in one place. **The two old names no longer do anything.** `.column-s`, `.column-m` and `.column-l` resolve their widest-stage overflow against the root line height rather than the column's own.
- changed - **styles** - every `do-*` effect declares its seven inputs on `:root, :host` instead of on its own class, so `:root { --do-fade-duration: 400ms }` now reaches `.do-fade`; a value set directly on the element still wins. The nine derived effects resolve `--PRV-do-*` themselves rather than writing `--do-fade-*` / `--do-transform-*`, so each class has one input family of its own. Default values are unchanged.
- changed - **package.json** - dependencies bumped to latest where possible, `@google-cloud/storage` to `^9.0.0`; TypeScript still held at 5.x, the ecosystem isn't ready for 7.x.
- removed - **components/Sequencer** - `--at-start` and `--at-end` root modifiers. They were the only flags whose meaning depended on the tempo running, and what they said is now `--at-first` / `--at-last` with `--reverse`; the start and end of a lap are instants, carried by `onStarted` and `onEnded`.
- removed - **agnostic/optim/throttle-debounce** - `throttle` and `debounce` move to their own folders, see above. The old shape — each call returning `{ returnValue, lastExecutedOn, delayMs, isCached }` — is gone; both now return the wrapped function directly.

## [0.7.0] — 2026-11-23

- changed - **styles** - `--accent-color` defaults to `red` where it was `coral`. `.accent` and anything reading the accent role take the new value.
- changed - **styles** - `--border-color` defaults to `rgb(0, 0, 0, .1)` where it was `grey`. Every `.border-*` utility and the `--border-xxs` … `--border-xxl` shorthands take the new value.
- added - **agnostic/strings/matches-subsequence** - `matchesSubsequence(candidate, query)` newly exported. Whether every character of `query` is found in `candidate`, in order, with anything allowed between them — `sfu` finds `six feet under`.
- added - **agnostic/strings/matches-any-order** - `matchesAnyOrder(candidate, query)` newly exported. Whether every character `query` names is somewhere in `candidate`, order dropped — `drxf` finds anything holding a d, an r, an x and an f.
- fixed - **agnostic/strings/to-alphanum** - Unicode-aware: `[^a-z0-9]` is now `[^\p{L}\p{N}]`, so an accented letter is kept as a letter instead of being stripped alongside the punctuation around it. `toAlphanum('yé-yé')` now returns `'yéyé'`, not `'yy'`.

## [0.6.0] — 2026-11-13

- changed - **components/UIModule** - the `Element` returned by `init` is marked `lm-ui-module__module` on append, and a module's `css` is now wrapped in `.lm-ui-module#<id> > .lm-ui-module__module { … }` instead of the host's selector. **A rule that named the module's own root as a descendant no longer reaches it** — `&` does — and a bare declaration lands on that root rather than on the host the consumer sizes.
- changed - **components/Scrllgngn** - the measurements the component writes for its own stylesheet are spelled `--PRV-*` where they were `--PRIVATE-*`. Internal to the component, never part of its API.
- changed - **agnostic/misc/crossenv/suspect-client** - `BrowserBrandName.ANDROID_WEBVIEW` added, and the `wv` token is read before the `Chrome/` one beside it. **An Android webview now reports `Android WebView` where it reported `Chrome`.** Confirmed against the real user agent of the Le Monde app.
- removed - **components/ShadowRoot** - `injectedStyles`. A `<style>` element in `children` lands in the same tree one node later, so the prop was a second way to do one thing — and lm-html passes a `<style>` through, so hyper-json had no need of a string-shaped entry point either.
- fixed - **package** - the built `*.test.js` and `*.test.d.ts` files no longer ship in the tarball. They were never in the `exports` map, so nothing could import them — only weight.
- fixed - **components/Gallery** - the slots no longer shrink to fit the scroller, so the strip overflows and scrolls as it was measured to.

## [0.5.44] — 2026-11-11

- added - **agnostic/errors/try-catch** - `tryCatch(run)` newly exported. Runs `run` and turns a throw into a value: `Outcome.Either`, carrying the returned value on success and the thrown one on failure. Synchronous only, so an async function's rejection is not caught.
- added - **agnostic/misc/outcome** - `getPayload(outcome, fallback)` and `getError(outcome, fallback)` newly exported. The fallback is required, so a caller wanting the absent case writes `undefined`.
- changed - **agnostic/misc/crossenv/suspect-client** - the engine probes read through `tryCatch`, and the record guard is the shared `agnostic/objects/is-record`. No change to what the module exports.
- added - **agnostic/misc/crossenv/suspect-client** - `suspectClient()` newly exported. Suspects client's OS, rendering engine & browser brand. Returned `Suspicion` carries a `Certainty` level and the evidence behind it. Relies on user agent and vendor specific feature detection. Returns `null` if nothing conclusive found.
- added - **agnostic/misc/crossenv/types** - `MinimalNavigator` (`userAgent`, `vendor`, `maxTouchPoints`). `navigator` added to `MinimalWindow`, optional.
- added - **package** - `README.md` and `CHANGELOG.md` now reach the tarball.
- fixed - **agnostic/misc/crossenv/detect-runtime** - `detectRuntime()` no longer throws where no global `process` is declared. Markers read behind `typeof`, which `?.` cannot replace.
- fixed - **agnostic/misc/crossenv/detect-runtime** - Cloudflare Workers keyed off their documented `navigator.userAgent`, no longer a test any browser satisfied.
- fixed - **agnostic/misc/crossenv/detect-runtime** - AWS Lambda keyed off `AWS_LAMBDA_FUNCTION_NAME`, no longer an undefined global `AWS`.
- changed - **agnostic/misc/crossenv/detect-runtime** - candidates ordered most specific first. **An Electron renderer now returns `ELECTRON`** and Deno `DENO`, where both returned `NODE`.
- changed - **agnostic/misc/crossenv/detect-runtime** - `NODE` requires a version string, so a bundle shimming a bare `process` is not Node.

## [0.5.43] — 2026-11-06

- changed - **agnostic/html/deep-select** - `querySelectorAll` per root instead of a tree walk.
- changed - **agnostic/html/watch-selection** - serial polls, set diffing, and a root to scope them.
- changed - **agnostic/time/dates/read-date** - a weekday scopes to the week a step named, and an offset in weeks names a week too.
- added - **agnostic/html/deep-select, agnostic/html/watch-selection** - tests over a deep shadow tree.

## [0.5.42] — 2026-11-03

- added - **agnostic/time/dates/partial-date** - a date whose parts may be unknown, and what it derives from them.
- changed - **agnostic/time/dates/format-date** - reads a partial date, and drops a group it cannot fill.
- changed - **agnostic/time/dates/read-date** - the year leads, and a date needs no separator.
- changed - **styles** - shadow tokens hold a value, not a declaration.

## [0.5.41] — 2026-11-02

- added - **styles** - the token layer, taken out of lm-link.

## [0.5.40] — 2026-11-01

The commands and visibility rebuild, around a hundred commits, grouped by subject.

- added - **components/utils/commands** - a commands layer: `parse`, `format`, `sendCommands` and `sendCommand`, `useCommands` taking an action table, a private bus instead of `window`, arguments as one comma-separated list, force and send limits, and the surrender ledger. Verbs landed on `Video` (nine), `Lightbox`, `Gallery`, `Sequencer`, `Disclaimer`, `Drawer`, `BeforeAfter` and `ScrollTracker`.
- added - **components/utils/comp-id** - every component takes a `compId`, given or generated, and publishes it on its root. `WithCompId` in its own types file.
- added - **components/utils/visibility, components/utils/intersection** - two concepts split: `useVisibility` settles the intersection over its delays, and visibility triggers send a component's commands. Reached the five remaining senders, the eight send-only components, `Scrllgngn` and `Paginator`.
- added - **components/utils/disclosure** - a withheld subtree neither answers nor sends. `Video` will not play, `Sequencer`'s tempo waits, `Lightbox` will not open under a standing disclaimer.
- added - **agnostic/time/dates/read-date** - a date read the way it is spoken: weekdays reading the way the operator points, counting inside a named period, `after` / `before` / `from` / `of` read right to left, digits, a clock to the millisecond, a half, named days of the year, the ends of a period, and where the week opens left to the caller.
- added - **agnostic/time/dates/parse-date** - a `formatDate` template read backwards.
- added - **agnostic/time/dates/calendar-names** - month and weekday names, read from `Intl` once rather than per call.
- added - **agnostic/time/duration/parse-duration** - a suffixed duration into milliseconds, forgiving spaces and commas, with a month and year option. Suffix vocabulary in `types`.
- added - **agnostic/strings/split-first** - split at the first separator, keep the rest.
- added - **agnostic/arrays/integers-between** - the range util, out of `ListLoader`.
- added - **agnostic/@react/types** - standalone props types beside the wrappers, and `WithClassName`.
- added - **components/Scrllgngn** - `trackScroll` asks for the measurements without a handler.
- changed - **components/ScrollListener** - renamed `ScrollTracker`, with its class, its custom properties and the vocabulary its verbs never had.
- changed - **agnostic/time/dates/infer-date** - renamed `read-date`, `inferDate` becomes `readDate`.
- changed - **components/BeforeAfter** - the separator element becomes the divider.
- changed - **components** - props are flat intersections.
- changed - **components** - the internal state stays warm under control on `BeforeAfter`, `Drawer`, `Disclaimer`, `Input`, `Select` and `Textarea`.
- changed - **components** - starting points, not initial props: `defaultStep` on `Sequencer`, `defaultCurrentTimeMs` plus volume, rate and mute on `Video`, whose hybrid layer stops omitting the six values it holds.
- changed - **components/Video, components/Gallery, components/Sequencer** - a jump clamps, and an absolute one says so.
- changed - **components/Lightbox** - a closed or controlled one stops driving the store, and a sibling is addressed by id.
- changed - **components/Gallery** - position surrender on a horizontal intent.
- changed - **components/Gallery, components/Video** - a local listener is a handle, not an `on…`.
- removed - **components/ListLoader, components/JsonEditor** - out of the library, with their `components/public-classnames` entries.
- removed - **components/utils/viewport-behaviours** - the module is gone, and with it the `behavioursSuspended` prop and the `kind` field. Dropped by `Video`, `Sequencer` and `ScrollListener`.
- removed - **components/Video** - `data-surrendered`, and refs are no longer taken as props.
- fixed - **agnostic/time/duration** - two lint errors the test file kept out of sight.
- fixed - **components/EventListener, components/IntersectionObserver** - a div is not a span.

## [0.5.39] — 2026-10-21

- changed - **agnostic/css/merge-class-names** - out of `components/utils`, with tests. An empty array no longer leaves a blank segment.
- changed - **agnostic/@react/effects/use-state-change-dispatch** - out of `components/utils`, `useChangeDispatch` becomes `useStateChangeDispatch`.
- changed - **agnostic/arrays/integers-between** - out of `ListLoader`, which can now retry a failed page and keeps a button on an empty list.
- changed - **components/Video** - source and track types to `types.ts`, `parseSrcSetSourcesList` to `Video/utils`, read by `Image` too.
- changed - **components/Sequencer** - attributes to `types`, helpers to `utils`, under clearer names.
- changed - **components/Scrllgngn** - a `types.ts`, and its two vocabularies become values. Prop types stay in `index`.
- changed - **components/Lightbox** - the store rewritten around `useState` and `useEffect` instead of `useSyncExternalStore`: `getLightboxesStoreState`, `setLightboxesStoreState`, `watchLightboxesStoreState`, `registerLightboxesStoreMember` and its unregister twin, `getMembersOf`, `openLightbox`, `closeLightbox`, `navigateOpenGroupBy`, members held in the state with a single writer, store types in `types.ts`. Two nouns only, lightbox and group.
- changed - **components/utils/viewport-behaviours** - no more suspension, and the `kind` field is gone, on `Video`, `Sequencer` and `ScrollListener`.
- changed - **components/ListLoader** - no retry outlives the unmount.
- changed - **components** - comments trimmed across `Video`, `Sequencer`, `Subtitles`, `JsonEditor` and `Lightbox`. JSDoc on `Video`'s source and track types.

## [0.5.38] — 2026-09-25

- changed - **components/UIModule** - `css` becomes a single sheet, and the contract says to export rules only.

## [0.5.37] — 2026-09-25

- added - **components/UIModule** - `postInit` can return a teardown function.

## [0.5.36] — 2026-09-25

- changed - **components/Video, components/BeforeAfter, components/Clippable** - thirteen positional handlers become named records.

## [0.5.35] — 2026-09-25

- changed - **components/Gallery, components/Sequencer, components/Scrllgngn, components/ListLoader** - five positional handlers become named records.

## [0.5.34] — 2026-09-25

- changed - **components/UIModule** - `destroy` becomes optional, `postInit` is added, and `update` is finally called.

## [0.5.33] — 2026-09-25

- changed - **components/Gallery** - `padding` renamed `offset`, the geometry table freeing the word.

## [0.5.32] — 2026-09-25

- changed - **components/Gallery** - moves to the scroll-range table.
- removed - **components/GalleryAlt** - gone one version after arriving.

## [0.5.31] — 2026-09-25

- added - **components/GalleryAlt** - a gallery deducing the current page from a table of scroll ranges.
- changed - **components/Sequencer** - children flattened by `Children.toArray`, without opening fragments.

## [0.5.30] — 2026-09-18

- added - **components/Sequencer** - the sequence's numbers as custom properties, and a lap counter.
- fixed - **components/Sequencer** - a jump on a finished sequence really restarts it.

## [0.5.29] — 2026-09-18

- changed - **components/Drawer** - the toggle carries a public class that both the click and the CSS read. `closerContent` and `closerBtnSelector` fall back to the opener, and a selector targets the toggle.

## [0.5.28] — 2026-09-17

No consumer-facing change.

## [0.5.27] — 2026-09-17

- changed - **components/Overlayer** - three public tokens, no sheet of its own, and the private properties are finally read.

## [0.5.26] — 2026-09-17

- added - **components/Clippable** - `copyBtnContent` and `clippedBtnContent`.

## [0.5.25] — 2026-09-17

- added - **components/ScrollListener** - `track` and `untrack`. The inner div disappears.
- added - **components/Sequencer** - `data-last-step` says where the sequence stops.

## [0.5.24] — 2026-09-17

- changed - **components/Sequencer** - fragments are opened, not counted as a step.

## [0.5.23] — 2026-09-17

- added - **components/Sequencer** - conditional triggers, six verbs in `Video`'s family.

## [0.5.22] — 2026-09-17

- changed - **components/Video** - `onFullscreenChange` hands control back to the consumer.

## [0.5.21] — 2026-09-17

- changed - **components/Sequencer** - rewritten in one go: a single file, cloned children, and a `stepMap`.

## [0.5.20] — 2026-09-16

- changed - **components/utils/viewport-behaviours** - `isInstruction` moves to the public entry point, where a consumer can reach it.

## [0.5.19] — 2026-09-16

- changed - **components/Video, components/utils/viewport-behaviours** - the vocabulary and its rule become values. `behavioursSuspended` lets the gate talk to the layer.

## [0.5.18] — 2026-09-16

- changed - **components/Video** - the eight `auto…` props become `whenVisible` and `whenHidden`. `togglePlayOnClick` turns the poster into a play surface.
- changed - **components/utils/viewport-behaviours** - the generic trigger layer, with the observer settings as a record.
- changed - **components/utils** - `parseSourceList`, one reading for `Video` and `Image`. The two media lists leave the component.

## [0.5.17] — 2026-09-16

- added - **components/IntersectionObserver** - `useIntersectionObserver`, the same thing without the div.
- changed - **components/Video** - the `figure` is the root, no more wrapper.

## [0.5.16] — 2026-09-15

- added - **components/Video** - a subtitles button, its state and its two modifiers.
- fixed - **components/Video** - `loop` was pulled out of the props and never put back.

## [0.5.15] — 2026-09-15

- changed - **components/Video** - `timeFormat` moves to `formatDuration`, `formatTime` is removed.
- changed - **agnostic/time/dates/format-date** - day names on `ddd` / `dddd`, `d` / `dd` becoming the number.
- changed - **agnostic/time/duration/format-duration** - frames on `{{f}}` / `{{ff}}`, under the millisecond.

## [0.5.14] — 2026-09-12

- added - **components/Video** - a `timeFormat` prop for both clocks, its tokens delimited by `{{…}}`.

## [0.5.13] — 2026-09-11

- added - **node/process/spawner** - a verbosity option, for probes.

## [0.5.12] — 2026-09-11

- added - **components/Lightbox** - `openOnClick`, opening by clicking the content. All controls rendered, a `navigable` modifier, and the modifier follows the prop name.

## [0.5.11] — 2026-09-11

- changed - **components/Lightbox** - the content no longer moves at all, one box that flips. The opening button exists only if it has content.

## [0.5.10] — 2026-09-11

- changed - **components/Theatre** - renamed `Lightbox`, the vocabulary understood.
- changed - **components/Lightbox** - arrow-key navigation, optional. The content is moved rather than duplicated, and groups share a scene.

## [0.5.9] — 2026-09-11

- fixed - **components/Paginator** - `thresholdOffsetPercent` is bounded, and the observation only runs when the page count changes.
- fixed - **components/Video** - the element is read back after a play attempt, since play is a request.

## [0.5.8] — 2026-09-10

- changed - **components** - the missing internal states surface as root modifiers, and the data attributes come back, since CSS can only reach them that way.
- changed - **components/Video** - the continuous values move to custom properties.
- changed - **components/BeforeAfter** - one unitless ratio property, no percent twin, no attribute.
- changed - **components/ResizeObserver, components/Drawer** - the data attributes duplicating the custom properties are dropped.

## [0.5.7] — 2026-09-10

- added - **agnostic/subtitles** - an SRT parser and timecode reader, out of the component. `Subtitles` is rebuilt on it, with positions as identity.
- added - **components/Video** - the ended state, fed to `Subtitles`, and the observer exposed.
- added - **components** - one shared set of observer props across the components that mount one.
- changed - **components/Video** - the visibility props split into `when` and `once` variants.
- changed - **components/Scrllgngn** - viewport offsets, a threshold relative to the visible zone, and a poll for moves a resize observer cannot see.
- removed - **components/Subtitles** - `children`, which had nothing to wrap.

## [0.5.6] — 2026-09-10

- added - **components/Scrllgngn** - per-block `onScrolled`, a scroll context and its DOM exposure.
- added - **components/Paginator** - the page slot elements are exposed to the parent.

## [0.5.5] — 2026-09-04

- added - **components** - the missing handlers on `Clippable`, `Drawer`, `Gallery`, `Scrllgngn`, `ScrollListener` and `Sequencer`.
- changed - **components/Theatre** - `onToggleClicked` splits into per-source click handlers.

## [0.5.4] — 2026-09-04

- changed - **components/Disclaimer** - `content` becomes `children`, the gated content becomes `sensitiveContent`, and the panel message moves to `undisclosedContent`.
- changed - **components/Image, components/Overlayer** - the image theatre prop is dropped, and the overlay content becomes `children`.

## [0.5.3] — 2026-09-03

- added - **agnostic/time/duration/format-duration** - `formatDuration`, with units read off the template, `getDurationParts` for the numeric breakdown, a `floorSmallestUnit` rather than rounding, and `M` / `Y` as short aliases. Out of `Video`, with tests.
- added - **agnostic/time/dates/format-date** - `getDateParts` returns quantities and `formatDate` does the padding, its token alternation ordered longest first.
- added - **components/Scrllgngn** - the current page id as a data attribute.
- added - **components/utils** - `useChangeDispatch`.
- changed - **components** - flat handlers across `Video`, `BeforeAfter`, `UIModule`, `ScrollListener`, `ListLoader`, `Gallery`, `Paginator`, `Subtitles`, `Sequencer`, `Disclaimer`, `Theatre`, `Clippable` and `Drawer`, with past participle names and `useChangeDispatch` behind the state ones.
- changed - **components/Input, components/Select, components/Textarea** - the controlled variants merge into a single hybrid file.
- changed - **components** - CSS variables expose the px length bare and the raw number under a `-raw` twin, written by hand. `toCssVars`, `toDataAttributes`, `_modifiers` and `_dataAttributes` are dropped.
- changed - **components/Image** - owns the disclaimer state and drives `Disclaimer` controlled.
- fixed - **components/Video** - inverted loud and playing states, a guarded time ratio, the controlled time displayed from the prop, and `onFullscreenChange` fired from the real event.
- fixed - **components/Subtitles** - honours `srtFileContent` when no `src` is given.
- fixed - **agnostic/html/deep-select** - keeps the scheduler as `this` when calling `scheduler.yield`.
- removed - **components/Video, components/Image** - the nested disclaimer gate and everything it gated.

## [0.5.2] — 2026-08-28

- added - **components/ListLoader** - a list loader, split controlled / uncontrolled, with paging, staleness, retries and load buttons.
- fixed - **components/JsonEditor** - the type select did not reflect the current value.

## [0.5.1] — 2026-08-27

- added - **node/files/get-size** - a recursive file and directory size util, with tests, then options for concurrency, `onError`, `signal`, `maxDepth`, symlinks, hardlinks and `sizeOf`, then a `timeoutMs` taking a number or a `Duration`.

## [0.5.0] — 2026-08-25

- added - **agnostic/time/dates/to-french-republican** - a French Republican calendar converter, with types, utils and tests.
- changed - **package.json** - dependencies bumped, `uuid` overridden to `^11`, TypeScript held at 5.x.
- fixed - **node/images** - sharp type imports after the upgrade.
