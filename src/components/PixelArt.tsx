import { getSprite } from '../lib/sprites'

interface PixelArtProps {
  spriteId: string
  className?: string
  title?: string
}

export function PixelArt({ spriteId, className, title }: PixelArtProps) {
  const sprite = getSprite(spriteId)
  const columns = Math.max(...sprite.pixels.map((row) => row.length))
  const rows = sprite.pixels.length

  return (
    <svg
      className={`pixel-art ${className ?? ''}`}
      viewBox={`0 0 ${columns} ${rows}`}
      preserveAspectRatio="xMidYMid meet"
      shapeRendering="crispEdges"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      {sprite.pixels.flatMap((row, y) =>
        [...row].map((cell, x) => {
          if (cell === '.') return null
          if (cell === 'o') {
            return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="var(--accent)" />
          }
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
        }),
      )}
    </svg>
  )
}
