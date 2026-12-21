/** A command as parsed: an action, its arguments, a target it may not name, its modifiers. */
export type Command = {
  target?: string
  action: string
  args: string[]
  force: boolean
  sendLimit?: number
}

/**
 * Where a command comes from: `user` when a gesture sent it, `automatic` for anything
 * else — a trigger, a script. What reads it is what may refuse a command no one asked
 * for, as reduced motion does.
 */
export const COMMAND_ORIGINS = [
  'user',
  'automatic'
] as const

/** One of {@link COMMAND_ORIGINS}. */
export type CommandOrigin = typeof COMMAND_ORIGINS[number]

/**
 * A command on the wire: the target is resolved, to the sender when none was written,
 * and the origin is stamped by the sender.
 */
export type AddressedCommand = Command & {
  target: string
  origin: CommandOrigin
}

/**
 * The actions a component reacts to, by name, each taking the whole command.
 *
 * The command and not just its `args`, so an action can read the modifiers it arrived
 * with. Honouring `force` is not its business: a surrendered action is dropped before
 * it is ever called.
 */
export type CommandActions = Record<string, (command: AddressedCommand) => void>
