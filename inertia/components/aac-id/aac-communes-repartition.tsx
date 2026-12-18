import { forwardRef, useMemo } from 'react'
import type { Chart as ChartJS } from 'chart.js'
import { orderBy } from 'lodash-es'
import { fr } from '@codegouvfr/react-dsfr'
import DataVisualization from '@codegouvfr/react-dsfr/picto/DataVisualization'

import EmptyPlaceholder from '~/ui/EmptyPlaceholder'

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

    // Les parts se rapportent à la surface de l'AAC : le reste revient aux communes que les
    // données ne détaillent pas, ou est hors de France pour une AAC transfrontalière
    const unlisted = useMemo(() => {
      const count = Math.max(0, communes.nb_communes - items.length)
      // Écart négligeable ignoré : il vient des arrondis des surfaces communales
      const remainingSurface =
        surface - listedSurface > surface * 0.001 ? surface - listedSurface : 0
      if (count === 0 && remainingSurface === 0) return undefined
      return {
        count,
        surface: remainingSurface,
        label: count > 0 ? `Communes non détaillées (${count})` : 'Hors des communes listées',
      }
    }, [communes.nb_communes, items.length, surface, listedSurface])

    if (items.length === 0) {
      return (
        <EmptyPlaceholder
          label="Aucune commune renseignée pour l'AAC."
          pictogram={DataVisualization}
        />
      )
    }

    return (
      <AacRepartitionDoughnutTable
        ref={ref}
        items={items}
        total={Math.max(surface, listedSurface)}
        labelColumn="Commune"
        extraColumns={[{ key: 'insee', label: 'INSEE' }]}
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
