# @design-edito/tools

The shared TypeScript library of *Le Monde*'s editorial design team: utilities that run anywhere, helpers for Node, and React/Preact components. The team's other projects are built on it, [`lm-link`](https://github.com/lm-design-edito/lm-link) first among them.

| folder | |
| --- | --- |
| `src/agnostic/` | pure logic, for the browser and Node: arrays, colors, CSS, dates, hyper-json, sanitization, strings… |
| `src/node/` | Node only: files, images, cloud storage, SFTP and FTPS, encryption, child processes |
| `src/components/` | React components, mostly used under Preact |
| `src/styles/` | a stylesheet of design tokens and utility classes |

Conventions are in [`CLAUDE.md`](./CLAUDE.md), what is left to do in [`ROADMAP.md`](./ROADMAP.md), what changed between versions in [`CHANGELOG.md`](./CHANGELOG.md).

## Use it

```sh
npm install @design-edito/tools
```

There is no single entry point: each module is imported by its path, which is its folder in `src/`.

```tsx
import { clamp } from '@design-edito/tools/agnostic/numbers/clamp'
import { Video } from '@design-edito/tools/components/Video'
import { VIDEO_ACTION_VERBS } from '@design-edito/tools/components/Video/types.js'
```

Only `index` and `types` files can be imported. The documentation of each function and component is its JSDoc, shown by your editor.

## Develop

```sh
npm install
```

| script | |
| --- | --- |
| `npm run check` | typecheck the scripts and everything in `src/` |
| `npm run tests` | run the tests of `agnostic` and `node`; those of the components are disabled for now |
| `npx vitest run <path>` | run the tests of one module |
| `npx eslint <files>` | lint, always without `--fix` |
| `npm run build` | check, test, lint, then build into `lib/` |
| `npm run build:quick` | build into `lib/` and nothing else, for a project that uses this folder directly |

To add a module, create a folder with an `index.ts`, and its `index.test.ts` beside it. It becomes importable at the next publish, with nothing to register.

## Publish

```sh
npm login
npm publish
```

The git tree must be clean. The script builds, asks for the kind of version (patch, minor or major), creates the version commit and its tag, asks for the npm one-time code, and publishes `lib/`. **It then ends with an error on purpose**, to stop npm from publishing the root folder as well.

Before that, review the `[latest]` section of the changelog.

## Concepts

### Tokens and utility classes

`src/styles/` holds a type scale, a spacing scale, durations, column widths, animations, and four color roles: `--bg-color`, `--text-color`, `--accent-color`, `--border-color`. It contains no font and no brand.

- `@design-edito/tools/styles/index.css` is ready to use.
- `@design-edito/tools/styles/index.scss` is the source, for a sheet that wants to `@extend` its classes.

Every property that can be changed is declared on `:root, :host`. Those starting with `--PRV-` are internal. The sheet also takes four animation names for the whole page: `do-fade`, `undo-fade`, `do-transform` and `undo-transform`.

`activateVisibilityTriggers()`, from `styles/visibility-triggers`, adds or removes classes when an element enters or leaves the screen, from attributes such as `data-add-when-visible="my-class"`. `once` in place of `when` acts the first time only.

### Components come without a look

A component ships only the CSS its own code needs. The rest belongs to the project that uses it, which can rely on:

- **a public class** on the root, such as `lm-video`, and one for each part;
- **modifiers** for each state, such as `--play-on` or `--loading`;
- **custom properties and `data-` attributes** for each value it measures.

### Controlled or not, value by value

Each value of a component can be driven by a prop or left to the component. On a `Sequencer`, `play` imposes the state, `defaultPlay` only gives its starting point. The choice is made for each value: control the playback of a `Video` and leave its volume alone.

Handlers named after an action (`onTimelineClicked`) fire before the component reacts. Those named after a state (`onRatioChanged`) fire after, with the new value.

### Commands

Components can act on each other without code between them. Each one has an identity, `compId`, and those that can be driven declare their verbs: `play` and `pause` for `Video`, `open` and `close` for `Drawer`.

```tsx
<Video compId='hero' src='…' />
<Drawer whenVisible='@hero:play' whenHidden={['@hero:pause', 'close']} />
```

A command reads `@target:force:once:verb:arguments`, and only the verb is required.

- **No target** means the component itself.
- **`once`** limits how many times it is sent. `2ce`, `3ce` and so on work too.
- **`force`** acts even after the reader has used the same control. Without it, a video the reader paused by hand is not started again.
- **A duration** can carry its unit: `jump-to:1.2min`. Without one, it is in milliseconds.

A prop always wins over a command. Visibility (`whenVisible`, `whenHidden`) is the only trigger today.

### Disclaimers

Under a `Disclaimer` the reader has not accepted, content loads but nothing starts: no playback, no lightbox, no command, not even with `force`.

### Reduced motion

Components that move by themselves follow the reader's system setting. `reducedMotionBehavior` changes that for one component, `ReducedMotionProvider` for everything under it.

### Dates and durations

One template grammar serves to write and to read. A single token gives the number, a doubled one pads it.

```ts
formatDate(date, '{{DD}}/{{MM}}/{{YYYY}}')
formatDuration(ms, '{{mm}}:{{ss}}')
parseDate('14/03/2026', '{{DD}}/{{MM}}/{{YYYY}}')
readDate('next thursday at 9:20pm')
```

- `formatDuration` splits the time over the units the template names, so nothing is lost: an hour in `{{mm}}:{{ss}}` reads `60:00`.
- `formatDate` also accepts a `PartialDate`, where some parts are unknown. What sits in `[[…]]` disappears when its part is missing.
- `readDate` reads what a person types, in English, and never throws: it returns `null` when it finds no date.

### SVG and icons

`sanitizeSvg` rebuilds an untrusted drawing without anything that could run code. `Svg` renders the result as real elements, which CSS can reach. `Icon` finds a drawing by its name in a registry that the project provides.

### Hyper-json

`agnostic/html/hyper-json` turns HTML tags into data, and lets that data transform itself. It is the format articles are written in: see lm-link's README.
