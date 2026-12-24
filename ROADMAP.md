# Roadmap

The open subjects first, then the longer notes. A section named here in « » and not found below is in the long README this project had until 2026-12-24: `git show d3a067e:README.md`.

## Open subjects

| scope | detail |
| --- | --- |
| triggers | the `when*` family every state owes: only visibility has one today, every other state being reachable through its `on*` handler alone, so answering a component with itself means writing JavaScript. **A project over the whole library** — every component gets its pass on which of its states earn a trigger — and the shape comes first: one `when*` per `on*`, or a single `when` taking `<trigger>:<action>:<...args>`. Then a general `useStateTriggers` beside `useVisibilityTriggers`, what it costs in props, and whether one fires on mount. **Above the pivot since 2026-11-26**: it is worth fixing before the publication rather than after, and 2026-11-27 moved it up to just after the passerelle rows. Detail below. **Added on 2026-12-21: `whenClicked` and its kin** — the triggers fired by a user gesture, the first commands to carry the `user` origin the reduced-motion rules read (anything else counts as `automatic`) |
| accessibilité | the audit of lm-tools' components and lm-link's passerelles: focus order and what a stylesheet can take out of it, the accessibility tree, roles and labels, and the reduced-motion case. The `--lazy-loaded` ruling is the first instance of it — `visibility` is kept there because no CSS property removes an element from the tab order. Late, but above the pivot |
| colors | the two `coral` declarations — `--accent-color` in lm-tools' token layer, and `--lm-overlay-accent-color` duplicating it in lm-link's sheet — are the only real colours left in the generic layer, this phase being pure black and white with reduced opacity allowed for a « light » style. **Moved up on 2026-11-27** to sit with the other colour row, ahead of the demo block |
| hyper-json | **a `shuffle` smart tag**, noted on 2026-12-22 and wanted before lm-link's delivery, so it goes out with the publish below: it takes an `array` or a `nodelist` and returns the same type in a random order, over the `shuffle` already in `agnostic/arrays`. Proposed, not decided: `string` and `text` too, shuffling characters, for parity with `at`; not `record`, whose order carries no meaning, nor `element`, whose children can be shuffled as a nodelist inside it. The need came from cvlf's photo strips, which shuffle in their own script meanwhile |
| hyper-json | **the transformers accept everything they can**, noted on 2026-12-22 and wanted before the lm-tools and lm-link delivery: a smart tag fails only when the operation asked of the incoming type is a contradiction in terms, never because its check was written narrow. A pass over every tag's `mainValueCheck` and `argsValueCheck`. First case: `length`, whose `func` handles `text`, `array`, `element` and `record` while its check lets only `string` and `nodelist` through. `pickrandom` carries the same question in a `[WIP]`, `array` only today, and the types of `shuffle` above are to be settled by this rule |
| publish | **the last step before the deployment, on purpose**: the next publish waits until just before lm-link's first, so lm-link keeps working against a local lm-tools until then. It carries what `CHANGELOG.md`'s `[latest]` has taken on since `0.11.0` went out on 2026-12-04 — `replaceIds`, the sanitizer losing its four limits and its console warnings, `Svg` taking over the id namespacing, and whatever comes in meanwhile. A minor, the removals being breaks for anyone who had set a limit. A plain `npm install` in lm-link undoes the local setup, so it is the publish that makes `SvgLink` real. **The local setup is a link since 2026-12-15**: `lm-link/node_modules/@design-edito/tools` points at `lm-tools/lib`, built with `npm run build:quick`, and `lib/package.json` is a copy of the published 0.11.0 manifest — `build:quick` wipes `lib/`, so the copy is redone after every rebuild. lm-link's css-loader recognizes the linked path as well as the installed one (`a4c1dce`) |
| photo strips | **`InfiniteStrip` and `AutoScroller` exist** since 2026-12-21, in lm-tools (unpublished, under `[latest]`) and in lm-link with their passerelles and sheets — `AutoScroller` under tech. Left: the user's render test of both. `2701-ca-va-la-france` (cvlf) does not move onto them, decided on 2026-12-22: it ships before lm-link's publication, on `v1.glitchy`, and keeps its vanilla strip script. Open on `InfiniteStrip`: a hidden scrollbar leaves a mouse-only or keyboard reader no way to scroll a user-scrollable strip — drag to scroll, or a focusable root with the arrow keys |
| orientation | **`BeforeAfter`'s `mode` becomes `orientation`**, decided on 2026-12-21: across the library `orientation` is the axis (`horizontal` / `vertical`), as on `InfiniteStrip` and `AutoScroller`. A break for consumers, so a changelog line and the lm-link passerelle and sheet with it |
| reduced motion | **the reduced-motion pass beyond the first four**, set on 2026-12-21: `reducedMotionBehavior` (`respect`, `strict`, `always`, `always-strict`, `ignore`) and command origins (`user` / `automatic`) are in `AutoScroller`, `Video`, `Sequencer` and `Gallery`, and lm-link renders everything under a `strict` provider. Left: Scrllgngn's block fades, which come from the lm-link side, and any passerelle stylesheet transition still running under `--reduced-motion`. A `user` command has no source yet — see the `when*` row |
| `[WIP]` | the global pass over the 33 `[WIP]` notes in 21 files: keep, do, or drop each one. Half are in `agnostic/html/hyper-json`, and three of those are a chantier rather than a note — no jsdoc, no tests, the namespaces to remove. Detail below |
| logs | an audit of what the library says out loud. lm-link routes nearly everything through its own logger, so a `console.*` reaching a reader's console from a component is lm-tools talking over it. Most of those lines are not needed at all; the ones that are belong behind something a consumer can silence. **After the lm-link delivery** |
| box-sizing | a check across every component for the same dependency `mf-tools`' `Textarea` turned out to have on the mf-tools/mf-ui side (2026-12-01): its own JS measures height against `box-sizing: border-box`, which a consumer's own reset usually provides but which nothing here forces at the component's own level. Not looked for yet in lm-tools itself, and not urgent |
| security | one critical runtime (`basic-ftp`), high `sharp` and `zod`. Smallest count, widest blast radius |
| commands | the surrender hole on `Lightbox`, deliberately left until after the lm-link delivery: a reader who opens one by hand surrenders nothing on its siblings, so `@another:open` still closes it — the ledger is keyed by `compId` where the state is the group's. The shape decided: one surrender covers the whole group, which means the store carrying each member's `compId`, and a call on whether a member mounting after the surrender is covered too |
| `Lightbox` | a standing disclaimer does not survive group navigation: walking from the open member to a withheld one opens it, the store knowing nothing of disclosure and the read side resolving `isOn` from it without a check. **Decided: a withheld lightbox is not part of its group's display rotation** — `getGroupLightboxes` filters it out, navigation skips it, and `openGroupSize` counts only what a reader can reach. The store learns of disclosure through `registerLightbox`, which is the change the surrender hole above needs too, so they are one pass. This one costs consent, not just a reader's take-over |
| dates | what `readDate` left parked on purpose: the vocabulary is English-only — month and weekday names localise through `Intl`, but `tomorrow`, `next`, `at` and `days` do not, so `demain` reads as `null` and `dans 3 jours` reads as the 3rd of the month — and the role tables were built to become per-locale data, which is the work |
| dates | a range, `from monday to friday`: not an evolution of `readDate` but a sibling over the same fold, and really the period question — so it waits for the partial dates |
| partial dates | the type and its formatter are in (`569848d`, `bcfc5c6`); what is left is resolution — anchor the fields above the known precision from a reference, collapse those below it — and it waits for something that needs to compare or sort two of them. The notion of period is deliberately not coupled to it. EDTF / ISO 8601-2 is the registry answer, and it separates truncation from unspecified digits, where the type here takes the holey form as the main one |
| `agnostic/css` | decide whether the class-name family belongs under `css/` or `html/`. One call for the whole set, and it comes after the switch rather than before |
| `when*` | a command prop beside every callback prop: `when<Signal>` takes commands where `on<Signal>` takes a function. It is what carries the trigger past viewport visibility — a press on `Button`, a write on `Clippable`, an event on `EventListener`, a resize crossing a breakpoint, « when the sequence reaches step 3 » |
| `Video` | the playback bounds, to instruct — the one idea left on the playhead |
| tests | run vitest over `src/components/`, starting from `commands`, `comp-id` and `visibility`, which are pure functions and hooks first |
| coverage | the prioritised backlog of missing tests in `agnostic/` and `node/`, ranked by real usage in the publisher |
| `node/shells/@<vendor>` | raise the CLI wrappers lm-link and the composer each rewrite: `@gcloud`, `@mongodb-atlas`, `@git`, `@npm` |
| `agnostic/git` | two functions to write: the diff from a commit hash, and a commit message from a diff |
| handlers | what the named-payload pass left open on the handler payloads |
| sommeil | four subjects parked on purpose, `Disclaimer`'s missed alignment pass (conditional elements, a `div` as toggler) and `JsonEditor` in controlled mode among them |
| before `1.0.0` | what assumes it breaks: the `timeFormat` default (`mm:ss:ms`), and the `Duration` / `Time` component if the need comes back. The row carried `0.6` as a label; `0.6.0` went out on 2026-11-13 with other breaks, and `1.0.0` — lm-link's publication — is now the only number that promises anything |
| texte | the typographic formatting designed in `marche-du-monde` and never built — quotes, non-breaking spaces, number formatting. Carried over to `agnostic/@lemonde/marche-du-monde/IDEAS.md`, which holds the pipeline, the escape protocol and the one function that existed. First call to take: where the line falls between a language rule and a house rule |

## Où en est la bibliothèque

**Rien de bloquant en attente sur les composants**, et un seul sujet ouvert qui les
traverse : « Les payloads de handlers — ce qui reste ouvert » plus bas. Il ne bloque pas
la première publication de lm-link. Le trou de synchronisation des événements de
`Scrllgngn` est clos, ses deux moitiés traitées le 2026-11-27. La passe
d'alignement, la reprise de `Subtitles`, celle de `Video`, le chantier `Scrllgngn` et
la mise en conformité d'`UIModule` sont faits ; les états internes remontent tous en
modifieurs de classe racine.

**The visibility layer is rebuilt, and the tidying pass with it.**
`components/utils/viewport-behaviours` left the repo rather than being amended, and the
concept came back as three modules — `utils/intersection`, `utils/visibility` and
`utils/disclosure` — all of them shipped: see « Les commandes », « Les déclencheurs » and
« Disclosure » below. The `when*` pattern was the question put to the three components of
a block, and that rebuild answered it; what the name still covers is a trigger other than
viewport visibility, which is a subject of its own and has never been tried.

**What is left here before lm-link's publication is a release.** `0.10.0` is the published
version, and `[latest]` has accumulated since: the ISO-8601 week support, the duration
scale, `stripDiacritics`, and the SVG floor — `agnostic/sanitization/svg`,
`components/Svg` and `components/Icon`. `0.11.0` is the shape that fits, the additions
carrying one behaviour change with them: the `do-*` effects' default duration moved from
1s to 800ms. The `css` / `html` question stays parked, and so does the reading-order
audit.

**A real incompatibility surfaced in `src/styles/`'s composite custom properties,
found from outside** (`dlbbm`, styling `mf-tools`' form fields against a themed
sub-scope). `--border`/`--shadow` and their sized variants freeze their leaf
sub-variables at `:root`, which a theme dropped further down the tree — this library's
own stated model — can never reach back into. See « Composite custom properties freeze
at `:root` » below. Worth a decision before lm-link's publication, since lm-link is the
first consumer to exercise this layer at scale.

The prop types are settled rather than pending: every `Props` is a flat intersection, and
it **stays in `index.tsx`** — moving them to `types.ts` was considered
and dropped, since both files are published entry points and `Scrllgngn/utils.ts` already
reads `PropsBlock` and `PropsPage` from the index. What that leaves is the type-only cycle
between those two files, which is erased at compile time and needs its own call.

Passé ce rangement, lm-tools n'est plus le sujet principal : l'attention va à la première
publication de lm-link, puis à lm-cli. Ce qui arrive ici viendra surtout de là —
**lm-cli doit rapatrier sa logique métier dans `agnostic/` et `node/`**, en ne
gardant que la coquille CLI chez lui. C'est le prochain vrai chantier de ce dépôt,
et il n'ouvrira qu'une fois lm-link publié.

**Withholding a component is the library's business again, and `behavioursSuspended` is
not how.** That prop left before the layer did, and the principle it left behind — the
caller withholds by not passing the props that start something — has been reversed:
`components/utils/disclosure` now carries the notion, every receiver is gated in
`useCommands`, and the four components with an act of their own hold it themselves. See
« Disclosure — what a standing disclaimer withholds » below. What waits in lm-link is a
removal: `contexts/Disclaimer`, the per-passerelle `toUndisclosedProps`, and two
`Omit<…, 'behavioursSuspended'>` that name a prop nothing declares.

**L'harmonisation du motif `when*` n'est plus un sujet à part** : elle était la question
posée aux trois composants d'un bloc, et c'est désormais la reconstruction qui y répond.

**Another one, same shelf: moving every component's prop types into its `types.ts`.**
Today they sit in `index.tsx`, next to the component, and that stays the rule for now.
`Scrllgngn` is the one place where it bites: its `utils.ts` needs `PropsPage` and
`PropsBlock`, so it imports them back from `index.tsx` while `index.tsx` imports its
functions — a type-only cycle, accepted deliberately for this one component. Doing it
properly means moving the prop types of all of them at once and fixing the imports
after, which is a pass of its own.

**Un chantier ouvert aujourd'hui : faire courir les tests sur `src/components/`.**
`npm run tests` ne couvre que `agnostic/` et `node/` — `tests:components` est commenté
dans `package.json` — et la couche des commandes est la première à en souffrir vraiment.
`parseCommand` a des règles d'ordre, des collisions et une dizaine de cas de rejet : c'est
exactement ce qu'un test unitaire tient, et c'est le seul dossier que vitest ne regarde
pas. `splitFirst` n'a eu ses six tests que parce qu'il est sorti dans `agnostic/`, et la
grammaire ne peut pas l'y suivre. À faire plus tard, mais c'est de là que le chantier des
tests de composants doit partir : `commands`, `comp-id`, `visibility`, qui sont des
fonctions pures et des hooks avant d'être des composants.

**An audit is owed on the reading order inside a module.**
A folder named `some-util` exports `someUtil`, and that symbol belongs at the **top** of its
`index.ts`, above the internal helpers it leans on: whoever opens the file meets the subject
before the machinery. `read-date` was put in that order (`142109a`), `parse-date` is not, and
nothing else has been looked at. The pass is to walk `agnostic/` and `node/` module by module
and move the exported symbol up — a reordering and nothing else, no renaming and no splitting,
so it reviews as a diff of moved blocks.

**And on the same shelf, in no hurry at all: what belongs in `agnostic/css` and what
belongs in `agnostic/html`.** `mergeClassNames` moved to `css/merge-class-names`, next
to `clss`, `bem` and `is-valid-css-class-name` — but a class name is an HTML attribute
value, not a CSS construct, and `isValidClassName` proves it: it rejects a leading dot,
so it validates what goes in `class="…"`, never a selector. The whole family may read
better under `html/`. Worth deciding once, for all of them together, rather than moving
one and splitting the set.

## Composite custom properties freeze at `:root`, against this library's own theming model

Found from `dlbbm`, styling `mf-tools`' form fields against a themed sub-scope
(`.theme-neutral`, dropped on `<body>`): `--border` and `--shadow` (`src/styles/`'s
composite shorthands, same for every sized variant, `--border-s` through `--border-xxl`)
are declared exactly once, at `:root`. The `var()` references inside each —
`var(--border-width) var(--border-style) var(--border-color)` — resolve **at that
declaring element**, using whatever the leaf variables are there, and the resulting flat
value is what inherits down the tree. A themed sub-scope overriding only the leaf color
(`--border-color`) on an element further down never reaches back into a composite
already baked above it — only a leaf variable referenced directly re-resolves fresh at
the point of use.

This is not a one-off bug to patch locally: it is a structural contradiction with
`src/styles/`'s own model — a theme is meant to come alive wherever it is dropped, at
any depth, and a composite frozen at `:root` cannot participate in that at all. Every
consumer styling anything under a themed sub-scope has to know to avoid
`var(--border)`/`var(--shadow)` and write the leaf variables out by hand instead, which
defeats the point of shipping composites in the first place.

Not investigated further yet — flagged here, from the consuming side. Worth a decision
before lm-link's publication: either composites get re-declared at every themed
sub-scope to stay correct (duplicating the same formula once per sub-scope, exactly the
maintenance burden composites exist to avoid), or they are dropped in favour of leaf
variables only, or some other mechanism is found.

## Les payloads de handlers — ce qui reste ouvert

**La règle est tenue : les 79 handlers prennent exactement un argument**, nommé dès
qu'ils en portent plusieurs. Les dix-huit qui étaient positionnels sont convertis — cinq
qui portaient deux scalaires (`onPaginationClicked`, `onStepChanged`, `onPageChanged`,
`onPageFetched`, `onPageFetchFailed`), puis les treize qui portaient un contexte d'appel :
les dix de `Video`, `onClicked` et `onDragged` sur `BeforeAfter`, `onCopyClicked` sur
`Clippable`.

Rien ne s'est perdu au passage : `event` et l'élément — `videoElement` sur `Video` —
restent transmis, ils sont là volontairement et un consommateur React s'en sert pour
empêcher un défaut ou piloter la balise. Les dix de `Video` partagent le type
`VideoActionPayload<E, T>`, qui pose `event` et `videoElement` une fois pour toutes.

**Deux questions restent ouvertes, et aucune ne bloque la publication de lm-link.** Le
passage au record les rend visibles là où le positionnel les masquait : écrit
`{ event, isOn, videoElement }` d'un côté et `{ isOn }` de l'autre, l'écart saute aux
yeux.

- **Un handler d'action porte-t-il toujours son événement ?** Une quinzaine ne le font
  pas : `onBackgroundClicked`, `onContentClicked`, `onCloseButtonClicked`,
  `onOpenButtonClicked`, `onDismissClicked`, `onEscapePressed`, les quatre
  `on(Next|Prev)(Button|Arrow)(Clicked|Pressed)`, `onOpenerClicked`, `onCloserClicked`,
  `onPrevClicked`, `onNextClicked`, `onLoadPageClicked`. `onEscapePressed` est le cas le
  plus parlant : une pression de touche qui ne transmet pas son `KeyboardEvent`.
- **Un composant expose-t-il son élément interne ?** Posture bien plus engageante : seul
  `Video` le fait. Les composants d'observation le donnent indirectement — `onResized`
  passe l'entrée qui contient `.target`, `onIntersected` passe `ioEntry` et `observer` —
  mais ni le scroller d'une galerie, ni le contenu d'un tiroir, ni la surcouche d'une
  lightbox ne sont atteignables.

Une note de méthode : le relevé ne se fait pas au `grep`. Les signatures multi-lignes lui
échappent — c'est ainsi qu'`onCopyClicked` a été manqué deux fois — et
`index.controlled.tsx` doit être dans le périmètre au même titre qu'`index.tsx`.

## Les déclencheurs — the `when*` family every state owes

Visibility has `whenVisible` / `whenHidden`; **nothing else does**. Every other state a
component publishes is reachable only through its `on*` handler, so answering a component's
own states means writing JavaScript, where answering its visibility is a prop.

The missing layer is one `when*` per state a component already emits, sending commands the
way the visibility triggers do: `whenAtFirst`, `whenAtLast`, `whenStarted`, `whenEnded`,
`whenLooped` on `Sequencer`, and whatever the equivalent list is on `Video`, `Gallery` and
`Paginator`. It came up on the sequencer's round trip, where `whenEnded: 'jump-by:1'` is
how one would skip a beat that is not wanted — and the only way to do that today is an
`on*` handler calling `sendCommands` by hand.

What has to be settled before anything is written:

- **Which states earn a trigger.** One per `on*` handler is the easy answer and probably
  the wrong one: a trigger on every item change is a command sent on every beat.
- **Where the mapping lives.** `useVisibilityTriggers` is visibility's own; a general
  `useStateTriggers(compId, { whenX: state })` would serve every component, and it is the
  same shape — a settled state turned into commands.
- **What it costs in props.** `Sequencer` already takes some thirty, and a `when*` per
  state is a second name for each of them.
- **Whether a trigger fires on mount**, as the first settled visibility state does.

**It is a project over the whole library, not a `Sequencer` detail** — 2026-11-26. Every
component gets its own pass: which of its states are worth answering with a command, read
one component at a time rather than deduced from a rule. `Video`, `Gallery`, `Paginator`,
`Scrllgngn`, `Drawer`, `Lightbox` and the rest each have an answer of their own, and some
of them have none.

**Two shapes are on the table, and that choice comes before the per-component pass:**

- **One `when*` per `on*`**, a strict mirror of the handler list. Legible and greppable at
  the call site, and it doubles a prop list already thirty long on `Sequencer`.
- **A single `when` prop** taking `<trigger>:<action>:<...args>` — one name per component
  whatever its state count, at the price of a grammar. The command layer already reads
  `verb:arg` (`jump-by:1`, `direction:forward`), so the first segment alone would be the
  trigger and everything after it the command, which is parseable but no longer greppable
  per state. Whether it takes one string, a list of them or a record keyed by trigger is
  part of the same call, and `whenVisible` / `whenHidden` either fold into it or have to be
  explained beside it.

Opened 2026-11-25, widened 2026-11-26, and placed **before** lm-link's publication the
same day: the shape is cheaper to fix now than to change once articles read it.

## A lightbox group is shared state, and both of its gates are per component

Which member of a group is open lives in `Lightbox/store.ts`, not in any component. Every
gate is keyed by `compId`. Two holes come out of that gap, and one change closes both.

**A surrender does not cover the group.** A reader who opens one lightbox by hand
surrenders its `opening` domain, so `@that-one:close` is refused — but `@a-sibling:open`
names a component that surrendered nothing, and opening a sibling closes the one the reader
opened. The gate asks who a command is addressed to, where the question is whose state it
changes. **Decided:** one surrender covers the whole group, which means the store carrying
each member's `compId`.

**A standing disclaimer does not survive group navigation.** Walking from the open member
to one still withheld opens it: `requestGroupNavigation` checks the *caller*'s `isOn`,
`navigateOpenGroupBy` writes `openLightboxId`, and the target resolves
`isOn = isOnProp ?? (storeState.openLightboxId === id)` on the read side with no disclosure
read at all. The two gates that do exist — `requestOpen` and the `defaultIsOn` effect — are
about a component's own act, and navigation is a sibling's write that happens to name it.
Since a lightbox is an overlay, the withheld content is lifted out of whatever the
disclaimer panel was covering in flow. The reachable paths are the rendered prev / next
buttons and `navOnArrowKeys`; not a command, `LIGHTBOX_ACTION_VERBS` being `open` and
`close` only, and `@withheld-one:open` is properly refused twice over.

**Decided: a withheld lightbox is not part of its group's display rotation.**
`getGroupLightboxes` filters it out, so navigation skips it and `openGroupSize` counts only
what a reader can reach — which also hides the arrows when fewer than two remain. The store
therefore learns of disclosure, `registerLightbox` carrying it and re-registering on change,
which is the same shape the surrender fix needs. One pass, not two.

Two calls left, one per hole: whether a member mounting *after* a surrender is covered by
it, and whether accepting a disclaimer while the group is open puts that member back in the
rotation — it would, by re-registration, which is to confirm rather than to assume.

## `Video` — les bornes de lecture, à instruire

Notée telle quelle, à reprendre en discussion : elle n'est pas conçue.

**Des bornes de lecture.** Délimiter une portion de la vidéo hors de laquelle on ne peut
pas lire — la tête de lecture ne va pas avant la borne basse, ne dépasse pas la borne
haute. `timelineBounds` est le nom de travail et il est à trouver : ce qu'on borne n'est
pas la timeline, qui est un contrôle, mais la lecture elle-même. Quelque chose comme
`playableFromMs` / `playableToMs`, ou une paire dans un seul jeton.

Ce que la chose touche, et qui est le vrai travail :

- **`jump-start` et `jump-end` changent de sens**, ou devraient : aller « au début » d'une
  vidéo bornée veut dire la borne basse, pas `0`. Et `jump-to:-1`, qui compte depuis la
  fin, compterait depuis la borne haute. Tout le vocabulaire de saut est concerné.
- **La timeline aussi**, en tant que contrôle : un clic hors bornes, et ce qu'elle affiche
  — la portion jouable, ou toute la vidéo avec ses bords morts.
- **La fin de lecture** arrive à la borne haute, donc `.lm-video--ended` et l'événement
  qui va avec, sans que le média soit terminé. Et `loop` reboucle sur la borne basse.

**The starting timecode is done**, and it is `defaultCurrentTimeMs`, on the controlled
layer where the element lives. It places the playhead once the metadata has landed and
leaves the time to the element, which is exactly what `currentTimeMs` cannot do: that one
hands ownership to the parent and therefore implies a stopped video. Given both, the
default is ignored and the controlled prop wins — the ordinary hybrid rule, no special
case. The seek is one-shot, guarded by a ref, because `load()` re-fires the metadata
event and a second seek would send a playing media back.

**And it does not go down into the subtitles.** `Subtitles` only knows a `timecodeMs`,
pushed to it on every frame: that is a current position, not a start, so the notion has
nothing to do there. A video starting at 4 000 ms pushes `4000` on its first frame and the
cues are in the right place without having asked. A video's `subtitles` must not expose a
`defaultCurrentTimeMs` of its own — the player's start drives theirs, and there is only
one playhead.

## `node/shells/@<vendor>` — un chantier à ouvrir

Deux projets du workspace pilotent des CLI depuis du TypeScript, et refont chacun de son
côté les mêmes enveloppes : `lm-publisher-composer/scripts/` (`gcloud.ts`, 496 lignes,
`atlas.ts`, 227) et `lm-link/scripts/deploy/`. Les deux consomment déjà `spawner`,
`promptContinue` et `styles` d'ici, donc la couche basse est en place — ce qui manque est
l'étage au-dessus, les commandes elles-mêmes.

La forme proposée : un espace de noms par fournisseur, sous `node/shells/`.

- **`@gcloud`** — les dix `ensureXxx` du composer (projet, bucket, compte de service,
  rôle, dépôt d'artefacts, identifiants), plus le rsync, le `-j`, les `Cache-Control` et
  les ACL du déploiement de lm-link.
- **`@mongodb-atlas`** — l'`atlas.ts` du composer : organisation, projet, listes
  d'accès, cluster, utilisateur, hostname.
- **`@git`** et **`@npm`** — l'état de l'arbre, le commit courant, le commit jalon ; le
  registre courant et la publication. Les deux repos en ont chacun leur version.

Deux formes se dégagent déjà et valent d'être écrites avant les enveloppes elles-mêmes :
**`ensure(label, probe, create)`**, la structure commune aux dix `ensureXxx` (lister,
parser, trouver, créer sinon, logger), et un **runner d'étapes** où chaque étape déclare
ce qu'elle laisse derrière elle en cas d'échec ultérieur — la version écrite dans
`lm-link/scripts/deploy/steps.ts` sert de brouillon.

Pas encore remonté par décision : on écrit d'abord chez l'appelant, on récolte quand un
deuxième appelant existe. Les autres candidats, relevés dans lm-link et le composer :
`promptBumpVersion(from, ladder?)`, déjà écrit dans `lm-link/scripts/prompt-bump-version` ;
un sélecteur, valideur et updater de config JSON (`selectConfig`, `readConfig`,
`updateConfig` du composer) ; et `generateFromTemplate`, du composer aussi.

## Les commentaires des composants — ce que l'audit a trouvé

Relevé fait, passe remise à après la publication de lm-link. L'inventaire : 50 fichiers
portant des commentaires, 2 380 lignes, dont 1 938 de JSDoc — la surface publique, hors
sujet ici — et 442 en ligne, réparties en 226 blocs. 167 de ces blocs tiennent en une ou
deux lignes, donc la règle tient ; le travail porte sur les 27 blocs de quatre lignes ou
plus, et sur quatre passages encore en français.

What the pass has to do, in order of how clear-cut it is:

- **Translate four French passages**, all four worth keeping: `Drawer:246` (one bar
  written once serves both states), `Drawer:253` (how `-btn` resolves),
  `Video/index.controlled:268` (why subtitles default to on), `:465` (why neither modifier
  appears when no subtitles are given). The two in `Drawer` go from four or five lines to
  two.
- **Delete commented-out code** in `global.d.ts:2`: four `declare module` lines and a
  `'*.gif'` block, dead. The live `*.module.css` declaration stays.
- **Separate two comments glued into one run** at `Video/index.tsx:223`, and **put a
  section comment back above its subject** at `:235` — « the table is written here rather
  than in a module of its own » sits above `jumpTo` while `useCommands` is further down.
- **Cut rationale that duplicates the written rules**: that same table-in-`index.tsx`
  justification is a `CLAUDE.md` convention, and the « failure modes are not symmetrical »
  paragraph at `Video/index.tsx:223` is in the README's `:force` section at length.
- **Leave what earns its length**: `Video/index.controlled:394` (the click surface, no
  `role`, no `tabIndex`), `Drawer:90` (`useToggleMarking` and its `[WIP]`), `Lightbox:428`
  (nothing here is conditional), `Overlayer:142` (written out in full). Same for the four
  `Fx. dep.` headers that only reach four lines by listing dependencies.

**One decision to take with the pass**, not before: the bare section markers — `// Commands`,
`// Render`, `// State & refs`, `// Class names`, `// User action handlers`. They name what
the next line says, which the rules call noise, but they are consistent across every
component and are what makes a 600-line `Video` scannable. One ruling for the set.

## An always-rendered control with empty content has no accessible name — before lm-link's publication

**« every control a real button, no default words » (commit `0ea49d5`) solved reachability
and said nothing about naming.** A control that always renders regardless of whether its
content prop is given — `Disclaimer`'s toggler, and everything else shaped the same way —
is a real `<button>` a keyboard can reach, which is the half « En sommeil » already checked
for the toggler. But when the content prop is left out, as the convention explicitly
allows, the rendered button carries no text node and no `aria-label` either: a screen
reader announces nothing at all for it, not even "button." Reachable and nameless are two
different bars, and only the first one has been checked anywhere in this library.

The fix is not a default *content* — that would undo the "no default word" decision for
sighted/visual consumers, which stands. It is a second, parallel prop per content prop,
same stem, swapped suffix: `xContent` keeps defaulting to nothing, `xAriaLabel` never does.
Unlike `xContent`, `xAriaLabel` always carries a plain English default — transparent,
always present, since an accessible name that silently depends on whether a consumer
happened to set it is the same hole this entry is about.

**Before lm-link's publication**, because lm-link is the first real consumer of every one
of these controls and inherits the hole as shipped today. Needs the same kind of pass the
`[WIP]` notes got below: find every content prop behind this convention, not just
`Disclaimer`'s toggler, and give each one its `xAriaLabel` twin.

## Les notes `[WIP]` — une passe globale, après la bascule

Trente-trois notes dans vingt et un fichiers, inventoriées le 2026-11-27 et laissées en
place : une note `[WIP]` est une des quatre formes de commentaire autorisées, et elle vaut
mieux posée sur le code qu'elle concerne que rangée dans une liste. Ce qui est owed, c'est
de les relire d'un coup une fois lm-link publié, et de trancher chacune — tenue, faite,
ou périmée.

Ce que l'inventaire a déjà montré :

- **Treize sont dans `agnostic/html/hyper-json`**, soit la moitié. Trois d'entre elles —
  pas de jsdoc, pas de tests, se débarrasser des namespaces — ne sont pas des notes mais
  un chantier, qui n'a de ligne nulle part.
- **Certaines sont périmées** : `misc/assert` parle de « jset or playwright » là où le
  dépôt tourne sous vitest.
- **Certaines ne disent pas la question** : « not sure about this », « not so sure about
  this one », « Frame ? ». Elles gagnent une phrase ou elles partent.
- **Une pointe du travail vivant** : celle d'`IntersectionObserver` renvoie à la famille
  `when*`, qui est au tableau de la racine avant la publication.

## En sommeil

Aucun des trois n'a d'importance à court terme. Ils sont ici pour ne pas être
redécouverts par surprise, pas pour être traités.

- **`Disclaimer`'s alignment pass is half done.** The toggler was the sharp half and it
  landed on 2026-11-26: it is a real `<button type='button'>` rendered unconditionally,
  so a disclaimer with no `togglerContent` is still dismissable by keyboard, where before
  the element did not exist at all and the one that did was a `div` with an `onClick`.

  What is left is the other element: `__content` is still rendered only when
  `undisclosedContent` is given. Same question, lower stakes — a panel with no text is
  not an accessibility hole, only an inconsistency with how every other control in the
  library now behaves.

- **The demo app is gone**, deleted on 2026-11-26 after a year on pause — 46 files under
  `demo/`, its six `package.json` scripts and its eslint exclusion with it. It had drifted
  out of step with the components it was meant to show: `BeforeAfterDemo` still read
  `--{prefix}-ratio-percent` in six places, a property dropped because a ratio has no
  twin, and `SequencerDemo` printed child modifiers that no longer existed. Reviving it
  means `git checkout 10d22be^ -- demo`, and then that drift to pay off.

## Coverage roadmap

Prioritised backlog of missing tests in `agnostic` and `node`, ranked by real usage in the main consumer (`lm-publisher-composer` + its critical `modules/lm-publisher`, an HTTP/API server) crossed with server-side risk. `components` tests are intentionally out of scope for now.

**How to use this list:** work items top-to-bottom, follow the conventions above, and **delete each entry once its `index.test.ts` exists and passes** (`npx vitest run <path>`). Keep the counts as rationale, not as targets. When usage patterns change, re-derive by cross-referencing the consumer's `.ts` imports against modules lacking a colocated `index.test.ts`.

Usage counts below are `.ts` import sites in `lm-publisher-composer` (the number in parentheses is the subset inside `modules/lm-publisher`).

- **P2 — critical server path, higher risk**
  - [ ] `node/process/spawner` — 12. Spawns child processes → correctness + argument escaping/injection surface.
  - [ ] `node/images/transform` — 20 (8). Core image pipeline (sharp); bad output / crash on user-supplied images. Medium effort (buffer fixtures).
  - [ ] `node/images/format` — 15 (6). Format conversion, same family.
- **P3 — storage/deploy backend, large surface, network I/O (needs fakes/mocks)**
  - [ ] `node/cloud-storage/operations/*` — ~5 each. Best entry point: the path-handling logic (traversal/overwrite risk), testable without network.
  - [ ] `node/sftp/*`, `node/ftps/*`, `node/@google-cloud/storage/*` — ~5 each. Remote file ops; expensive to unit-test well.

**Deliberately deprioritised** (low ROI or off the consumer's path, do not add unless usage changes): `agnostic/time/wait` (trivial `setTimeout`), `node/process/prompt-continue` (interactive stdin, CLI-only), `agnostic/misc/logs/styles` (cosmetic ANSI), any `*/types.ts` (types only), and the large `agnostic/html/hyper-json/*` subtree (~90 smart-tags, not imported by the publisher).

**Security modules not currently on the consumer's path** — worth testing for the library's own robustness (defense-in-depth) but lower priority than P1–P2 until the publisher starts importing them: `agnostic/sanitization/html` (XSS), `node/files/is-in-directory` (path traversal), `node/encryption/*`.

### Inventaire détaillé des tests manquants

Cette liste et la « Coverage roadmap » ci-dessus ont été tenues séparément —
l'une par priorité d'usage, l'autre par arborescence. **Elles se recoupent et
restent à réconcilier.**

- [ ] Tests manquants (garder la forme describe('funcName') { it('does something') {} })
  - [ ] agnostic/html/hyper-json -> nécessaire mais trop compliqué/long
  - [ ] agnostic/html/placeholders -> pas nécessaire
  - [ ] agnostic/misc/logs/make-text-block -> Manque JSDOC aussi
  - [ ] agnostic/strings/char-codes
  - [ ] agnostic/strings/matches
  - [ ] agnostic/strings/parse-table
  - [ ] agnostic/strings/to-alphanum
  - [ ] agnostic/strings/trim
  - [ ] agnostic/time/timeout
  - [ ] agnostic/time/transitions
  - [ ] agnostic/time/wait
  - [ ] node/@aws-s3 - oui mais comment (valable aussi pour gcs, ftps & sftp) ?
  - [ ] node/@design-edito - vide
  - [ ] node/@express/@multer
  - [ ] node/@google-cloud
  - [ ] node/cloud-storage
  - [ ] node/encryption
  - [ ] node/files
  - [ ] node/ftps
  - [ ] node/images
  - [ ] node/process
  - [ ] node/sftp

  - Pas utile
  - [ ] agnostic/css/bem -> DEPRECATED
  - [ ] agnostic/css/styles-set -> DEPRECATED
  - [ ] agnostic/errors/register -> pas nécessaire
  - [ ] agnostic/html/sanitization/html -> DEPRECATED
  - [ ] agnostic/misc/assert -> DEPRECATED
  - [ ] agnostic/misc/logs/logger -> presque DEPRECATED
  - [ ] agnostic/misc/logs/styles -> pas nécessaire tout de suite
  - [ ] agnostic/strings/normalize-indent -> pas nécessaire tout de suite, fonction à repenser
  - [ ] agnostic/strings/replace-all -> DEPRECATED

## Fonctions à écrire — diff et messages de commit

Esquisses destinées à `lm-cli`, qui n'a vocation qu'à orchestrer : la logique
métier vit ici, la commande l'appelle.

### Get diff from commit hash

```ts
export type GetDiffOptions = {
  cwd?: string
}

// Pas certain de Array<string> mais c'est peut-être suffisant,
// l'idée c'est d'avoir une liste descriptive des changements successifs sur un fichier (genre le contenu brut de git diff)
export type Diff = Record<string, Array<string>>

// Ou pas async si pas nécessaire
export async function getDiffFrom (
  commitHash: string,
  options: GetDiffOptions = {}
): Promise<Diff> {
  const { cwd } = options
  return {}
}
```

### Generate commit message from diff

```ts
export type GenerateDiffDescriptionOptions = {
  customPromptOrSomething?: string // juste une idée comme ça, sais pas si c'est pertinent
  // Ptet c'est là qu'il faut dire "je veux plutôt un changelog, ou plutôt un message de commit"
}

export async function generateDiffDescription (
  diff: Diff,
  options: GenerateDiffDescriptionOptions = {}): Promise<string> {
  return ''
}
```

## Divers

- [ ] Repenser agnostic/optim/throttle-debounce ?
- [ ] Repenser agnostic/strings/normalize-indent ?
- [ ] Get rid of namespaces in hyper-json ?
- [ ] `components/Paginator/styles.module.css` holds a single `.threshold` rule, for an
      element the component no longer renders — there is no `c('threshold')` left in
      `index.tsx`. Found by lm-link's sheet audit, 2026-11-12.
- [ ] agnostic/misc/logs/styles, se repencher dessus, viser à substituer totalement chalk (styles génériques, bold, red, bgBlue, etc...) + continuer à exporter des "styles nommés" comme actuellement

## `sanitizeSvg`, `Svg` and `Icon` — what is parked

- **CSS is not inspected.** `dangerouslyAllowStyleElement` and
  `dangerouslyAllowStyleAttribute` let it through whole, and a `<style>` inside an inline
  SVG is not scoped to that SVG — it reaches the host document. Doing it properly means
  parsing the CSS, scoping its selectors and filtering `url()` and `@import`.
- **An allowed animation element can write any attribute of its target**, event handlers
  included, and its `attributeName` is not checked against the target's own allowlist. The
  hole is open only under `dangerouslyAllowAnimationElements`.
- **No fidelity corpus.** The tests check structure — what survives, what is removed — and
  nothing checks that a sanitized drawing still looks like the original. Puppeteer is
  already a dependency here.
- **An auto-sized icon loads twice on first paint.** The root belongs to `Svg`, so the
  first element to measure exists only once something has loaded: `Icon` loads the
  canonical file, measures, then swaps. HTTP-cached from then on, and only under `'auto'`.
- **No debounce on the observer.** A slow drag across several published sizes fetches each
  file it crosses, bounded by how many sizes the registry holds.

## Small open points

Brought down from the README on 2026-12-24.

- **The `Duration` / `Time` component, if the need comes back**: one `<span>` per token, so that a sheet can hide the parts it does not want. The separator belongs to the token that follows it, or hiding the milliseconds leaves `00:05:` behind. The clocks render again at every `timeupdate`, so this multiplies what is compared each time.
- **`ResizeObserver` renders at every measure**, writing eight attributes and sixteen properties. If twenty instances show during a window resize, the answer is a throttle or a comparison of values, not a visibility switch.
- **What `readDate` does not read**, set aside rather than refused: the spoken clock (`half past nine`), weeks and quarters (`week 32`, `Q3`), number words past twelve, `mid july`, deadlines (`by friday`). Left out for good: time zones, recurrence, and the holidays of a single country.
