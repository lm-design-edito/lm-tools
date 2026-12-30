# Roadmap

What is ahead, and nothing else: a finished step is deleted. The longer notes this file held until 2026-12-24 are in git: `git show be35f57:ROADMAP.md`.

## Before lm-link's first publication

In the order of [lm-link's route](https://github.com/lm-design-edito/lm-link/blob/main/ROADMAP.md), which says what comes between these steps.

| # | subject | what to do |
| --- | --- | --- |
| 1 | `Scrllgngn`: late switch to fixed mode | The moment to switch to fixed mode is sometimes detected a little late, which causes a visible jump on screen. |
| 2 | `when*` triggers | Every state a component publishes can send commands, as `whenVisible` does, and so can a reader's gesture (`whenClicked`). First choose the shape: one `when*` per `on*`, or a single `when` taking `<trigger>:<command>`. Then go through the components one by one, not every state deserving a trigger. To settle too: whether one fires on mount, and the number of props it adds (`Sequencer` has about thirty). |
| 3 | Accessibility: names for empty buttons | A button always renders, even without content, and a screen reader then has nothing to say. Give each `xContent` prop a twin, `xAriaLabel`, with an English default. |
| 4 | Accessibility: the audit | Focus order, roles, labels. Known already: content under a `Disclaimer` can still be reached by keyboard, and a user-scrollable `InfiniteStrip` without a scrollbar cannot be scrolled with a mouse or a keyboard. |
| 5 | Accessibility: reduced motion | The components are done. Left on lm-link's side: `Scrllgngn`'s fades, and the transitions still running under `--reduced-motion`. |
| 6 | The accent color | `--accent-color` is `red`, the only real color of a layer meant to be black and white. |
| 7 | `--border` and `--shadow` ignore themes | They are computed once, on `:root`: changing `--border-color` lower in the page does not change `--border`. Redeclare them in each theme, drop them for the simple properties, or find another way. |
| 8 | `UIModule` rendering lm-link components | Perhaps accept a renderer from lm-link, so that a module can return something else than an element. Decided on lm-link's side first. |
| 9 | `BeforeAfter`: `mode` becomes `orientation` | As on `InfiniteStrip` and `AutoScroller`. It breaks existing calls: a line in the changelog. |
| 10 | A `shuffle` smart tag | An `array` or a `nodelist` comes back in a random order, using `agnostic/arrays/shuffle`. To decide: `string` and `text` too, as `at` does. Neither `record` nor `element`. |
| 11 | Smart tags accept every type they can handle | One fails only when the operation makes no sense for the type. Go through every `mainValueCheck` and `argsValueCheck`. Known: `length` can count more types than its check lets in, and `pickrandom` takes only an `array`. |
| 12 | hyper-json: `_action="replace"` empties the value | `mergeNodes` (`hyper-json/utils/index.ts`) drops what came before without adding the new content. Add it, with a test. |
| 13 | Publish | Just before lm-link's deployment, with everything under `[latest]` in the changelog. Until then, `lm-link/node_modules/@design-edito/tools` is a link to `lib/`. `npm run build:quick` empties that folder: afterwards, put back in it the `package.json` of the published `0.11.0`. |

## After

Not in order.

| subject | what to do |
| --- | --- |
| Security | Measured on 2026-10-28: `basic-ftp` critical, `sharp` and `zod` high. Measure again before fixing, versions have moved since. |
| `Lightbox`: a group is shared, its safeguards are not | Two holes, one fix. Moving through a group opens a lightbox still under a disclaimer: decided, it is left out of the group until accepted. A reader who opens one by hand can still have it closed by a command to another: decided, their gesture protects the whole group. The store has to know each member's `compId` and disclosure. To confirm: what happens to a member that arrives later. |
| `Video`: playback limits | Play only a part of a video. Not designed yet: the name, what `jump-start`, `jump-end` and negative jumps mean, what the timeline shows, and when the video counts as ended. |
| Handlers: what they carry | About fifteen action handlers do not pass their event, `onEscapePressed` among them: should they all? And should a component give access to its inner element, as only `Video` does? |
| `Disclaimer`: empty content | `__content` only renders when `undisclosedContent` is given, unlike the other parts. A matter of consistency. |
| `Textarea`: `box-sizing` | Its automatic height assumes `border-box`, which nothing here guarantees. Check the other components too. |
| `ResizeObserver`: too many renders | It renders at each measure. If it shows, compare the values or throttle. |
| `Icon` in automatic size | It loads twice on first display, and at each size crossed while resizing. |
| `sanitizeSvg` | With the `dangerously…` options: the CSS is not inspected and reaches the page, and an animation can write any attribute. No test compares a drawing before and after. |
| Messages in the console | More than fifty calls in `agnostic` and `components`. Remove most, and let a project silence the others. |
| `[WIP]` notes | 39 in 28 files: do, keep or delete each one. |
| hyper-json | It has no tests and little JSDoc, and its namespaces should go. |
| Tests of `components` | None run today. Start with `commands`, `comp-id` and `visibility`, which are mostly plain functions. |
| Tests of `node` and `agnostic` | In order: `process/spawner`, `images/transform`, `images/format`, used by the publisher; the paths in `cloud-storage/operations`; `sftp`, `ftps` and `@google-cloud`. Then, for safety: `sanitization/html`, `files/is-in-directory`, `encryption`. |
| Comments of the components | Shorten the blocks of four lines or more that repeat a written rule, and translate the last two French ones (`Video/index.controlled.tsx`, `images/transform/operations/overlay`). |
| Order inside a module | The exported symbol comes first in its file. Go through `agnostic` and `node`, moving blocks and nothing else. |
| `css` or `html` for class names | Decide once for `clss`, `bem`, `merge-class-names` and `is-valid-css-class-name`. |
| Prop types | Perhaps move them all to `types.ts`. `Scrllgngn` is the one place it hurts, its two files importing types from each other. |
| Logic of lm-cli | Bring it into `agnostic` and `node`, lm-cli keeping only the commands. What moves is decided when that work starts. |
| `node/shells/@<vendor>` | Share the commands lm-link and the composer each write for `gcloud`, MongoDB Atlas, git and npm. Start with two shapes: `ensure(label, probe, create)`, and a runner of steps that say what they leave behind (draft in `lm-link/scripts/deploy/steps.ts`). Other candidates: `promptBumpVersion`, the reading and updating of a JSON config, `generateFromTemplate`. |
| `agnostic/git` | Two functions for lm-cli: the changes since a commit, file by file, and a commit message written from them. |
| `readDate` in other languages | Only months and weekdays are translated. The other words should become data for each language. |
| `readDate`: more forms | A range (`from monday to friday`), which waits for the row below. Set aside: `half past nine`, `week 32`, `Q3`, numbers in words past twelve, `mid july`, `by friday`. Left out for good: time zones, recurrence, holidays of a single country. |
| Partial dates | Turn one into a full date, and compare two. Waits for a real need. |
| Typography | Quotes, non-breaking spaces, numbers. Designed in [`IDEAS.md`](./src/agnostic/@lemonde/marche-du-monde/IDEAS.md). First decide what is a rule of the language and what is a rule of the paper. |
| Before `1.0.0` | Change what would break: `Video`'s default `timeFormat`, which shows milliseconds. |
| A `Duration` or `Time` component | If the need comes back: one `<span>` per part, so that CSS can hide some. Each separator belongs to the part that follows it. |
| `normalizeIndent` and `styles` | Rethink the first. Have the second replace `chalk` completely. |
