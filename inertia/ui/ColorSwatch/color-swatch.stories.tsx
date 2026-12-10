import ColorSwatch, { ColorSwatchProps } from './index'

const meta = {
  title: 'UI/ColorSwatch',
  component: ColorSwatch,
  tags: ['autodocs'],
  argTypes: {
    color: { control: 'color' },
    size: { control: 'number' },
  },
  args: {
    color: '#f8d200',
    size: 12,
  } as ColorSwatchProps,
}

export default meta

export const Défaut = {}

export const CouleurClaire = {
  args: { color: '#FDFF8E' },
}

export const GrandeTaille = {
  args: { size: 24 },
}
