import { useState } from 'react'
import { fr } from '@codegouvfr/react-dsfr'
import { getCultureColorByLabel } from '~/functions/cultures_group'
import MoreButton from '~/ui/MoreButton'
import Sparkline from '~/ui/Charts/Sparkline'
import DataTable, { DataTableProps } from './index'

const CULTURES: [string, number][] = [
  ['Estives et landes', 3093],
  ['Prairies permanentes', 812],
  ['Prairies temporaires', 402],
  ['Fourrage', 254],
  ['Autres céréales', 148],
  ['Blé tendre', 96],
  ['Orge', 71],
  ['Légumes ou fleurs', 34],
  ['Vignes', 22],
  ['Vergers', 12],
  ['Gel industriel', 8],
  ['Divers - non disponible', 3],
]

const total = CULTURES.reduce((sum, [, surface]) => sum + surface, 0)

const columns: DataTableProps['columns'] = [
  { key: 'label', label: 'Types de cultures' },
  { key: 'surface', label: 'Surface (ha)', align: 'right' },
  { key: 'part', label: 'Part', align: 'right' },
]

function toRows(cultures: typeof CULTURES): DataTableProps['rows'] {
  return cultures.map(([label, surface]) => ({
    id: label,
    color: getCultureColorByLabel(label),
    sortValues: { surface, part: surface },
    cells: {
      label,
      surface: surface.toLocaleString('fr-FR'),
      part: <strong>{Math.round((surface / total) * 100)} %</strong>,
    },
  }))
}

const meta = {
  title: 'UI/DataTable',
  component: DataTable,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Tableau de données simple. Une pastille de couleur précède la première cellule quand `color` est fourni. Au-delà de 10 lignes, le tableau a une hauteur fixe, défile verticalement et garde son en-tête visible. Une colonne `sortable` a un bouton de tri (croissant, décroissant, puis ordre initial). Les lignes en gras restent en fin de tableau.',
      },
    },
  },
  argTypes: {
    columns: {
      control: 'object',
      description: 'Colonnes : clé, libellé, alignement, tri.',
    },
    rows: {
      control: 'object',
      description:
        'Lignes : identifiant, cellules par clé de colonne, valeurs de tri, couleur, mise en gras.',
    },
    defaultSort: {
      control: 'object',
      description: 'Tri appliqué à l’affichage : clé de colonne et sens.',
    },
    stickyFirstColumn: { control: 'boolean', description: 'Première colonne collante.' },
    activeRowIds: { control: 'object', description: 'Lignes mises en avant.' },
    firstSortDirection: {
      control: 'radio',
      options: ['ascending', 'descending'],
      description: 'Sens du premier clic. Le deuxième inverse, le troisième revient au départ.',
    },
    isMultiline: {
      control: 'boolean',
      description: 'Laisse le texte des cellules passer à la ligne.',
    },
    hasMaxHeight: {
      control: 'boolean',
      description: 'Défilement vertical au-delà de 10 lignes.',
    },
    onRowClick: { action: 'rowClick', description: 'Rend les lignes cliquables à la souris.' },
    renderActions: {
      control: false,
      description: 'Contenu de la colonne d’actions, fixée à droite.',
    },
    actionsLabel: { control: 'text', description: 'Libellé (masqué) de la colonne d’actions.' },
    renderDetail: {
      control: false,
      description: 'Contenu affiché sous la ligne au clic. Une seule ligne est ouverte à la fois.',
    },
    detailLabel: { control: false, description: 'Libellé (masqué) du bouton qui déplie la ligne.' },
  },
  args: {
    columns,
    rows: toRows(CULTURES.slice(0, 5)),
  } as DataTableProps,
}

export default meta

export const Défaut = {}

export const SansPastille = {
  args: {
    rows: toRows(CULTURES.slice(0, 5)).map(({ color: _color, ...row }) => row),
  },
}

export const AvecLigneEnGras = {
  args: {
    rows: [
      ...toRows(CULTURES.slice(0, 4)),
      {
        id: 'autres',
        color: fr.colors.getHex({ isDark: false }).options.grey._900_175.default,
        emphasis: true,
        cells: { label: 'Autres types (8)', surface: '398', part: <strong>8 %</strong> },
      },
    ],
  },
}

export const Triable = {
  args: {
    columns: [
      { key: 'label', label: 'Types de cultures' },
      { key: 'surface', label: 'Surface (ha)', align: 'right', sortable: true },
      { key: 'part', label: 'Part', align: 'right', sortable: true },
    ],
    rows: [
      ...toRows(CULTURES.slice(0, 6)),
      {
        id: 'autres',
        color: fr.colors.getHex({ isDark: false }).options.grey._900_175.default,
        emphasis: true,
        cells: { label: 'Autres types (6)', surface: '150', part: <strong>3 %</strong> },
      },
    ],
  },
}

export const TriParDéfaut = {
  args: {
    ...Triable.args,
    defaultSort: { key: 'surface', direction: 'descending' },
  },
}

export const TriDecroissantEtLignesCliquables = {
  args: {
    ...Triable.args,
    isMultiline: true,
    defaultSort: { key: 'part', direction: 'descending' },
    firstSortDirection: 'descending',
  },
}

export const AvecActions = {
  args: {
    renderActions: (row: DataTableProps['rows'][number]) => (
      <MoreButton
        actions={[
          { label: `Modifier ${row.id}`, iconId: 'fr-icon-edit-line', onClick: () => {} },
          {
            label: 'Supprimer',
            iconId: 'fr-icon-delete-line',
            isCritical: true,
            onClick: () => {},
          },
        ]}
      />
    ),
  },
}

export const LignesDépliables = {
  args: {
    actionsLabel: 'Évolution',
    detailLabel: (row: DataTableProps['rows'][number]) => `Courbe d’évolution : ${row.id}`,
    renderDetail: (row: DataTableProps['rows'][number]) => (
      <Sparkline
        label={row.id}
        color={row.color ?? ''}
        years={[2020, 2021, 2022, 2023, 2024]}
        values={[120, 110, 104, 99, 96]}
      />
    ),
  },
}

export const AvecDéfilement = {
  args: {
    rows: toRows(CULTURES),
  },
}

export const PremièreColonneCollante = {
  args: {
    stickyFirstColumn: true,
    columns: [
      { key: 'label', label: 'Culture' },
      ...[2020, 2021, 2022, 2023, 2024].map((year) => ({
        key: String(year),
        label: String(year),
        align: 'right' as const,
      })),
      { key: 'evolution', label: 'Évol. 2020–24', align: 'right' as const },
    ],
    rows: CULTURES.slice(0, 6).map(([label, surface]) => ({
      id: label,
      color: getCultureColorByLabel(label),
      cells: {
        'label': label,
        '2020': surface.toLocaleString('fr-FR'),
        '2021': surface.toLocaleString('fr-FR'),
        '2022': '–',
        '2023': surface.toLocaleString('fr-FR'),
        '2024': surface.toLocaleString('fr-FR'),
        'evolution': <strong>+3 %</strong>,
      },
    })),
  },
  decorators: [
    (Story: React.ComponentType) => (
      <div style={{ maxWidth: 420 }}>
        <Story />
      </div>
    ),
  ],
}

function SurvolLiéDemo(args: DataTableProps) {
  const [activeRowId, setActiveRowId] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-2">
      <p className="fr-text--sm fr-mb-0">Ligne survolée : {activeRowId ?? 'aucune'}</p>
      <DataTable
        {...args}
        activeRowIds={activeRowId === null ? [] : [activeRowId]}
        onRowHover={setActiveRowId}
      />
    </div>
  )
}

export const SurvolLié = {
  render: (args: DataTableProps) => <SurvolLiéDemo {...args} />,
}
