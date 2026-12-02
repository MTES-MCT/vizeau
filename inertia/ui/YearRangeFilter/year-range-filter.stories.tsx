import { useState } from 'react'
import YearRangeFilter from './index'

function YearRangeFilterDemo() {
  const [range, setRange] = useState<[number, number]>([2019, 2024])
  return <YearRangeFilter min={2015} max={2024} from={range[0]} to={range[1]} onChange={setRange} />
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
