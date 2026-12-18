import { useState } from 'react'
import YearRangeFilter from './index'

const YEARS = [2019, 2020, 2021, 2022, 2023, 2024]

function YearRangeFilterDemo() {
  const [range, setRange] = useState<[number, number]>([2020, 2023])
  return <YearRangeFilter years={YEARS} from={range[0]} to={range[1]} onChange={setRange} />
}

const meta = {
  title: 'UI/YearRangeFilter',
  component: YearRangeFilter,
  tags: ['autodocs'],
}

export default meta

export const Défaut = {
  render: () => <YearRangeFilterDemo />,
}
