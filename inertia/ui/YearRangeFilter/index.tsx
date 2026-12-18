import { Range } from '@codegouvfr/react-dsfr/Range'

export type YearRangeFilterProps = {
  years: number[]
  from: number
  to: number
  onChange: (range: [number, number]) => void
}

export default function YearRangeFilter({ years, from, to, onChange }: YearRangeFilterProps) {
  if (years.length < 2) return null

  return (
    <Range
      double
      small
      label=""
      min={years[0]}
      max={years[years.length - 1]}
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
