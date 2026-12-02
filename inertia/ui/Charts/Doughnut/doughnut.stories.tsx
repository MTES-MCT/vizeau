import { useState } from 'react'
import Doughnut, { DoughnutProps } from './index.js'

const meta = {
  title: 'UI/Charts/Doughnut',
  component: Doughnut,
  tags: ['autodocs'],
  decorators: [
    (Story: any) => (
      <div style={{ width: '400px', height: '400px' }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    chartItems: {
      description: `Tableau d'objets représentant les éléments du graphique en camembert.\n\nChaque objet doit suivre le modèle :\n\n\u0060\u0060\u0060ts\ntype ChartItem = {\n  data: number; // valeur numérique à afficher\n  label: string; // nom de la catégorie\n  backgroundColor: string; // couleur au format hexadécimal\n}\u0060\u0060\u0060\n\nExemple complet :\n\u0060\u0060\u0060js\n[\n  { data: 300, label: 'Rouge', backgroundColor: '#FF6384' },\n  { data: 50, label: 'Bleu', backgroundColor: '#36A2EB' },\n  { data: 100, label: 'Jaune', backgroundColor: '#FFCE56' }\n]\n\u0060\u0060\u0060\n`,
      control: 'object',
      defaultValue: [
        { data: 300, label: 'Rouge', backgroundColor: '#FF6384' },
        { data: 50, label: 'Bleu', backgroundColor: '#36A2EB' },
        { data: 100, label: 'Jaune', backgroundColor: '#FFCE56' },
      ],
    },
    legendSize: {
      description: 'La taille des éléments de la légende',
      control: { type: 'radio', options: ['sm', 'md', 'lg'] },
      defaultValue: 'md',
    },
    segmentBorder: {
      description: 'Fine ligne grise de séparation entre les segments',
      control: 'boolean',
    },
    centerLabel: {
      description:
        "Texte affiché au centre de l'anneau : valeur en gras et légende. À utiliser avec `hideLegend`.",
      control: 'object',
    },
    formatValue: {
      description: "Formatage de la valeur dans l'info-bulle",
      control: false,
    },
    activeIndex: {
      description: 'Segment mis en avant, les autres étant atténués',
      control: 'number',
    },
    legendSide: {
      description: 'Le côté où afficher la légende',
      control: { type: 'radio', options: ['top', 'left', 'bottom', 'right'] },
      defaultValue: 'right',
    },
  },
  args: {
    chartItems: [
      { data: 300, label: 'Rouge', backgroundColor: '#FF6384' },
      { data: 50, label: 'Bleu', backgroundColor: '#36A2EB' },
      { data: 100, label: 'Jaune', backgroundColor: '#FFCE56' },
    ],
  } as DoughnutProps,
}

export default meta

export const Défaut = {}

export const AvecLégendeEnHaut = {
  args: {
    legendSide: 'top',
  },
}

export const AvecLégendeÀGauche = {
  args: {
    legendSide: 'left',
  },
}

export const AvecLégendeEnBas = {
  args: {
    legendSide: 'bottom',
  },
}

export const LégendePetite = {
  args: {
    legendSize: 'sm',
  },
}

export const LégendeGrande = {
  args: {
    legendSize: 'lg',
  },
}

export const AvecBordures = {
  args: {
    segmentBorder: true,
  },
}

export const AvecLibelléCentral = {
  args: {
    hideLegend: true,
    segmentBorder: true,
    centerLabel: { value: '5 152', caption: "SAU de l'AAC" },
  },
}

export const SegmentMisEnAvant = {
  args: {
    hideLegend: true,
    activeIndex: 1,
  },
}

function SurvolLiéDemo(args: DoughnutProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  return (
    <div className="flex flex-col gap-2 h-full">
      <p className="fr-text--sm fr-mb-0">
        Segment survolé : {activeIndex === null ? 'aucun' : args.chartItems[activeIndex].label}
      </p>
      <div className="flex-1 min-h-0">
        <Doughnut {...args} activeIndex={activeIndex} onHoverIndex={setActiveIndex} />
      </div>
    </div>
  )
}

export const SurvolLié = {
  args: {
    hideLegend: true,
  },
  render: (args: DoughnutProps) => <SurvolLiéDemo {...args} />,
}

export const AvecFormatPersonnalisé = {
  args: {
    unit: 'ha',
    formatValue: (value: number) => Math.round(value).toLocaleString('fr-FR'),
    chartItems: [
      { data: 3093.456, label: 'Estives et landes', backgroundColor: '#B5E56D' },
      { data: 812.2, label: 'Prairies permanentes', backgroundColor: '#36A2EB' },
      { data: 0.4, label: 'Vergers', backgroundColor: '#FFCE56' },
    ],
  },
}
