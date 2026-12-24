# lm-tools — conventions

This file adds to the [workspace's `CLAUDE.md`](../../CLAUDE.md), which applies here in full. The project itself is described in the [`README.md`](./README.md).

Run `npx eslint <files>` before considering a change done.

## Module layout

- **A module is a folder, not a file**: `<some-util>/index.ts`, never `<some-util>.ts`. The folder is kebab-case, the symbol it exports is the same name in camelCase.
- **A leading `@` names one precise thing**, a library, a service or an algorithm: `node/@express`, `node/encryption/@aes-256-gcm`. A bare name is a concept: `agnostic/css`. It also shows the dependency: anything under `@react` costs the consumer React.
- **Only two filenames are public**, `index` and `types`. Nothing else can be imported from outside.
  - **`index.ts`** holds functions, hooks and components.
  - **`types.ts`** holds exported types, and the constants that are vocabulary, such as a list of verbs. Write those as an `as const` array rather than a bare union when a consumer may need the values at runtime.
- **The exported symbol comes first in its file**, above the helpers it uses. A helper added later goes to the bottom.
- **`utils.ts` and `data.ts` are tolerated**, when they are very small and only the `index.ts` beside them uses them. As soon as two folders want the same helper, it gets its own folder.
  - One deliberate exception, not to be fixed: `Image` imports `parseSrcSetSourcesList` from `Video/utils.ts`.
- **A file's length is never a reason to split it.** Code moves out when two consumers share it, or when it is about another subject.
- **No convenience re-exports**: a symbol is imported from the file that owns it. The exception is a component's `Props`, exported from its `index.tsx`.

## JSDoc

The functions here are used from other projects: the tooltip shown by the editor **is** the documentation. Write it for that reader.

- **Document exported symbols only.**
- **Length is for the contract, never for the reasons.** Three lines are usually enough. A grammar the signature cannot show deserves its hundred lines, as on `readDate`. Why the code went this way goes in the commit message.
- **Say why and when**, in one precise sentence. Never repeat what the types say, nor a type inside a tag.
- **Functions**: `@param` and `@returns`, `@template` for each generic, one block per overload even if they repeat each other. For an `Outcome.Either`, `@returns` describes the success and the failure.
- **Types**: `@property` for each field of a complex object, a short `/** … */` above each field of a simple one.
- **Components**: document `Props`, then the component, with `@see {@link Props}`. List the class names a consumer can target under `### CSS elements`, and write custom properties and attributes in full.
- **`@remarks`** for surprising behavior, **`@throws`** when throwing is part of the contract, **`@example`** only when usage is not obvious.

## Changelog

One flat line per change that reaches the published package, without `### Added` headings:

```
- added - **path/to/module** - `symbol` very short description of what matters
```

- **The order** is `added`, `changed`, `removed`, `fixed`. The path is the one a consumer imports.
- **Say what it is, not why**: the symbol, what it does, the shape of what it returns. Match the length of versions `0.5.0` to `0.5.44`.

## Components

They are written with React types but run almost always **under Preact**, which wins when the two disagree. One known difference: Preact restores a controlled field only when something renders again, so a parent that refuses an input without changing its state leaves the typed characters on screen.

### Sections

A component is read in sections, each marked by one `//` line, in this order, and only those it has:

```
// State
// Commands
// State dispatch
// User action handlers
// Rendering
```

A component may add one of its own, such as `// Actuators` in `Lightbox`. A marker is a name, never a sentence.

**The table of commands is written in `index.tsx`**, never in a `commands.ts`: each verb writes the component's own state.

### Naming

- The symbol is the folder's name. It takes a `Component` suffix only to avoid a DOM global: `IntersectionObserverComponent`.
- The controlled variant is prefixed: `ControlledVideo`. The props type is always exported as `Props`, in both files.
- A starting value is `default<Something>`, never `initial…`.
- **Three prefixes are reserved**: `setX` and `setInternalX` for what `useState` returned, `onX` for a prop, `handleX` for an internal handler.

### Handlers

- **One flat `on…` prop per callback**, and one per state, even when there are six. No `stateHandlers {}` bag.
- **A handler takes exactly one argument**, a named record when it carries several values: `onPaginationClicked({ activePos, targetPos })`.
- **An action** (`onTimelineClicked`) fires **before** the component reacts, with the value as it was.
- **A state** (`onRatioChanged`) fires **after**, with the new value, through `useStateChangeDispatch`. It never fires on mount.
- **Both always fire**, whether the value is controlled or not.
- **The past participle is for the component's own events.** A prop that only forwards a native handler keeps its native name: `onChange` on `Input`.

### The exposed component is hybrid

**Each value can be driven by the caller or left to the component, one by one.** An exported `Props` therefore never leaves out a value that can be controlled. If the structure cannot offer one, the JSDoc says so.

- **`index.controlled.tsx` is the controlled layer**, unreachable from outside. Create it when it reads well on its own (`Video`, `BeforeAfter`), and keep a single file when the wrapper is a few lines.
- **The choice is made on reading**, once, where the value is used: `play={play ?? internalPlay}`. Never `setInternalX(prop ?? …)`, which makes two sources of truth. `default<Something>` seeds the state, the controlling prop never does.
- **Writing the internal state is not guarded.** Under a controlling prop it changes nothing visible, and it is ready if the caller lets go.
- **An act is guarded**: scrolling an element (`Gallery`), writing a store shared by several instances (`Lightbox`), running a clock (`Sequencer`). It would contradict the parent.

### Rendering

- **The root class is `c()`**, or `c(null, { … })` when modifiers follow.
- **Each state the component holds is a modifier on the root**: open, loading, empty, controlled, measured… A consumer has no other access to it. A component with internal state and a bare `c()` root is a mistake.
  - Name the state, not its opposite, unless both are styled: `--clipped` alone, but `--play-on` and `--play-off`.
  - A modifier answers yes or no, or names one case among a few. A ratio, a size or a time goes in a custom property and a `data-` attribute.
- **`styles.module.css` holds only what the component's JavaScript needs to work**, such as the geometry it measures. Most are empty. What makes the component look like itself belongs to the consumer, even when nothing works without it, as for `BeforeAfter`.
- Type a component as `FunctionComponent<Props>`, without annotating what the arrow returns. A generic one is a generic arrow returning `ReactNode`.
- An object holding only custom properties is annotated `Record<string, string>`, or `style` refuses it.
- When several values come from one measurement, check that measurement once, not each value.
- **A prop out of bounds** is best corrected *and* reported with a warning. Throwing breaks the page for a detail, and correcting in silence hides the caller's mistake.

### Custom properties and `data-` attributes

- **Write public names in full**, one literal per line: `'--lm-drawer-content-width'`, never built from a prefix. A consumer searches for that exact text.
- **Publish a value both ways** whenever possible: a property feeds `calc()`, an attribute feeds `attr()` and selectors.
- **A length has a `-raw` twin** without its unit, because CSS cannot remove a `px`. A number without a unit needs none, `calc()` can add any: no `-percent`, `-deg` or `-px` variant.
- **Every value from 0 to 1 without a unit ends in `-ratio`**, even when its name already suggests it. Never name a property after a unit it does not carry.
- **What converts a public prop is public too**: `Overlayer` turns `xPercent` and `justify` into values the consumer positions with. What only serves the component's own mechanism is private, as `Scrllgngn`'s geometry is.

## Tests

- `index.test.ts` sits beside the `index.ts` it tests.
- Import `describe`, `it` and `expect` from `vitest` explicitly, `it` and never `test`. Import the module as a consumer would.
- One top-level `describe` per exported symbol, with its exact name, then one per family of behavior.
- An `it` states a behavior: `it('steps back a Gregorian year for dates before the new year')`, not `it('works')`.
- Prefer real values, such as a known historical date, to arbitrary ones.
- `toMatchObject` checks a whole shape at once, `toBe` the one field that matters.
- Cover the edge cases the code really has: limits, branches, roll-overs.
