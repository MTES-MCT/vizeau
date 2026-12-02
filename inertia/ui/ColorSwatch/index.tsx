import { darkenColor } from '~/functions/colors'

export type ColorSwatchProps = {
  color: string
  size?: number
}

export default function ColorSwatch({ color, size = 12 }: ColorSwatchProps) {
  return (
    <span
      className="inline-block shrink-0"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        boxShadow: `inset 0 0 0 1px ${darkenColor(color)}`,
      }}
      aria-hidden="true"
    />
  )
}
