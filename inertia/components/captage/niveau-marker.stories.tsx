import NiveauMarker, { NiveauMarkerProps } from './niveau-marker'
import NiveauClusterMarker from './niveau-cluster-marker'

const meta = {
  title: 'Captage/NiveauMarker',
  component: NiveauMarker,
  tags: ['autodocs'],
  argTypes: {
    statut: { control: { type: 'radio' }, options: ['administratif', 'estimation'] },
    niveau: {
      control: { type: 'select' },
      options: ['P1', 'P2', 'P3', 'inconnu', 'indetermine', 'bloque'],
    },
    size: { control: { type: 'number' } },
    isSelected: { control: 'boolean' },
  },
  args: { statut: 'estimation', niveau: 'P1', size: 24, isSelected: false } as NiveauMarkerProps,
}

export default meta

export const Défaut = {}

export const Selectionne = { args: { isSelected: true } }

export const TousLesNiveaux = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3 items-center">
        {(['P1', 'P2', 'P3', 'inconnu'] as const).map((niveau) => (
          <NiveauMarker key={niveau} statut="administratif" niveau={niveau} size={24} />
        ))}
      </div>
      <div className="flex gap-3 items-center">
        {(['P1', 'P2', 'P3', 'indetermine', 'bloque'] as const).map((niveau) => (
          <NiveauMarker key={niveau} statut="estimation" niveau={niveau} size={24} />
        ))}
      </div>
    </div>
  ),
}

export const Groupe = {
  render: () => (
    <div className="flex gap-4 items-center">
      <NiveauClusterMarker
        counts={[
          { niveau: 'P1', count: 3 },
          { niveau: 'P2', count: 5 },
          { niveau: 'P3', count: 4 },
          { niveau: 'indetermine', count: 2 },
        ]}
      />
      <NiveauClusterMarker counts={[{ niveau: 'P2', count: 26 }]} size={48} isSelected />
    </div>
  ),
}
