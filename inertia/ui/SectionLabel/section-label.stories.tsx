import SectionLabel, { SectionLabelProps } from './index.js'

const meta = {
  title: 'UI/SectionLabel',
  component: SectionLabel,
  tags: ['autodocs'],
  argTypes: {
    children: { control: 'text' },
    as: { control: { type: 'select' }, options: ['p', 'h3', 'h4', 'h5'] },
  },
  args: { children: 'En cause', as: 'p' } as SectionLabelProps,
}

export default meta

export const Défaut = {}

export const AvantUnContenu = {
  render: () => (
    <div>
      <SectionLabel>Ce qui manque</SectionLabel>
      <p className="fr-mb-0">Somme des 20 PFAS : jamais analysée.</p>
    </div>
  ),
}
