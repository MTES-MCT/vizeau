import { Range } from '@codegouvfr/react-dsfr/Range'

export type YearRangeFilterProps = {
  min: number
  max: number
  from: number
  to: number
  onChange: (range: [number, number]) => void
}

export default function YearRangeFilter({ min, max, from, to, onChange }: YearRangeFilterProps) {
  return (
    <Range
      double
      small
      label=""
      min={min}
      max={max}
      nativeInputProps={[
        {
          'value': from,
          'onChange': (event) => onChange([Math.min(Number(event.target.value), to), to]),
          'aria-label': 'Année de début de la période',
        },
        {
          'value': to,
          'onChange': (event) => onChange([from, Math.max(Number(event.target.value), from)]),
          'aria-label': 'Année de fin de la période',
        },
      ]}
    />
  )
}
