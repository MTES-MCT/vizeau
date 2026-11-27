import StatutCaptageCard, { StatutCaptageCardProps } from './statut-captage-card'

const meta = {
  title: 'Captage/StatutCaptageCard',
  component: StatutCaptageCard,
  tags: ['autodocs'],
  argTypes: {
    statut: { control: { type: 'radio' }, options: ['administratif', 'estimation'] },
    niveau: {
      control: { type: 'select' },
      options: ['P1', 'P2', 'P3', 'inconnu', 'indetermine', 'bloque'],
    },
    label: { control: 'text' },
    meta: { control: 'text' },
    tags: { control: 'object' },
  },
  args: {
    statut: 'administratif',
    niveau: 'P2',
    label: 'Non exonéré, non prioritaire',
    meta: 'Depuis le 01/04/2027 · Délai de trois mois clos par la DDT, sans information d’exonération',
    tags: [],
  } as StatutCaptageCardProps,
}

export default meta

export const Administratif = {}

export const Estimation = {
  args: {
    statut: 'estimation',
    niveau: 'P1',
    label: 'Non exonérable, priorisable',
    meta: 'Calculée sur 2021-2027 · dernière analyse le 20/10/2027',
    tags: [{ label: '▲ Plus contraignante que le statut administratif', severity: 'warning' }],
  },
}

export const AdministratifInconnu = {
  args: {
    niveau: 'inconnu',
    label: undefined,
    meta: 'Pas encore d’arrêté ni d’information de la collectivité',
  },
}

export const PointBloque = {
  args: {
    statut: 'administratif',
    niveau: 'P1',
    label: 'Non exonéré, prioritaire',
    meta: 'Depuis le 29/05/2027 · Arrêté préfectoral des points prioritaires',
    tags: [{ label: 'Bloqué jusqu’au 29/05/2033', severity: 'info' }],
  },
}

export const CoteACote = {
  render: () => (
    <div className="grid grid-cols-2 gap-4" style={{ maxWidth: 900 }}>
      <StatutCaptageCard
        statut="administratif"
        niveau="P2"
        label="Non exonéré, non prioritaire"
        meta="Depuis le 01/04/2027 · Délai de trois mois clos par la DDT"
      />
      <StatutCaptageCard
        statut="estimation"
        niveau="P2"
        label="Non exonérable, non priorisable"
        meta="Calculée sur 2021-2027 · dernière analyse le 12/09/2027"
        tags={[{ label: 'phyto interdits' }]}
      />
    </div>
  ),
}
