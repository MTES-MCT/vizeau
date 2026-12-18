import ChartFrame, { ChartFrameProps } from './index'

const meta = {
  title: 'UI/Charts/ChartFrame',
  component: ChartFrame,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Cadre commun aux graphiques : le titre énonce le constat, le sous-titre ce qui est mesuré et son unité, la source est rappelée sous le graphique.',
      },
    },
  },
  argTypes: {
    title: { control: 'text', description: 'Constat montré par le graphique.' },
    subtitle: { control: 'text', description: 'Ce qui est mesuré, avec son unité.' },
    source: { control: 'text', description: 'Source des données.' },
    exportLabel: { control: 'text', description: 'Libellé du bouton de téléchargement.' },
    bordered: {
      control: 'boolean',
      description:
        'Faux quand un cadre existe déjà autour : ni bordure, ni fond, ni marge intérieure.',
    },
  },
  args: {
    title: 'Estives et landes : 60 % de la SAU',
    subtitle: 'Répartition de la SAU totale par type de culture (hectares)',
    source: 'Source : RPG 2024',
    children: (
      <div
        className="flex items-center justify-center"
        style={{ height: 200, backgroundColor: 'var(--background-alt-grey)' }}
      >
        Graphique
      </div>
    ),
  } as ChartFrameProps,
}

export default meta

export const Défaut = {}

export const AvecTéléchargement = {
  args: {
    onExport: () => {},
    exportLabel: 'Exporter',
  },
}

export const SansSousTitreNiSource = {
  args: {
    subtitle: undefined,
    source: undefined,
  },
}

export const SansCadre = {
  args: {
    bordered: false,
  },
}
