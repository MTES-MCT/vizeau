import { forwardRef, useMemo } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { orderBy } from 'lodash-es'
import { fr } from '@codegouvfr/react-dsfr'

import ChartFrame from '~/ui/Charts/ChartFrame'
import { formatHectares } from '~/functions/surface'
import AacRepartitionDoughnutTable, {
  OTHER_COLOR,
  type RepartitionItem,
} from './aac-repartition-doughnut-table'
import type { CommuneInfo } from '#types/aac'

const DSFR_OPTIONS = fr.colors.getHex({ isDark: false }).options

const COMMUNE_COLORS = [
  DSFR_OPTIONS.blueFrance.sun113_625.default,
  DSFR_OPTIONS.blueCumulus.main526.default,
  DSFR_OPTIONS.greenMenthe.main548.default,
  DSFR_OPTIONS.greenBourgeon.main640.default,
  DSFR_OPTIONS.greenTilleulVerveine.main707.default,
  DSFR_OPTIONS.yellowMoutarde.main679.default,
  DSFR_OPTIONS.orangeTerreBattue.main645.default,
  DSFR_OPTIONS.purpleGlycine.main494.default,
  DSFR_OPTIONS.blueEcume.main400.default,
]

// Source à confirmer : reprise du prototype, non vérifiée
const COMMUNES_SOURCE = 'Source : référentiel des AAC et découpage communal'

export type AacCommunesRepartitionProps = {
  communes: {
    nb_communes: number
    communes: Record<string, CommuneInfo>
  }
  surface: number
  onExport?: () => void
}

export default forwardRef<ChartJS<'doughnut'> | undefined, AacCommunesRepartitionProps>(
  function AacCommunesRepartition({ communes, surface, onExport }, ref) {
    const items = useMemo((): RepartitionItem[] => {
      const sorted = orderBy(
        Object.entries(communes.communes).map(([nom, info]) => ({ nom, ...info })),
        'surface',
        'desc'
      )
      return sorted.map((commune, index) => ({
        id: commune.code_insee || commune.nom,
        label: commune.nom,
        surface: commune.surface,
        color: COMMUNE_COLORS[index] ?? OTHER_COLOR,
        cells: { insee: commune.code_insee },
      }))
    }, [communes])

    // Les parts portent sur la somme des surfaces des communes
    const total = items.reduce((sum, item) => sum + item.surface, 0)
    const topCount = Math.min(items.length, COMMUNE_COLORS.length)
    const topShare =
      total > 0
        ? (items.slice(0, topCount).reduce((sum, item) => sum + item.surface, 0) / total) * 100
        : 0

    const title =
      items.length > COMMUNE_COLORS.length
        ? `Les ${topCount} communes les plus étendues couvrent ${Math.round(topShare)} % de l'AAC`
        : items.length > 0
          ? `${items[0].label} couvre ${Math.round((items[0].surface / total) * 100)} % de l'AAC`
          : "Aucune commune renseignée pour l'AAC"

    return (
      <ChartFrame
        title={title}
        subtitle="Part de la surface de l'AAC par commune (hectares)"
        source={COMMUNES_SOURCE}
        onExport={onExport}
        exportLabel="Télécharger le graphique"
      >
        <AacRepartitionDoughnutTable
          ref={ref}
          items={items}
          total={total}
          labelColumn="Commune"
          extraColumns={[{ key: 'insee', label: 'INSEE', width: '110px', sortable: true }]}
          otherLabel={(count) => `Autres communes (${count})`}
          countLabel={(count) => `${count} commune${count > 1 ? 's' : ''}`}
          centerLabel={{ value: `${formatHectares(surface)} ha`, caption: "surface de l'AAC" }}
          search={{
            placeholder: 'Rechercher une commune ou un code INSEE',
            matches: (item, query) =>
              item.label.toLowerCase().includes(query) || item.id.toLowerCase().includes(query),
          }}
        />
      </ChartFrame>
    )
  }
)
