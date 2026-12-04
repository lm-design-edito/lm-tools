/**
 * One drawing in a registry, as the files it is published as. Every path is relative to
 * the registry's own URL.
 *
 * @property canonical - The file designed for no size in particular. The answer whenever
 * no size was asked for, and the fallback whenever no sized file sits at or below one.
 * @property sizes - The sized files, by the size in pixels each was designed for. A
 * drawing is only ever scaled up, so the one chosen is the largest at or below the size
 * asked for.
 */
export type IconRegistryEntry = {
  canonical?: string
  sizes?: Record<number, string>
}

/**
 * A registry's manifest, as `Icon` reads it.
 *
 * @property version - What the registry calls its own shape, when it says.
 * @property icons - The drawings, by name. In the JSON a bare string stands for a
 * canonical path alone, and an entry that is neither that nor an object of files is
 * skipped, so one unreadable line costs one icon instead of the whole registry.
 */
export type IconRegistry = {
  version?: string
  icons: Record<string, IconRegistryEntry>
}

/**
 * Which file `Icon` settled on.
 *
 * @property requestedSize - The size asked for, measured from the rendered root under
 * `size='auto'`, or `null` when none was asked.
 * @property chosenSize - The size the chosen file was designed for, or `null` for the
 * canonical one. Greater than `requestedSize` in one case only: a registry holding
 * neither a canonical file nor anything small enough, where the drawing is scaled down.
 * @property url - The chosen file's absolute URL.
 */
export type IconResolution = {
  requestedSize: number | null
  chosenSize: number | null
  url: string
}
