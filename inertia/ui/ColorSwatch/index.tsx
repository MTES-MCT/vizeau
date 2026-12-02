import { fr } from '@codegouvfr/react-dsfr'

export type ColorSwatchProps = {
  color: string
  size?: number
}

export default function ColorSwatch({ color, size = 12 }: ColorSwatchProps) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        boxShadow: `inset 0 0 0 1px ${fr.colors.decisions.text.actionHigh.grey.default}`,
      }}
      aria-hidden="true"
    />
  )
}
