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

### Failures are returned, not thrown

A function that can fail for an expected reason (a missing file, a refused connection) returns an `Outcome`, from `agnostic/misc/outcome`. It is either `{ success: true, payload }` or `{ success: false, error }`.

```ts
const uploaded = await uploadFile(stream, 'images/photo.jpg', client)
if (!uploaded.success) return console.error(uploaded.error)
```

TypeScript does not give access to `payload` until `success` has been checked, so a failure cannot be forgotten. Create one with `makeSuccess(payload)` and `makeFailure(error)`. For code that throws, `tryCatch(() => …)`, from `agnostic/errors/try-catch`, turns the exception into an `Outcome`.

A project with many errors can list them once with `agnostic/errors/register`: each code gets a message, and a function that builds its details. lm-publisher's error codes work this way.

### One storage, four backends

`node/cloud-storage/operations` handles files the same way on Google Cloud, S3, FTPS and SFTP: `uploadFile`, `downloadFile`, `listDir`, `moveFile`, `removeDir`… Each one takes the client as a parameter and recognizes its kind. Changing storage means creating another client, not rewriting the code around it.

### Without a browser

Some modules of `agnostic/` need a DOM, hyper-json for one. In Node, give them one first, such as jsdom's: `set(window)`, from `agnostic/misc/crossenv/window`.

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

So a style can follow what a component does without any JavaScript:

```css
.lm-drawer--opened .lm-drawer__content { height: var(--lm-drawer-content-height); }
```

Inside a component, `clss`, from `agnostic/css/clss`, writes these names. It gives the public class and the private one of the CSS module together, so the two never drift apart:

```tsx
const c = clss('lm-drawer', { cssModule: styles })
c(null, { opened: isOpened })     // the root, and its modifier when isOpened is true
c('content')                      // a part: lm-drawer__content
```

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

Three rules decide who wins. **A prop wins over a command**: a `Video` that receives `play` as a prop ignores the `play` and `pause` commands. **The reader wins over a command**, as long as the component stays in the page. **A disclaimer wins over everything**, see below.

A command is sent to a component by its `compId`, wherever it is in the page. If the target does not exist, nothing happens. If it exists but does not know the verb, a warning is written in the console.

### Visibility

Visibility is the only trigger today. Almost every component accepts the same props:

- **`whenVisible` and `whenHidden`** send commands when it enters or leaves the screen.
- **`onVisibilityChanged`** calls a function.
- **`visibilityThreshold` and `visibilityRootMargin`** decide what counts as visible, as in an `IntersectionObserver`.
- **`visibilityOnAfterMs` and `visibilityOffAfterMs`** ask for the change to last before it counts, so that a fast scroll triggers nothing.

A component observes nothing until one of the first three is set. From then on, it carries the `--visible` modifier while it is on screen.

### Disclaimers

Under a `Disclaimer` the reader has not accepted, content loads but nothing starts: no playback, no lightbox, no command, not even with `force`. The components below it do not send commands either.

They learn it from `useDisclosure()`, whatever their depth. When disclaimers are nested, all of them must be accepted.

### Reduced motion

Components that move by themselves follow the reader's system setting: when it asks for less motion, nothing starts on its own, but the reader can still press play. `reducedMotionBehavior` changes that for one component, `ReducedMotionProvider` for everything under it:

| value | |
| --- | --- |
| `respect` | the default: follow the setting, but a prop such as `play` can still start the motion |
| `strict` | follow the setting, and only the reader can start the motion |
| `always`, `always-strict` | the same two, whatever the setting |
| `ignore` | never read the setting |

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

`agnostic/html/hyper-json` turns HTML tags into data. It is the format articles are written in, through lm-link. JSON would do for plain values, but an article also holds HTML, and a journalist can paste it as it is.

```ts
import { parse } from '@design-edito/tools/agnostic/html/hyper-json'

const value = parse([element]).evaluate()
```

**Tags are types.** `<string>`, `<number>`, `<boolean>`, `<null>`, `<array>`, `<record>`, `<element>` and `<nodelist>` say what they contain. `_key` names a value inside a record. Any other tag is ordinary HTML, and stays as it is.

```html
<record>
  <string _key="title">Hello</string>
  <number _key="year">2027</number>
  <array _key="tags"><string>one</string><string>two</string></array>
  <nodelist _key="content"><p>Some <b>HTML</b></p></nodelist>
</record>
```

This gives `{ title: 'Hello', year: 2027, tags: ['one', 'two'], content: NodeList }`.

**Some tags are operations.** An operation transforms what comes before it, inside the same parent. Its own content is its arguments. They run in order, like a chain of calls.

```html
<number>2<add>3</add></number>        <!-- 5 -->
<string>  Hello <trim></trim></string>  <!-- 'Hello' -->
```

**An operation with a `_` at the end is a function**: it is not run, but passed to another one. `<map>` applies it to each item.

```html
<array><number>1</number><number>2</number><map><add_>10</add_></map></array>  <!-- [11, 12] -->
```

**A value can be used again.** `<ref>` copies the value found at a path. A path starting with `/` starts from the root, `..` goes up one level, and a number is a position in an array. Another way is to name a value with `<set>` and read it further down with `<get>`.

```html
<string _key="city">Paris</string>
<ref _key="title">/city</ref>         <!-- 'Paris' -->
```

**Several sources become one.** `parse` takes a list of elements and merges them. Values with the same `_key` are joined: the items of two arrays follow each other, the keys of two records come together. So two texts with the same `_key` are glued one after the other, and neither replaces the other. `_action="prepend"` puts the new content first.

**Two attributes stop the evaluation.** `_preserve` keeps a tag exactly as it is written. `_literal` evaluates its content, then writes the result back as tags, to be read later.

**An error does not always stop everything.** An operation that fails is skipped with a warning in the console, and the value keeps its previous state. A `<ref>` or a `<get>` that finds nothing throws, since there is no value to keep.

Each operation is a folder in `hyper-json/smart-tags/`: `isolated/` for the types, `<ref>` and `<get>`, `coalesced/` for the operations. To add one, write it with `makeSmartTag`, then import it in `tree/index.ts`.
