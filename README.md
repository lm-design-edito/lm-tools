# @design-edito/tools

Shared TypeScript library for the *le-monde* projects: framework-agnostic
utilities, Node-only helpers, and a React/Preact component library.

```
src/agnostic/    pure logic — runs anywhere (time, colors, css, html, random, …)
src/node/        Node-only — files, images, cloud storage, sftp/ftps, encryption
src/components/  React/Preact components, consumed almost exclusively under Preact
src/styles/      the token layer — a stylesheet, published as source and compiled
```

## Scripts

| | |
| --- | --- |
| `npm run check` | typecheck everything under `src` |
| `npm run tests` | vitest over `agnostic` and `node` (component tests are disabled) |
| `npm run build` | build the publishable package |

Coding conventions live in [CLAUDE.md](./CLAUDE.md) and in the root
[`../CLAUDE.md`](../CLAUDE.md).

## `src/styles/` — the token layer

A stylesheet rather than a module. `src/styles/index.scss` holds the vocabulary a page
is built from: a type scale with the line heights made to match it, a spacing scale,
column widths, display and positioning utilities, four colour roles — `--bg-color`,
`--text-color`, `--accent-color`, `--border-color` — with the classes that read them,
and a set of animations. No component and no brand in it: not one font family, and no
literal colour beyond the neutral defaults those four roles start from. Any project
wanting one consistent set of sizes and spacings can take it as it stands.

It ships twice. `@design-edito/tools/styles/index.scss` is the source, which is the
only form that lets a consumer `@extend` one of the utility classes from a sheet of its
own. `@design-edito/tools/styles/index.css` is the compiled result, for a consumer who
would rather not run sass. `@design-edito/tools/styles` resolves to whichever fits —
the `sass` condition picks the source, anything else the compiled file.

The build compiles the `.css` from the `.scss` so the two cannot drift. This is the one
place where a `.scss` is public API: a component's `styles.module.css` is not, since the
`exports` map only ever names `index.js`, `types.js` and what this folder holds. The
folder itself carries no `index.ts` — `./styles` is the stylesheet, and the re-export
generator leaves the whole directory alone — but a module **under** it is published like
any other, which is how `styles/visibility-triggers` below is reached.

**Every value a consumer may set is declared on `:root, :host`, and read with no
fallback.** The declaration is the documentation: a name declared nowhere is not API. A
default that varies with the viewport is redeclared on `:root, :host` inside a media
query — the seven `--column-<size>-asides-width` / `--column-<size>-asides-overflow`
pairs are the longest ladder of that kind. A `var()` fallback is left only for a name
belonging to a layer that may not be loaded. What the sheet resolves for itself is
`--PRV-*`, declared on the element that reads it and never part of the API.

**The sheet takes four global `@keyframes` names** — `do-fade`, `undo-fade`,
`do-transform`, `undo-transform`. Keyframes live in one flat table per document with no
per-element arbitration, so a consumer defining one of those four replaces ours
everywhere it is used, including inside our own components — where a same-named *class*
would merely have competed, rule by rule. Nothing outside the sheet writes these names,
which makes the collision unlikely rather than impossible.

### `styles/visibility-triggers`

`activateVisibilityTriggers()` watches the document for elements carrying a class list
keyed on their own visibility and applies it as they enter or leave the viewport;
`deactivateVisibilityTriggers()` ends the watch. Elements are found by polling, so one
appended later needs no registration, and a page calls the pair once — lm-link does it
from its own `load()`.

Each attribute takes a comma-separated class list. `when-*` applies on every crossing,
`once-*` on the first one only:

| | entering the viewport | leaving it |
| --- | --- | --- |
| every crossing | `data-add-when-visible`, `data-remove-when-visible`, `data-toggle-when-visible` | `data-add-when-hidden`, `data-remove-when-hidden`, `data-toggle-when-hidden` |
| first crossing | `data-add-once-visible`, `data-remove-once-visible`, `data-toggle-once-visible` | `data-add-once-hidden`, `data-remove-once-hidden`, `data-toggle-once-hidden` |

`data-animate-on-visibility` and `data-animate-on-visibility-once` are the shorthand for
the `do-*` effects: the effect class is added with `do--play` when the element is visible
and with `do--init` when it is hidden, which is what replays an animation that a bare
`do-*` class plays once and never again.

---

# Roadmap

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

**What is left here before lm-link's publication is a release.** `0.5.42` is the published
version, and `deepSelect` and `watchSelection` were rewritten after it, so nothing
consumes either. The `css` / `html` question stays parked, and so does the reading-order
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

## Le trou de synchronisation des événements de `Scrllgngn`

Constaté en préparant la fiche `ui-module` de lm-link, et **pas propre à `UIModule` :
il concerne tout consommateur JS des événements de `Scrllgngn`.**

Un module vivant dans un bloc fixe écoute ce que le bloc dispatche via `onScrolled`. Or
`Scrllgngn` fait une passe de mesure dès l'abonnement, sans attendre un scroll : le
contexte vrai est donc émis **une fois**, au montage. Un module chargé par `import()`
naît après. Il rate cette émission, et le garde `contextsAreEqual` empêche toute
ré-émission tant que rien ne bouge.

**La condition exacte : bloc dans sa zone d'affichage au moment où le consommateur
naît, et lecteur immobile.** Le déclencheur le plus probable est un rechargement de page
avec restauration du défilement — Chrome rend la main au milieu du document —, mais un
import lent pendant que le lecteur entre en zone puis s'arrête produit le même état. Tant
que le lecteur défile, la frame suivante redispatche et tout se répare seul : le trou ne
persiste que dans l'immobilité.

Ce n'est **pas** un problème hors zone d'affichage : là, il n'y a rien de vrai à dire —
`indexOfCurrentPageInDisplayZone` vaudrait `-1`, `contiguousDisplayZone` serait vide — et
l'entrée en zone déclenche un dispatch garanti, `lastContexts` n'ayant pas d'entrée pour
le bloc.

**Réglé côté bloc le 2026-11-27** : un effet compare, à chaque rendu, l'identité des
`onScrolled` déclarés à celle du rendu précédent, et rejoue le dernier contexte connu à
celui qui vient d'apparaître. Le contexte rejoué n'est pas réécrit dans `lastContexts`,
sans quoi le garde cesserait de comparer à ce qui a été réellement mesuré.

**L'autre moitié est close sans code, le 2026-11-27.** Elle visait un module qui naît
dans un bloc déjà abonné : le bloc a bien reçu son contexte, mais le consommateur assis
derrière son `onScrolled` n'existait pas encore. Rien n'est dû ici — `Scrllgngn` appelle
la prop qui lui est passée, et ce que le consommateur fait de l'appel lui appartient. Côté
lm-link, c'est déjà réglé : le bus garde le dernier payload par nom d'événement et le
rejoue à l'abonnement, donc un module importé tard est servi dès sa première ligne.

Reste la remarque qui vaut pour qui consomme la bibliothèque sans lm-link : la projection
DOM du contexte — les trois propriétés personnalisées et les cinq attributs `data-` — est
un **état** lisible à tout moment, là où l'événement est un front qui passe une fois. Un
consommateur arrivé en retard a donc de quoi se resynchroniser seul, et `postInit` est le
moment où un module tient un élément attaché pour le faire.

### Ce que la mise en conformité d'`UIModule` a réglé, et ce qu'elle n'a pas réglé

Le contrat `ModuleData` décrivait un cycle de vie que le composant ne tenait qu'à moitié.
C'est fait : `destroy` est optionnel — son oubli faisait échouer la **validation**, donc
un module sans rien à défaire était puni comme un module cassé ; `update` est réellement
appelé, sur changement d'**identité** du record de props, le composant ne sachant rien des
valeurs ; `postInit` a été ajouté, appelé juste après l'`appendChild`, seul moment où le
module tient un élément attaché — `init` travaille sur un nœud détaché, où mesurer une
boîte rend des zéros sans que rien ne lève ; et `init` lit désormais les props courantes
par une ref, au lieu de celles capturées dans la fermeture de l'effet `[src]`.

**`postInit` plutôt qu'un premier `update` d'office** : les deux fermaient le même trou,
mais surcharger `update` lui aurait donné deux sens et obligé chaque module à porter un
drapeau pour les distinguer.

**En hyper-json, `update` ne sera jamais appelé**, les props d'un article étant statiques.
Il a été réparé pour un consommateur React ; ce qui paie pour lm-link, c'est `postInit`.

**The module's CSS no longer reaches the host.** It used to be injected as
`.lm-ui-module#<id> { <moduleCss> }`, so a top-level `&` rule resolved like `:scope` and
landed on the host `<div>` at (1,1,0) — a module could set the geometry of the box the
article had placed, and the article could not take it back. Found during lm-link's
passerelle audit of 2026-11-13 and fixed the same day: the element `init` returns is
marked `lm-ui-module__module` on append, and the injection is scoped to it.

**Structural rather than a filter, and deliberately.** The other route was to parse the
incoming sheet, drop its selectorless declarations — invalid at the top level of a
standalone sheet, so the parser discards them for free — and strip top-level `&` rules.
It closes the same hole, but it turns a pass-through into a filter: anything the running
engine cannot parse disappears from the output, so a rule guarding a feature that browser
lacks is dropped instead of sitting inert, and the result differs between readers.
Scoping keeps the CSS verbatim.

**What it costs.** A module that styled its own root through a descendant selector —
`.title { … }` for a root carrying `title` — stops matching it; `&.title` is the idiom
now. Nothing has shipped against the old shape, lm-link never having been deployed, so
the break is theoretical, but it is a behaviour change for module authors and the next
version number should say so.

## `Icon` — the concept, and where the discussion stands

Opened on 2026-11-27, and the component folder is still the empty `_WIP_Icon`. Nothing
is written yet, on purpose: the roadmap row says a concept is owed before anything is
drawn, and this is it. **Two things block it**, both answered by the CSP test format
drafted in lm-formats — see the workspace roadmap's first row.

### What the API should look like

```tsx
<Icon
  registryRootUrl='https://some-icons-root.com'
  name='left-arrow'
  size={24} />
```

The registry is a flat set of files reachable by convention:
`<root>/<name>.<size>.svg`, so `left-arrow.24.svg`. Every icon is a square and an SVG,
no exception. lm-link hands each `Icon` the root URL, which an article never writes —
it comes from a global `config` rule.

**The size scale, to settle**: 8 `xxs`, 12 `xs`, 16 `s`, 24 `m`, 32 `l`, 48 `xl`,
64 `xxl`. It matches the ladders the library already uses, and `size` should accept both
spellings — `24` and `'m'`.

**The registry's own contract**, which lm-link then relies on: the background is a
`.bg` rectangle spanning the `viewBox`; shapes carry no `stroke`, ever; and a shape wears
one of `.fill-1`, `.fill-2`, `.fill-3` — three colours per icon at most, which is
enough. Whether a plain `background-color` on the `<svg>` could replace the `.bg` rect is
open, but the rect stays for now: a background fills the element box where the rect fills
the `viewBox`, and the two diverge as soon as `preserveAspectRatio` leaves padding.

### The mechanism, and what was argued against

The starting point is new-app's `components/Svg`: `fetch` the file, parse it, render it as
DOM nodes. Four things were argued, and the second and third are the ones that change the
design.

**A manifest rather than a probing walk.** Looking for `left-arrow.24.svg`, then `.32`,
then the bare name is up to seven requests and six 404s per missing icon. One `index.json`
at the registry root — name to available sizes — fetched once turns resolution into a
lookup, and fails loudly on a name that does not exist where a walk ends silently on a
generic.

**Per-size files are an optical feature, not a technical one.** An SVG scales for free, so
a dedicated `.12.svg` only earns its place when the drawing is redesigned small — fewer
details, a thicker bar — and `stroke` being banned removes half of what usually needs
that. So the size-less file is the normal case and `.NN.svg` the exception, which is the
opposite of the first sketch. `size` is then the rendered box, not a file selector.

**Which removes the measuring machinery.** Without `size`, let CSS size it and render the
generic file: no preload-then-swap, no `ResizeObserver` per instance, and no
stretch-but-not-shrink rule to document. That mechanism costs an observer per icon, a
second request on most of them and a visible swap after layout, to choose between two
files that are identical on nearly every icon. A caller who knows the box says so with
`size`.

**A sanitizer, because « we control the source » is not a defence.** Injected markup gets
DOM privileges: `onload=` on a shape, `<foreignObject>`, an `xlink:href="javascript:"`, a
`<use>` pointing elsewhere. One bad deploy or one stale ACL on the bucket and that is
arbitrary script inside every article. So `DOMParser`, a whitelist walk over element and
attribute names — no `on*`, no `href` — and the nodes imported rather than handed to
`dangerouslySetInnerHTML`. Forty testable lines, in the agnostic layer, and while it is
there it can enforce the registry contract: warn on a `stroke`, warn on a shape carrying
none of the three fill classes.

**On performance, one of the three worries is real and it is small.** Fifty inline SVGs of
a few nodes each are nothing beside one editorial page's images. The usual dedupe — a
sprite plus `<use>` — cannot be repainted per instance from outside, so inline duplication
is exactly the price of theming, and it is the right price. The other two go with the
measuring.

### The CSP question, and why it is no longer the blocker

The route is `fetch`, which answers to the host page's `connect-src` — not to CORS, which
is the bucket's own say, and not to `img-src`, which is why images from anywhere always
worked. new-app's `Svg` still carries the workaround: `07d2570`, 2023-06-10, « quick fix
for loading svgs via `data-img:` pattern (cf content security policy) », shipped in
`v0.1.18.0`. A `data:` URI carries the file's text in the URL and is decoded in JS, so
there is no request and no directive to violate — which is why it worked, and why it is
bundling done by hand.

**That origin is reachable today.** Several published formats call
`fetch('https://assets-decodeurs.lemonde.fr/sheets/…')`, and `2407-dec-legislatives`'s
`snippet-full.html` does it from inside a lemonde.fr page. The scrllgngn modules prove
less than it looks — a dynamic `import()` answers to `script-src` — but the sheets calls
are `connect-src`, in production. So the 2023 failure was most likely an older CSP since
relaxed, or a missing `Access-Control-Allow-Origin` on the bucket, which fails a `fetch`
the same way.

So the registry stands, and bundling the set into lm-link — eight kilobytes for twenty
icons, no network, no CSP, no loading state — stays the fallback rather than the
recommendation. What the test format has to come back with: whether an `.svg` under
`assets-decodeurs` can be fetched from a published article, what headers the bucket serves
on it (`access-control-allow-origin`, and `content-type: image/svg+xml` rather than
`application/octet-stream`), and what the console says when it refuses.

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

## Formater un temps — une seule grammaire pour les dates et les durées

Le besoin venait de lm-link : la fiche `video` veut des horloges en `mm:ss`, et le lecteur
les rendait en `mm:ss:ms`, écrit en dur dans `ControlledVideo`.

**Le doublon est supprimé.** `Video` portait sa propre `formatTime` dans
`components/Video/utils.ts`, qui réécrivait la cascade heures → minutes → secondes →
millisecondes **en dur**, sans regarder le gabarit. Elle perdait donc tout ce que le
gabarit ne nommait pas : une vidéo d'une heure et deux minutes affichée en `{{mm}}:{{ss}}`
disait `02:05`. `agnostic/time/duration/format-duration` faisait déjà la bonne chose — et
la faisait depuis le début. `Video` l'appelle maintenant, et `formatTime` n'existe plus.

**Le gabarit décide du découpage**, et c'est la règle qui fait que rien ne se perd :
`unitsInFormat` relève les unités que le gabarit nomme, `getDurationParts` ne découpe la
durée que sur celles-là, chacune prenant sa part entière et passant le reste à la
suivante. Les heures roulent donc à 168 quand la semaine est là et que le jour ne l'est
pas — `'{{w}}w {{h}}h {{s}}s'` rend `2w 77h 1810s` — et `'{{mm}}:{{ss}}'` sur une heure de
vidéo rend `62:05`. Le cas à une seule unité découle de la même règle : `'{{s}}s'` porte
la durée entière.

**La grammaire est commune à `formatDate` et `formatDuration`.** Qui a appris l'une
connaît l'autre : jetons délimités par `{{…}}`, tout le reste littéral, alternation
ordonnée du plus long au plus court, le jeton nu porte le nombre et le jeton doublé le
même nombre padé sur deux chiffres, `ms` sur trois, et un jeton inconnu reste écrit tel
quel — une faute de frappe doit se voir.

**Aucun jeton ne dit plus deux choses selon la fonction.** Il en restait un : `d`/`dd`,
qui rendaient un *nom de jour* côté date (`Thu`, `Thursday`) et un *nombre de jours* côté
durée. C'était le seul endroit des deux fonctions où le même jeton changeait de nature, et
le seul qui violait la règle « doublé = padé ». Les noms de jours sont donc passés en
**`ddd`/`dddd`**, qui calquent les `MMM`/`MMMM` des mois déjà en place, et `d`/`dd` sont le
numéro du jour des deux côtés. `D`/`DD` restent, inchangés : c'est la même valeur sous son
ancienne orthographe, et rien de ce qui les utilisait ne bouge.

Ce qui reste propre à chaque domaine ne se recoupe pas : la date a son méridien, son
suffixe ordinal et son horloge 12 h (`h`/`hh`, contre `H`/`HH` pour la 24 h), la durée a
ses semaines et ses images.

**Les images ont suivi `formatTime` dans `formatDuration`**, en `{{f}}`/`{{ff}}` avec une
option `fps` à 25 — `{{frame}}` a disparu, personne ne l'appelait et `f`/`ff` respecte la
règle du doublement. Une image n'est pas une unité : c'est la part de millisecondes comptée
dans une autre base, donc `f` et `ff` sont rangés **sous `ms`** dans la table des unités et
demander une image fait descendre la cascade jusqu'aux millisecondes sans qu'on ait à
écrire `{{ms}}`. La troncature est volontaire — une image n'est atteinte qu'une fois
écoulée, donc 39 ms à 25 im/s sont l'image `0`.

**La prop est là.** `timeFormat` sur `ControlledVideo`, donc sur `Video` par héritage,
appliquée aux deux horloges. Le défaut reste `'{{mm}}:{{ss}}:{{ms}}'` — c'est ce que le
composant a toujours rendu, et un défaut qui change sous un consommateur est un changement
que personne n'a demandé. Il est discutable : les millisecondes sont ce qu'une salle de
montage veut et presque jamais ce qu'un article veut. À revoir le jour d'une version qui
assume de bouger, pas dans un correctif.

### Le composant à jetons, si le besoin revient

L'autre forme envisagée : un composant `Duration` / `Time` rendant un `<span>` par jeton,
chacun porteur de sa classe, pour qu'une feuille masque les morceaux qu'elle ne veut pas.
Ce qu'il ajoute sur la prop : le choix devient **stylable**, donc conditionnel — les heures
sur large, `mm:ss` sur mobile, sans qu'un article l'ait prévu. Et il servirait ailleurs que
dans `Video` : la démo de lm-link appelle déjà `formatDate` à la main pour composer les
dates de `lm-article-meta`.

La prop n'est pas un détour vers lui, c'en est la première moitié : même formateur, même
vocabulaire de jetons. Il cesse d'être surdimensionné le jour où quelqu'un veut un temps
qui dépend du contexte, ou le jour où `lm-article-meta` réclame le même traitement.

Le détail qui fait tout, si on l'écrit : **le séparateur appartient au jeton qui le suit**.
Masquer `__ms` doit emporter son `:`, sinon on obtient `00:05:` — donc chaque morceau est un
span qui contient son propre séparateur, et non une suite plate de jetons et de
ponctuations. À noter aussi : les horloges se re-rendent à chaque `timeupdate`, donc ce
composant multiplie par six ce qui est diffé à chaque tick.

## Reading a time — `parseDate` and `readDate` are both in

**`parseDate` is written**: `agnostic/time/dates/parse-date`, the exact mirror of
`formatDate` — the same token grammar, read backwards. `parseDate(raw, format,
locale = 'en', { reference })` gives a `Date` or `null`. The token table is a
`satisfies Record<DateToken, TokenReader>` and the `{{…}}` alternation is built from its
keys, so a token added to `format-date` stops compiling here until it is read too. Commits
`fc79ef0` and `edb400c`.

Three decisions are settled there, and they hold for `readDate` as well:

- **What the template does not name comes from the reference date**, except the parts finer
  than the finest one it does name, which take their minimum (0, or 1 for month and day). A
  year alone is therefore the first instant of that year, a time alone is that time today,
  and a template naming no part of a date reads as `null`.
- **Reading is lenient about what writing had to settle** — case ignored, a bare token
  accepting the padded form, any run of whitespace — and **strict about what is not an
  instant**: a part out of range, a 31st of February, a part named twice that contradicts
  itself, an hour daylight saving skips. All of it reads as `null`; nothing throws.
- A two-digit year takes the `strptime` pivot (69–99 → 1969+), and a 12-hour clock with no
  meridiem reads as the morning.

`monthNames` and `weekdayNames` were private to `format-date/parts.ts` and both modules want
them, so they moved to `dates/calendar-names`.

### `readDate` — what is decided, and what is left to do

The need is a publication date typed by hand into a field that wants
`YYYY-MM-DD HH:MM`: one wants to write `next thursday at 9:20pm`, `in 3 days, at midnight`,
`yesterday`. It would go in `agnostic/time/dates/read-date`, as `readDate(raw,
locale = 'en', { reference })` → `Date | null` — the same shape as `parseDate`, minus the
template. **It is written**, commit `5339b1e`, in three stages: a lexer down to atoms, a
fold into ops, and one application onto a cursor started from the reference.

It was `inferDate`, in `agnostic/time/dates/infer-date`, for as long as it was being
written — the commits up to `45e4ed2` carry that name, which is where to look for the
history. It was renamed the day before it first shipped, nothing having been published
under the old one: `read` is the verb this section and the JSDoc had been using all along,
where `infer` named the one thing the function shares with `parseDate` — filling in the
parts the string never mentions — rather than the thing that tells them apart.

**One rule was settled while writing it, and it is the one to remember: naming a day gives
that day at midnight, offsetting by a duration keeps the time of day.** So `tomorrow` is
tomorrow at 00:00 and `next december` is the 1st at 00:00, while `in 3 days` is this same
hour three days out — which is what gives `in 3 days, at midnight` something to add. It
falls out of the op model: every op carries the finest part it names, an offset names none,
and the truncation at the end only reaches below the finest part named. GNU `date` draws the
same line between a relative item and a day-of-week one.

**The strategy is token by token**, and the roles are the grammar: the token table is data,
and the engine does not move when a row is added to it.

| Role | Tokens | What it does |
|---|---|---|
| value | `tomorrow`, `december`, `thursday`, `6th`, `2019`, `9:20pm`, `noon`, `3`, `two`, `days` | names fields (`december` → M=12), or a quantity, or a unit |
| orientation | `in`, `next`, `last`, `this`, `ago`, `from now` | gives a value a sign and a mode — shift or seek |
| qualifier | `at`, `on`, `of` | says what the next value is: `at 9` is an hour, `on 9` a day |
| filler | `the`, `a`, `,`, `and` | dropped, except `a` before a unit, where it is the quantity 1 |

The fold carries **two pieces of state only** — a pending orientation and a pending
qualifier — and walks left to right. An orientation can arrive before its value (`in 3
days`, `next thursday`) or after it (`3 days ago`, `3 days from now`), so a quantity+unit
pair waits for a sign on either side and is refused if none comes: a bare `3 days` is not a
date. An orientation on a field-setter is a seek (`next december`); on a unit it is a
calendar step (`next week`). Every op records the finest field it touches, and that is what
feeds the consolidation `parseDate` already has.

**A seek never lands back on where it started.** That is the rule lifting the three
ambiguities: in October 2026 `last december` is December 2025 and `next december` is
December 2026; asked on a Thursday, `next thursday` is seven days out. A bare `december`,
with no orientation, simply sets the month in the reference year — nothing asked for a seek.

The taxonomy to recognise, and what is out of scope for a v1:

| Family | Operation | Examples |
|---|---|---|
| Day anchor | set, or shift ±1 day | `today`, `yesterday`, `tomorrow` |
| Offset | shift by a `Duration` | `in 3 days`, `two weeks ago`, `in half an hour` |
| Calendar step | shift by one calendar unit | `next week`, `last month`, `next year` |
| Seek | shift until a field matches | `next thursday`, `last friday`, `last december` |
| Month & year | set M, Y | `december`, `in december`, `dec 2019`, `in 2019` |
| Calendar date | set D, M, Y | `6 january`, `january 6th 2019`, `the 6th` |
| Clock time | set H, m | `9:20pm`, `21:20`, `9pm`, `at 9` |
| Named time | set H, m | `midnight`, `midday`, `noon`, `morning`, `evening`, `night`, `tonight` |
| Compound | fold several ops, in order | `next thursday at 9:20pm`, `in 3 days, at midnight`, `tomorrow morning` |
| Out of v1 | — | `Q3`, `week 32`, `from monday to friday`, `demain` |

**The named times are arbitrary, and owned as such**: `morning` 08:00, `evening` / `night` /
`tonight` 20:00, `midnight` 00:00, `midday` / `noon` 12:00. `tonight` carries two things —
today, *and* 20:00 — which the role table takes without a special case. `the day after
tomorrow` is not in: we do not go that far.

**Lenient means five precise things.** Runs of whitespace and punctuation are separators and
are dropped, so `in 3 days, at midnight` and `in  3 days — at midnight` tokenize alike; a
token no table knows is skipped rather than fatal, which is what makes `please publish this
tomorrow at 9pm` work; nothing is positional, `9pm next thursday` and `next thursday at 9pm`
land on the same instant; when two ops set the same field, **the later one wins**; and
`null` is reserved for the case where no token named a date at all. The compound shapes that
must survive the split — `9:20pm`, `21:20`, `6th` — are recognised before it, not after.

Two reuses fall out on their own: the month and weekday tokens come from `calendar-names`,
so `readDate('en décembre', 'fr')` works without a second table, and the unit tokens come
from `Duration`'s own suffixes, so `in 3 d` and `in 3 days` are one row each.

The out-of-v1 rows are reachable from this shape, which is the real argument for it:
`christmas` and `easter` are only more `value` tokens, `the last friday of july` is a seek
joined by `of` to a period — the grammar already has `of` —, and `week 32` and `Q3` want a
period that is not a Y/M/D field. Only `end of the month` wants a genuinely new op:
collapsing to the **end** of the named precision rather than to its start.

**A second pass went in** (commit after `5339b1e`), and it was mostly about silent wrong
answers rather than missing features. `21h30` used to read as the 30th of the month, because
the lexer split it into `21`, `h` and `30` and `h` is the hours unit — so the compact clock
is now a lexer row of its own: `9h`, `9h30`, `9h30min`, `9h30min20sec`. A bare `9h` is the
only ambiguous one and the fold settles it on the sign in front: `in 9h` is nine hours,
`at 9h` and `9h` are nine o'clock. `at 9 h` reads as nine o'clock too, since a qualifier
has already said what the number is and the unit behind it is noise.

**A sign now carries across the string instead of being consumed once.** `in 2 days and
3 hours` used to read as *in 2 days* with the hours dropped on the floor. A prefix sign
(`in`, `plus`, `minus`, `+`, `-`) arms everything after it, a postfix one (`ago`, `later`,
`from`, `hence`) reaches back over every quantity read before it, so `2 days and 3 hours
ago` is both too. `+` and `-` are atoms the lexer keeps, where all other punctuation is a
separator.

**A direction now moves the day a time of day belongs to** — `last night` is yesterday at
20:00 rather than today's, `next morning` is tomorrow's — and `afternoon` joined the named
times at 14:00, by the same arbitrary convention as the rest.

**`readDate` never refuses over a token it does not know, and that is decided.** The
alternative — returning `null` when a digit or a unit was dropped — was weighed and turned
down: being lax is the point, and the cases that argued for it were coverage gaps, not a
reason to fail. What it does instead is hand the pieces it could not use to an `onIgnored`
callback, with the answer unchanged, so a prompt can say « ignored: quarter » in its own
voice through the `styles` registry. The library prints nothing itself. The shape that still
needs the warning is `the 3rd quarter`, read as the 3rd: an unknown word changing the meaning
of a number that *was* read.

**The tests carry a corpus**, one line per string, next to the behaviour-named ones. The
rules are stated by the latter; coverage is stated by the former, which is what catches a
`9h30` turning into the 30th when the lexer is touched — see the last paragraph of this
section for what the file holds now.

**A third pass turned `after`, `before`, `from` and `of` into operators read right to
left** (`c6487f8`, `89fd03e`, `5faac57`). What follows the operator places the date and what
precedes it is applied to that, so the left-hand phrase is set aside and replayed once the
right-hand side has resolved: `2 days after next friday` finds the Friday first, and `the
1st of next month` moves the month before writing the day — which is where a day the month
has not got is clamped to its last rather than rolling over (`the 31st of next month` asked
in January is February's end, not March 3rd). Ordinal words came in with it, and `second` is
told from the time unit by whether a quantity precedes it. The week a weekday scopes to when
a date has already been placed opens on Monday, and `weekStartsOn` says otherwise —
`Intl.Locale.prototype.getWeekInfo` carries it per locale but TypeScript ships no
declaration and Node has not implemented it, so an argument says it out loud instead.

**And what `of` names is a period, which its left-hand side counts inside.** `the last
friday of july` is the 31st and `the second friday of july` the 10th, where a plain backward
seek walks out of July altogether. An op now receives the scope it is being resolved in, the
period is collapsed before the left-hand side acts, and the second pass only truncates as
deep as that side itself named — otherwise `2 days after july` came back to July 1st. A bare
`day` names either end of the period (`the last day of july`), and a weekday in front of an
operator reads the way the operator points, so `the friday before the 20th` looks back from
the 20th. `the day after tomorrow` and `the day before yesterday` fell out for free.

**A fourth pass put in the named days of the year and the ends of a period** (`f63c1d4`).
`christmas`, `new year`, `halloween`, `all saints`, `all souls`, `valentine's day`,
`epiphany`, `april fools`, `may day`, `bastille day`, `armistice day`, `boxing day`, and
`easter` with `palm sunday`, `good friday`, `easter monday`, `ascension` and `pentecost`
hanging off an anonymous Gregorian computus — the one date in the tables that is computed
rather than looked up. One of them alone is the next occurrence, today included, where
`this` stays in the reference year and `next` and `last` step one. A phrase of two words is
matched before a single one so that `may day` is not May, a trailing `day` is absorbed, and
the lexer drops the possessive `s` so that `new year's eve` is three words. An `eve` is the
evening before — the day before at 20:00, which is what puts `new year's eve` on December
31st. They are days like any other, so the whole vocabulary composes with them: `the friday
before christmas`, `christmas + one week, on monday`, `2 days after easter`, `the end of
easter month`.

`end`, `beginning` and `start` name the edges of a period in a word — `the end of july`,
`the beginning of next month` — on the mechanism `the last day of july` had already built.
Two things had to move for it: a calendar step now declares the period it names without
collapsing to it, so that `the end of next month` has a month to work in, and a unit no
number reached names the period the cursor already sits in (`the end of the month`, `the end
of this year`). A clock named anywhere in the string now survives a period seek, where it
used to be overwritten — `the end of the month at 6pm` keeps its hour. `week` is not a
Y/M/D field, so `the end of the week` hands `week` to `onIgnored` and answers as if it had
not been said. And `weekend` reads as its Saturday, which makes every weekday rule hold of
`this weekend`, `next weekend` and `the last weekend of july` without a line of its own.

**A fifth pass read the forms a machine or a form field writes** (`efb75d9`). A date in
digits is now taken in three parts with `-`, `/` or `.` between them: a four-digit head was
a year and the order the one it opened, anything else read day first, and a two-digit year
takes the `strptime` pivot. That order rule has since been replaced — see the sixth pass
below.
**The American month-first order is deliberately not read**: the same string means two
different days, and the locale could not settle it either — the module reads a locale for
names, not for digit order, so inferring the order from a tag nobody set deliberately
would be worse than refusing. `03/14/2026` is therefore impossible as a day-first date and
reaches `onIgnored` whole rather than being quietly re-read. Two parts work too: `2026-03`
and `3/2026` are a month, `14/03` a day of this year's March. If the US order is ever
needed it should be an explicit option, not a guess.

A clock now reads down to the millisecond (`09:20:05.123`, and `,12` padded to the right),
which put a sixth step on the precision scale, so a whole ISO instant goes through with its
`T` — counted as noise rather than reported. Its zone does not: a `Date` holds no zone of
its own and the whole `dates` family is wall-clock, so `Z` and `+02:00` are recognised **in
order to be reported**, which is what stopped `+02:00` from landing as two o'clock. A
decimal is a quantity (`in 1.5 hours`), a fraction with no unit of its own is counted in the
one before it (`in an hour and a half`) while a whole number never is, and `same time` names
the reference's own clock so that it survives the midnight a named day imposes — `same time
tomorrow`, `this time next week`. `veterans day` came out of the table in the same pass:
Armistice Day and Remembrance Day already name the 11th of November, and a holiday of one
country alone does not belong in a table that reads as international.

**A sixth pass made the year lead, and took in the forms with no separator at all**
(`7dfa6f9`). `20260314`, `14032026` and `260314` are read now, and the order of a
three-part date answers to one rule whatever its shape: **the year comes first, and the
width of a part is the only thing that can say otherwise.** Four digits is a year wherever
it sits, one digit never is — a year is written `04`, not `4` —, and two digits at both
ends leaves the year leading. `26-3-4` and `4-3-26` are therefore the same day, the 4th of
March 2026, read from opposite ends. A reading that is not a date gives way to the other
order, which is what tells `14032026` from `20260314` and keeps the American order
unreadable: `03/14/2026` names a month of 14 either way and is reported whole.

**One form changed meaning: `14/03/26` is now the 26th of March 2014**, where it used to
be the 14th of March 2026. That is the cost of a rule that holds without consulting a
locale — two digits at both ends is a coin flip, and a rule that answers it has to answer
it the same way everywhere. By the same arithmetic `140326` is 2014-03-26, so `DDMMYY` is
not a shape the module knows: eight digits cut two ways and six only one. A unit behind a
run of digits still wins before any of this, `in 260314 days` being an offset.

**The two-part shapes keep the reading they had**, and are the one place the year does not
lead: `2026-03` and `3/2026` are a month, `14/03` the 14th of this year's March. Applied
there, the rule would have made `14/03` March 2014 and left no two-part form naming a day
at all — a worse trade than the inconsistency, which is small and goes in the direction of
what a human types.

**Where the weight sits.** 14.4 kB minified, 4.9 kB gzipped, of which the token tables are
1.5 kB / 0.65 kB and `Duration` 1.8 kB / 0.48 kB. A call is 7.5 to 11 µs depending on the
string, and the fifth pass costs about 8 % over the fourth — the bigger lexer alternation —
measured A/B in one run. The absolute figure moves with the machine and is not comparable
from one session to the next.

**The vocabulary is considered complete**, and what is left out is left out on purpose:

| Form | Why not |
|---|---|
| `nine o'clock`, `half past nine`, `quarter to five` | the spoken clock: number words as hours, then a `past`/`to` operator. Set aside — a date field is typed, not spoken |
| `the end of the week`, `the week of the 6th` | a period that is not a Y/M/D field: a week scope through `truncate` and `periodEnd`, which `weekStartsOn` would then reach. Set aside; `week` is reported |
| `week 32`, `Q3`, `the 3rd quarter` | the same, one step further out. `the 3rd quarter` reads as the 3rd and reports `quarter` |
| `in twenty days`, `twenty-first` | number words past twelve. Digits cover it (`in 20 days`); `twenty-first` reads as the 1st |
| `mid july`, `early march`, `late july` | the edge op with a middle, and a modifier taking its period on the right rather than after `of` |
| `thanksgiving`, `veterans day`, `independence day` | holidays of one country. Out by the same rule that keeps `christmas` in |
| `ramadan`, `diwali`, `lunar new year` | a calendar each, not a table row. Note that `lunar new year` reads as `new year` today, which is an argument for blocking the phrase |
| `this monday` as the current week's | a period-scoped seek word. English usage is split, so it is a decision before it is code |
| `by friday`, `before 9pm` as a deadline | range semantics — `before X` answers X — so it waits for the partial dates below |
| `every monday`, `UTC`, `+02:00` | recurrence, and zones a `Date` cannot hold. Non-goals |

**The test file is the specification.** 214 cases, read against two fixed references — a
Thursday that is also New Year's Day, so that `next thursday` has to step over today and
`last december` over the year's edge, and a Wednesday in mid-July, for the forms whose
answer is only interesting once they have a past (`easter` after Easter, `the end of the
month` in a month with a middle). One `describe` per rule the JSDoc states, a `never
throwing` block over nineteen junk strings, and a corpus of one line per string so that
adding a token costs one line to pin and touching the lexer re-checks every form at once.

**Two things are parked on purpose.** The vocabulary is English-only: month and weekday names
localise through `Intl`, but `tomorrow`, `next`, `at` and `days` do not, so `demain` reads as
`null` and `dans 3 jours` reads as the 3rd of the month — the role tables were built to
become per-locale data, and that is the work. And a range — `from monday to friday` — is not
an evolution of this function but a sibling over the same fold, and it is really the period
question, so it waits for the partial dates.

### Partial dates — the type is in, and the formatter is its consumer

**`agnostic/time/dates/partial-date` holds the concept** (`569848d`): a `PartialDate` of
seven optional fields, year down to milliseconds, where **a part is unknown when it is
absent, `null` or `undefined`** — all three the same thing, so a record out of JSON reads
like one written by hand. Holes are allowed **anywhere**: `{ year: 2026, day: 14 }` is the
14th of a month nobody wrote down, which is the case that makes this something other than a
truncation. Precision is therefore **derived and never stored** — `partialDatePrecision` is
the finest known field, and `isContiguousPartialDate` is the question to ask before treating
a partial date as a stretch of time. Nothing validates the parts against each other: a 30th
of February can be written, and `formatDate` clamps it as the rest of the family does.

**What the type answers to is a formatter, not a resolver.** A record saved with whatever
is known of its date has to come back out as a readable string, and that is the need that
arrived first — reading one and resolving one came later or not at all. So `formatDate` now
takes a `Date | PartialDate` and the template grammar gained one construct, the **optional
group** `[[…]]`, dropped whole when a token inside it has nothing to render (`bcfc5c6`):

```ts
const template = '[[{{DD}} ]][[{{MMMM}} ]]{{YYYY}}'
formatDate({ year: 2026, month: 3, day: 14 }, template)  // => '14 March 2026'
formatDate({ year: 2026, month: 3 }, template)           // => 'March 2026'
formatDate({ year: 2026 }, template)                     // => '2026'
```

**The group is what carries the separator**, which is the whole reason it exists: dropping
`{{DD}}` has to take its trailing space with it, and a flat list of tokens and literals
cannot say which space belongs to which token. The same insight the clock mask had.

**A group drops on the parts a token reads, not on the field it is named after.** That is
the one table the feature rests on: `{{dddd}}` wants year, month and day together, `{{A}}`
reads the hours, `{{th}}` only the day. A row per token, next to the renderers, and the
engine does not move when one is added. Groups do not nest and there is no escape for a
literal `[[`, which is left as written when it closes nowhere — a date template has no use
for the sequence, and an escape would cost the grammar more than it buys.

Two decisions were taken and are worth re-reading before they are relied on. A token **not**
in a group whose parts are missing renders as **nothing** rather than throwing or failing the
whole format, on the grounds that the template author asked for it by leaving it ungrouped:
`'{{DD}}/{{MM}}/{{YYYY}}'` on a bare year gives `//2026`. And the parts are read off a
stand-in `Date` carrying an arbitrary filler wherever a part is unknown, which is safe only
because the dependency table stops every token that would read a filler from rendering at
all — the alternative was threading `Partial<DateParts>` through twenty-four renderers that
would each have needed a non-null assertion.

**`parseDate` is untouched, deliberately.** Giving it a partial mode would turn its return
into `PartialDate | Date`, and a union coming *back* forces a narrowing at every call site
where a widened *input* costs the caller nothing. If reading a partial is ever wanted, it is
a `parsePartialDate` of its own that `parseDate` then consolidates over — the parts record
inside `parse-date` is already that type under another name. The rule the two sides of this
follow: **widen the input, never the output.**

**The notion of period is not coupled to this, and that is a decision.** A contiguous
partial date is an interval and a holey one is a set of candidates, so a `toInterval` could
only return a convex hull — right for sorting, wrong for « is this in March ». Nothing sorts
or filters these yet, so nothing is built; if a period concept ever lands it will say how it
meets this type, rather than the other way round. `describePartial`, a table of human
phrasings per locale (« courant 2026 », « en mars 2026 »), was weighed and dropped in the
same breath: it is a translation surface, and a template with optional groups lets the
consumer own the wording.

Confronted with the registry: schema.org has nothing (`Date`, `DateTime`), but **EDTF /
ISO 8601-2** is exactly this concept, and it separates two cases that are easily
conflated — truncation (`1968`, `1968-01`, which is also W3C-DTF) and unspecified digits
(`XXXX-01`, `196X`). Truncation is an interval, the second is a set of
intervals, and `toInterval`, `compare` and `resolve` are only definable on the first. The
type here takes the holey form as the main one and leaves the interval questions unanswered,
which is the opposite trade — defensible only as long as nothing needs to compare two of
them.

## `compId` — chaque composant a une identité

**Every component takes a `compId`, and publishes it.** The prop is optional, a generated
hash fills in when it is absent, and the resolved value lands on the root element as
`lm-tools-comp-id`. So a component always has an identity, whether or not anyone named it,
and that identity is visible in the inspector, selectable in CSS and quotable in a log.

It is deliberately **not** part of the command layer. An identity is what a component *is*,
not a detail of one subsystem that happens to need it: commands are the first consumer,
others will follow. `components/utils/comp-id` holds all of it — `WithCompId` in its `types.ts`, and in its
`index.ts` `useCompId`, which resolves the prop or generates once, and `compIdAttribute`, so
the attribute name is written in exactly one place. `WithClassName`, which every Props also
reaches for, is not ours in the same way: it is a React convention, so it lives in
`agnostic/@react/types`.

The prop is destructured as `compId: givenCompId` and the resolved value keeps the plain
name, which is the same shape `ControlledVideo` already used for `videoRef: givenVideoRef`.
Two components carry it on their **controlled** half — `BeforeAfter` and `Video` —
because that is where the root element is rendered; their hybrid wrapper inherits the
prop from the controlled Props type and forwards it.

## Les commandes — la grammaire et le bus

`components/utils/commands` holds the layer that replaces the instruction grammar of the
dismantled visibility layer: `parseCommand` / `formatCommand` for the
`@target:force:once:action:arg,arg` form, `sendCommands` / `subscribeToCommands` / `useCommands` for a
private `commandBus` — an `EventTarget` of its own, so no global name is taken, and not
exported, so the grammar cannot be bypassed from outside. A command with no `@target` is
addressed to the sender itself, resolved at the source, so a receiver only ever compares
one id. There is **no registry**: a component filters what is addressed to it, two
components sharing an id both answer, and that is the intended reading.

`useCommands(compId, actions)` takes an **action table** — `Record<string, (args:
string[]) => void>`, a component's verbs written as a list rather than as an `if` chain.
An action it does not declare is a `console.warn`, since the table is the only place that
knows the vocabulary.

Three decisions hold the receiving side together:

- **The transport does not interpret.** Arguments reach an action as the raw strings they
  were written as; converting them, and warning about a bad one, belongs to the component.
- **No shared vocabulary.** A verb exists at the level of the component that declares it.
  Two components may both answer to `play` with nothing in common behind it, and that
  duplication is accepted rather than factored out.
- **A controlling prop beats a command.** Components are hybrid, not controlled or
  uncontrolled: each prop decides whether the aspect it governs is the consumer's. The
  `isTracking = tracking ?? internalTracking` already in `ScrollTracker` is the whole
  mechanism — an action writes to the internal state, and a prop that is set makes that
  write invisible.

`sendCommands(raw, fromCompId)` is the only sender there is: it takes a string or a list of
them, warns about each one that is not a command, and sends the rest. Dispatching a single
command is a `sendOne` closure inside it, so nothing reaches the bus without going through
the grammar.

### La grammaire

Three parts come before the action, **in any order**, and the action's arguments come last:

```
@target  force  once | <n>ce  action  arg,arg
```

`parseCommand` splits the whole string on `:` and then recognises the parts by what they
look like — a segment starting with `@` is the target, `force` is the flag, `once` or
`<n>ce` is a send limit — so `@hero:force:once:play` and `@hero:once:force:play` are the
same command, and `formatCommand` re-emits both in the one canonical order above.

What that costs, accepted on purpose: **an argument can no longer contain a colon**, and a
lone argument can be neither `force`, `once`, `3ce`, nor anything starting with `@`, since
the scan would claim it. A command is **rejected** — `null`, and a `console.warn` from
`sendCommands` — when it names two targets, carries two send limits, says `0ce`, holds an
empty argument, or leaves more than an action and one argument list once the modifiers are
out.

`once` is `1ce`, and the family goes on: `2ce`, `3ce`, `12ce`. It is an abbreviation, and
it is deliberate — this grammar is a language for the library's consumers, not a naming
convention for our own code, which is the one place that trade is acceptable.

### Les limites d'envoi

A send limit is counted **by the sender**, not honoured by the receiver: `sendCommands`
keeps one bucket per sender, each keyed on the pair *target, action* — arguments and
modifiers excluded, so `@hero:play:once` and `@hero:play:3ce` share a count — and declines
to dispatch once the limit is reached. That is why it belongs here rather than in a
trigger's props: every future trigger gets it for nothing, and a component receiving
`@other:play:once` never has to know the restriction was about the sender.

**A count lasts the mount.** The bucket is emptied when a component unsubscribes from
`useCommands`, so one that unmounts and remounts starts fresh and its `once` fires again,
author-given `compId` or generated. Page-lifetime counting was the earlier rule and went
with the ledger sweep — the same cleanup that drops what a component had surrendered. The
sweep hangs off the receiving subscription, so a component that only ever sends would keep
its bucket for the page; none does today, both senders being receivers too.

`force` is enforced in the dispatch, which is the one place it means anything: a
surrendered action is dropped unless the command carries it. What does not exist yet is
the other components' vocabularies — the mechanism is general, and `Video` is the only
component declaring domains today.

### An argument carries its unit

`jump-to:500` is milliseconds; `jump-to:1.2min` is 72 000 of them. The suffix is not the
nicer notation but **the only one available**: `:` is the grammar's separator, so an
`01:12:00` timecode cannot be written in an argument at all.

**The lexing is not the component's.** `agnostic/time/duration/parse-duration/` reads a
suffixed string into milliseconds and hands the number and the unit to the `Duration`
class, so the arithmetic stays where it already lived. It covers every alias that class
converts — `ms`, `s`, `sec`, `min`, `m`, `h`, `d`, `w`, `mo`, `mth`, `M`, `y`, `Y` —
longest match first, since `ms` has to be tried before `m`. **Case is load-bearing**:
`m` is minutes, `M` is months. A bare number stays milliseconds, and anything else —
`1e3`, `0x10`, `456f`, a suffix with no value — comes back `null`, which is how a caller
tells a typo from a value.

**It forgives what a human types** and nothing else: whitespace wherever it falls, and a
comma for a decimal point, so `'1 , 3 ms'` is `1.3`. A comma is therefore never a
thousands separator — `'1,200'` is `1.2` — and a string carrying both separators is
refused rather than guessed at. The leniency stops at the lexer: the command grammar
splits an argument list on `,`, so `jump-to:1,2min` arrives as two arguments and never
reaches it whole. Two readings of a month and a year are offered through
`useApproximateMonthAndYear`, the option `formatDuration` already had — flat 30 and 365
days by default, the Gregorian mean year otherwise. It sits in `agnostic` because `AudioQuote`, `Sequencer` and
`Subtitles` will want it, and because vitest covers `agnostic` where it ignores
`src/components`: seventeen tests, where a component would get none.

**Frames are dropped**, with a `[WIP]` next to the suffix list. Nothing in the DOM
exposes a media's frame rate, so `456f` could only resolve against a rate declared by
hand — 20% off on a 30fps file at the usual default of 25.

**The only check that runs is a warning.** `VIDEO_ACTION_VERB_ARGUMENTS` stays exported
for a consumer that wants to reject `jump-to:banana` before mount, but lm-link is not
expected to: a malformed argument is warned about at runtime and does nothing. That is
the decision, and it is the cheaper half of « le transport n'interprète pas ».

**`Video` answers to nine verbs**, in `types.ts` as values: `play`, `pause`, `loud`,
`mute`, `volume`, `rate`, `jump-to`, `jump-start`, `jump-end`. The table is written in
`index.tsx`, over the hybrid layer's own setters — a sibling `commands.ts` was tried and
undone, since it could only be handed every setter back — and **a verb never
contradicts a prop** — each is inert while the value it writes arrived as one, the three
`jump-*` while `currentTimeMs` did.

**And a command yields to the reader.** `VIDEO_ACTION_DOMAINS` holds six — `playback`,
`position`, `sound`, `rate`, `fullscreen`, `subtitles` — one per gesture a reader has,
and using a control hands its domain over for the rest of the mount. Pressing pause
silences `play` and `pause`; scrubbing the timeline silences the three `jump-*`; muting
or moving the volume slider silences `loud`, `mute` and `volume`, since muting and
setting a level are two ways of deciding the same thing. `fullscreen` and `subtitles`
carry no verb and are surrendered all the same, which silences nothing today and starts
working by itself the day either gets one. Seeking is a domain of its own rather than
part of `playback`, which is what settles the disagreement the old layer's two docs had
about the timeline.

`:force` opts out — `whenVisible='force:play'` — and that is what the modifier was
parsed and transported for all along; it finally has a ledger to override. **The ledger
belongs to the commands layer, not to the component**: a module map keyed by `compId`,
written by `surrenderCommands` and read in the dispatch, emptied when the component
unsubscribes. So a component reports a gesture and holds nothing, a surrender triggers no
render, and a command sent in the same tick as the click is already refused. It also answers the
one charge the first layer never could — that its ledgers were observable from nowhere —
the other way round: nothing surfaces in the DOM, since what a component does not hold is
not a state it owes a modifier. Under-
surrendering is accepted: someone who pressed pause still gets `jump-start` on the way
out, since `force` can repair an over-eager yield but no modifier can repair a partition
that is too coarse.

## Les déclencheurs — la visibilité, première condition

A **trigger** is a condition that sends commands. The component declares its verbs; a
trigger decides when they are spoken, and visibility is the first one. The props are
`whenVisible` and `whenHidden`, each taking a command or a list of them — `'track'`, which
is self-addressed, or `'@someone-else:play'`, which is why `compId` exists at all.

Two modules, because there are two concepts and one depends on the other:

- `components/utils/intersection` — the browser API and nothing else: `ObserverOptions`,
  `OnIntersected`, `useIntersectionObserver`. It is where the hook now lives, having been
  moved out of the `IntersectionObserver` component's own folder, so the component and
  visibility speak one language.
- `components/utils/visibility` — `VisibilityOptions` and `useVisibility`, which settles
  the raw intersection over an `onAfterMs` / `offAfterMs` delay, plus
  `useVisibilityTriggers`, which turns each settled change into commands. **Visibility
  depends on commands, and commands know nothing of visibility** — that direction is the
  whole reason the triggers live here rather than in `commands/`.

Three behaviours worth stating, because none of them is obvious from the code:

- **`useVisibility` returns `boolean | undefined`**, `undefined` until the first
  observation lands. Without that, a first answer of `false` cannot be told from the
  initial value, and `useStateChangeDispatch` would swallow it.
- **The first settled state fires**, whichever it is. A component mounted in view runs its
  `whenVisible`, one mounted out of view runs its `whenHidden` — the state is applied as a
  change from nothing, which is the point of writing `defaultTracking={false}` with
  `whenVisible='track'`.
- **Nothing is observed unless asked.** The observer mounts only if `whenVisible`,
  `whenHidden` or `onVisibilityChanged` is set, through the `enabled` parameter
  `useIntersectionObserver` already had. So a component given none of them costs no
  `IntersectionObserver`, and its `--visible` modifier never appears.

The options are flat and prefixed on each component — `visibilityThreshold`,
`visibilityRoot`, `visibilityRootMargin`, `visibilityOnAfterMs`, `visibilityOffAfterMs` —
and `useVisibilityTriggers` builds `VisibilityOptions` from them, so no component does that
mapping by hand.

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

## Disclosure — what a standing disclaimer withholds

`components/utils/disclosure` carries the one thing the command layer needs to know about
the page: whether the subtree a component sits in has been disclosed to the reader.
`DisclosureProvider` declares it, `useDisclosure()` reads it, and the default is
`{ isDisclosed: true }` — content with no disclaimer above it is withheld from nobody, so
nothing opts in to be reachable. **Nesting only ever withholds more**: a dismissed
disclaimer inside a standing one stays undisclosed, so an outer decision cannot be undone
from the inside.

A context, because nothing else reaches. A withheld component sits an unknown number of
layers under the `Disclaimer` withholding it, with components in between that forward none
of its props — which is exactly why lm-link had one, and why it belongs here instead.
`Disclaimer` is the only provider, with `isDisclosed={!isOn}`.

It is read in two places, and that is what keeps it honest:

- **`useCommands`** drops every command while undisclosed, **before** the `force` check.
  So a receiver is gated the day it is written, and no component can be written without
  it — the failure mode of the lm-link version was a passerelle forgetting one prop.
- **`useVisibilityTriggers`** stops sending. `onVisibilityChanged` still fires: it informs
  a parent, it does not act.

**`:force` does not pass a disclosure, by decision.** The modifier overrides a reader's
take-over — « they paused it by hand, the article insists » — where a disclaimer is their
consent. One word for both would let any legitimate `:force` defeat consent silently, in
an article nobody rereads. If an escape hatch is ever needed, it gets a word of its own.

**Block the act, never the load.** A component with something of its own to hold back
reads the disclosure and holds that act where the value is forwarded — the same read-side
arbitration the hybrid props use, so the state stays warm and the reader lands on what the
article asked for the moment they accept. `Video` does not play, from `autoPlay` no more
than from a verb or its own button; `Sequencer`'s tempo does not run and its step is kept;
`Lightbox` does not open, `defaultIsOn` included, since opening writes the store shared
with every lightbox of the page. Nothing stops loading, though: `Iframe` and `UIModule`
keep fetching, `Image` keeps loading, `ScrollTracker` keeps tracking. The reason is
layout — an iframe that never loaded has no height, so a panel laid over it covers a
collapsed box — and the residue is named rather than argued: an embed that autoplays sound
behind a disclaimer is the article's business today, not the library's.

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

## Ce que la conversion a laissé aux composants

`components/utils/viewport-behaviours` was the first version of this layer, and it is gone:
the module and everything that consumed it left the repo so the concept could be rebuilt
rather than amended — the tag **`viewport-behaviours/v1`** marks the last commit where all
of it exists, and `git show viewport-behaviours/v1:<path>` renders any of those files. What
replaced it is « Les commandes » and « Les déclencheurs » above. Three decisions survived
the rebuild and are nowhere visible in the code that carries them:

- **The trigger is a state, not a crossing.** Visibility is held as state and the commands
  fire on its transitions. That is what makes the two delays possible, and what lets a
  caller recombine visibility with whatever else they follow: an observer event is read
  once, a state is readable at any time.
- **The two delays debounce the state, not the action.** `visibilityOnAfterMs` reads as
  « must stay visible that long to count as visible », so a video crossed while scrolling
  fast never counts as seen and spends no send limit. A delay on the action would have had
  to be cancellable.
- **The options are flat under a common prefix** rather than grouped in a record. A record
  reads well in a type and badly at the call site, where it costs a pair of braces to set
  one value; the prefix groups just as well, and in the autocomplete list too.

**And one on why a command yields to the reader by default.** The counter-argument is
serious — `whenVisible='play'` does not say it may not fire, and an invisible mechanism is
one you suffer rather than debug — but the asymmetry of the failures settles it: not
restarting by itself is a disappointment, restarting against a reader who has just pressed
pause is a hostility, and they meet it every time they scroll past. A default that would
have to be written on nearly every command is not one. The price is paid by the
documentation rather than by the syntax: a component's fiche has to say that its commands
yield, since an article copying an example will not guess it.

What the conversion settled in each component:

- **`Sequencer` is wired**, with six verbs in `Video`'s family word for word: `play`,
  `pause`, `jump-to:<n>`, `jump-start`, `jump-end`, `jump-by:<n>`. A jump names a
  **position**, never an active step, and a negative one counts back from the end as it
  does on `Video` — so `jump-by:-1` steps back one where `jump-to:-1` goes to the last,
  which is the price of a single family rather than a `next` / `prev` pair beside it. No
  `reset`: the old `resetOnVisible` **is** `jump-start`. No `stop` either —
  `['pause', 'jump-start']` composes, and a list runs in order.
  **Nothing surrenders**, there being no control to touch, so `:force` has nothing to
  override here; the domains are `playback` and `position` all the same, so that a verb
  carries the same domain wherever it appears. Two consequences worth knowing: `play` on
  an ended sequence does nothing — ending is what stopped it, and `['jump-start', 'play']`
  is how it starts again, a looping sequence never meeting the case — and an absolute jump
  writes the position of the lap it was made from, so it never reads as a wrap and
  `onLooped` stays silent. `internalPlay` got the setter it had been refused: a command is
  an actuator like any other, which is what it was missing.
- **La fin de la séquence a changé de définition au passage**, et c'est une correction :
  `ended` arrive quand le compteur **quitte** le dernier pas, pas quand il y arrive. Le
  dernier pas a droit à son temps comme les autres, donc le compteur court d'un cran
  au-delà pendant que la position s'y clampe — tout reste dérivé, rien n'est mémorisé.
  `onReachedLastStep` est l'arrivée, `onIsEndedChanged` le départ, et sur une séquence qui
  joue ils sont séparés d'un temps. Une séquence simplement arrêtée sur le dernier pas
  n'est donc pas finie, et un consommateur qui pilote `step` le dit en nommant la position
  d'après la dernière.
- **`data-last-step` dit où la séquence s'arrête**, et c'est la troisième réponse à
  « combien de pas » — après la prop `totalSteps`, qui gagne, et avant le compte des
  enfants-éléments. Ce qui suit la marque prend encore part, mais par `data-steps` seul :
  un article écrit donc ses pas dans l'ordre de lecture, puis pose **après** les enfants
  qui appartiennent à plusieurs d'entre eux — sans que leur position compte pour un pas
  que personne ne voulait. Un enfant placé après la marque et qui ne nomme aucun pas ne
  s'allume jamais, ce qui est la lecture honnête de « il ne fait pas partie de la
  séquence ».
- **`ScrollTracker` y est passé, et deux verbes suffisent** : `track` et `untrack`.
  Mesurer est tout ce que ce composant fait, donc commencer et arrêter est tout ce qu'une
  instruction peut toucher. Il a récupéré `tracking` / `defaultTracking` au passage —
  `defaultTracking` vaut **vrai**, ce que le composant a toujours fait, et l'ancien
  `startOnVisible` s'écrit `defaultTracking={false}` plus `whenVisible='track'`. Plus
  verbeux qu'avant, et c'est le prix assumé d'une grammaire unique.
  - **Le `<div>` intérieur a disparu.** L'observateur tourne sur la racine, comme chez
    `Video` et `Sequencer`, donc plus d'`IntersectionObserverComponent` imbriqué. C'est
    plus grave ici qu'ailleurs : le composant existe pour qu'une feuille anime sur les
    propriétés qu'il porte, et une boîte de plus mettait les enfants un étage en dessous
    de l'élément qui les porte.
  - **`--tracking` est un modifieur de racine**, l'état dont `--measured` n'était que la
    conséquence — un écouteur arrêté garde ses dernières valeurs, donc il peut être mesuré
    sans plus suivre. `onIsTrackingChanged` avec.
  - **`WithViewportObservation` est mort** avec la conversion, son dernier consommateur.
    `ViewportObserverOptions` lui a survécu un temps pour un composant qui n'observait
    qu'une sentinelle — pas de vocabulaire, pas d'instructions, juste un observateur ;
    il a depuis fusionné dans l'`ObserverOptions` de `utils/intersection`.
- **`ResizeObserver` n'a pas besoin des déclenchements de visibilité, et c'est tranché.**
  La question se pose parce que `ScrollTracker` en avait besoin, mais les deux ne coûtent
  pas de la même façon : `ScrollTracker` a un moteur qui **tourne** — des écouteurs et une
  passe de mesure par image tant qu'une instance suit —, donc son coût est proportionnel au
  temps. `ResizeObserver` est une API qui ne rappelle qu'au **changement réel** de taille :
  un élément hors écran qui ne bouge pas ne coûte pas un cycle, et quand il bouge, c'est
  justement le moment où la mesure compte — la débrancher garantirait des valeurs périmées
  au retour, donc un travail à ordonnancer à l'entrée en échange d'un travail qui n'avait
  pas lieu.
  Le coût réel est ailleurs : **chaque mesure déclenche un rendu** qui réécrit huit
  attributs et seize propriétés. Vingt instances pendant un redimensionnement de fenêtre
  font du bruit. Si ça se voit un jour, la réponse est un throttle ou une comparaison de
  valeurs — pas un interrupteur de visibilité.
- **`Scrllgngn` had the neighbouring problem, and it is settled**: a block now asks to be
  measured with `trackScroll`, where only `onScrolled`'s presence could say it. The flag
  and the handler each ask for the same thing, and tracking stays off until one of them
  does.

## `Sequencer` — the reasoning the JSDoc does not carry

The component's JSDoc holds its contract: the props, the verbs, the class names and the
attributes a consumer reads. Everything below is why it is shaped that way, moved here on
2026-11-26 when the two blocks had grown to 190 lines between them.

**It renders no box of its own.** The modifiers go straight onto the children, by
`cloneElement`. A wrapper would take the place the consumer lays out — it would be the
grid or flex item, leaving the element they actually wrote one level down — and a
sequencer exists precisely so a stylesheet can animate that element. The cost is a
contract: a child has to honour `className`, which every DOM element does and every
component here does by convention. One that ignores it gets no modifiers, silently.

**Children that are not elements take no part.** Text and whitespace are rendered
untouched, carry no class and stay visible throughout. A fragment is opened rather than
counted: it groups without rendering an element of its own, so there would be nothing to
class and nothing to show for the item it would consume.

**`data-last-item` ends the sequence, and what follows still takes part** — through
`data-items` alone. That is what lets an article write the items in reading order and put
the children belonging to several of them at once *after*, where they read as what they
are, instead of having their position counted as an item:

```html
<div>1</div><div>2</div><div data-last-item>3</div>
<div data-items="0, 1">both of the first two</div>
```

Three items, four children. A trailing child that names no item never lights up, which is
the honest reading of « it is not part of the sequence ».

**Nothing is clamped, and that is the exception in the library.** Elsewhere a position
outside the component lands on the nearest end; here a step past the last item is a real
step in the next lap, so there is no outside to come back from. `play` on a sequence that
has ended does nothing, ending being what stopped it — `['jump-start', 'play']` is how it
starts again, and a `loop` sequence never meets the case. An absolute jump stays in the
cycle it was made from, so it is not a wrap and `onLooped` does not fire.

**A verb never contradicts a prop**: `play` and `pause` are inert while `play` arrived as
one, `direction` while `reverse` did, every `jump-*` while `step` did. And nothing ever
surrenders here — the component renders no control, so `:force` has nothing to override.

**Under a standing `Disclaimer` the tempo does not run**, from `defaultPlay` no more than
from a verb, and the component sends nothing. The step is kept, so dismissing the panel
resumes where the article left it rather than restarting.

**The count runs past the end.** The last item played is owed its own step, so an ending
sequence stops at `cycleLength - 1` rather than before it, and a relative jump moves the
count and not the item — it keeps the lap it is in, and a step back from an ended sequence
lands on the last item rather than nowhere. An easing can ask for a negative slice when
the curve overshoots, which is read as no time at all.

**A data attribute selects, a custom property computes.** The same six numbers are
published both ways on purpose: `attr()` cannot feed a `calc()`, so a rule turning
something by a degree per step needs the property, and gets it on every descendant since
custom properties inherit — `transform: rotate(calc(var(--lm-sequencer-step) * 5deg))`.
No `-raw` twin as `ResizeObserver` has: every one of them is a bare number, and none would
mean anything with a unit attached.

**The child flags are derived, not remembered.** The order of a whole lap is known from
`itemMap` and the direction alone, so « has it been shown yet » is a question about the
steps playback has passed, not about what happened since mount: the answer is the same on
every lap with nothing reset, and `reverse` swaps the two. Neither carries a negation —
a child with a single turn carries at most one of them, one active at items 1 and 6
sitting on 3 carries both, and `:not(.--did-activate)` says what the missing negative
would have.

**An alternating sequence holds each end for two steps**, one for the pass arriving and
one for the pass leaving. Playing the turn item once cost a lap of `totalItems - 1`, a
one-step shift between the lap and the direction flip, and a rule about which curve owns a
turn item; holding it buys all three back, at the price of a double dwell on the extremes
under a linear easing.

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
deuxième appelant existe. Voir « Le déploiement » dans le README de lm-link pour la liste
complète des candidats.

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
  paragraph at `Video/index.tsx:223` is in this README's `:force` section at length.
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
