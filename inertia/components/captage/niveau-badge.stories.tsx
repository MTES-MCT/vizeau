import NiveauBadge, { NiveauBadgeProps } from './niveau-badge'

const meta = {
  title: 'Captage/NiveauBadge',
  component: NiveauBadge,
  tags: ['autodocs'],
  argTypes: {
    statut: {
      control: { type: 'radio' },
      options: ['administratif', 'estimation'],
      description: "Statut administratif (fond saturé) ou estimation Viz'eau (fond clair)",
    },
    niveau: {
      control: { type: 'select' },
      options: ['P1', 'P2', 'P3', 'inconnu', 'indetermine', 'bloque'],
      description:
        '« inconnu » ne concerne que le statut administratif, « indetermine » et « bloque » que l’estimation',
    },
    showDescription: {
      control: 'boolean',
      description: 'Affiche le terme réglementaire sous le badge',
    },
    size: { control: { type: 'radio' }, options: ['sm', 'md'] },
  },
  args: {
    statut: 'estimation',
    niveau: 'P1',
    showDescription: false,
    size: 'md',
  } as NiveauBadgeProps,
}

export default meta

export const Défaut = {}

export const AvecTerme = {
  args: { showDescription: true },
}

export const TousLesNiveaux = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3 items-center">
        <span className="fr-text--sm fr-mb-0 w-40">Statut administratif</span>
        {(['P1', 'P2', 'P3', 'inconnu'] as const).map((niveau) => (
          <NiveauBadge key={niveau} statut="administratif" niveau={niveau} />
        ))}
      </div>
      <div className="flex gap-3 items-center">
        <span className="fr-text--sm fr-mb-0 w-40">Estimation Viz'eau</span>
        {(['P1', 'P2', 'P3', 'indetermine', 'bloque'] as const).map((niveau) => (
          <NiveauBadge key={niveau} statut="estimation" niveau={niveau} />
        ))}
      </div>
    </div>
  ),
}

export const EnContexte = {
  render: () => (
    <div className="flex gap-8">
      <NiveauBadge statut="administratif" niveau="P2" showDescription />
      <NiveauBadge statut="estimation" niveau="P1" showDescription />
    </div>
  ),
}
