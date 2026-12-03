import { forwardRef, useMemo } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { orderBy } from 'lodash-es'
import { fr } from '@codegouvfr/react-dsfr'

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

export type AacCommunesRepartitionProps = {
  communes: {
    nb_communes: number
    communes: Record<string, CommuneInfo>
  }
  surface: number
}

export default forwardRef<ChartJS<'doughnut'> | undefined, AacCommunesRepartitionProps>(
  function AacCommunesRepartition({ communes, surface }, ref) {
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

    const listedSurface = items.reduce((sum, item) => sum + item.surface, 0)

    // Les données ne détaillent pas toujours toutes les communes : le reste de la surface de
    // l'AAC leur revient
    const unlisted = useMemo(() => {
      const count = communes.nb_communes - items.length
      if (count <= 0) return undefined
      return {
        count,
        surface: Math.max(0, surface - listedSurface),
        label: `Communes non détaillées (${count})`,
      }
    }, [communes.nb_communes, items.length, surface, listedSurface])

    const total = listedSurface + (unlisted?.surface ?? 0)

    return (
      <AacRepartitionDoughnutTable
        ref={ref}
        items={items}
        total={total}
        labelColumn="Commune"
        extraColumns={[{ key: 'insee', label: 'INSEE', width: '110px', sortable: true }]}
        otherLabel={(count) => `Autres communes (${count})`}
        countLabel={(count) => `${count} commune${count > 1 ? 's' : ''}`}
        centerLabel={{ value: `${formatHectares(surface)} ha`, caption: "surface de l'AAC" }}
        unlisted={unlisted}
        search={{
          placeholder: 'Rechercher une commune ou un code INSEE',
          matches: (item, query) =>
            item.label.toLowerCase().includes(query) || item.id.toLowerCase().includes(query),
        }}
      />
    )
  }
)
