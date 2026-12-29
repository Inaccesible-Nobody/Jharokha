/** A bot's painted portrait, or a player's initial. */
export function Face({ botId, name }: { botId?: string; name: string }) {
  return botId
    ? <img className="face" src={`/art/face-${botId}.webp`} alt={name} width={42} height={42} />
    : <span className="face face-letter" aria-hidden>{name.slice(0, 1).toUpperCase()}</span>
}
