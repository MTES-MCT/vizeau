import ListItem from '~/ui/ListItem'
import type { Data } from '@generated/data'
import { formatDateFr } from '~/functions/date'
import { useTimeZone } from '~/hooks/use_time_zone'

export type ProjetsListProps = {
  projets: Data.Project[]
  projetStatuts: Record<string, { label: string; iconId: string }>
}

export default function ProjetsList({ projets, projetStatuts }: ProjetsListProps) {
  const timeZone = useTimeZone()
  return projets.map((projet, index) => {
    const {
      id,
      name,
      description,
      actionType,
      status,
      parcelles = [],
      captages = [],
      exploitations = [],
      closedAt,
      updatedAt,
    } = projet

    return (
      <div key={id} className="fr-mt-2w">
        <ListItem
          title={name}
          tags={[
            {
              label: actionType || "Type d'action non renseigné",
            },
          ]}
          subtitle={
            description && status !== 'completed' && status !== 'abandoned' && `→ ${description}`
          }
          hideTooltip
          additionalInfos={{
            iconId: projetStatuts[status].iconId,
            message: projetStatuts[status].label,
          }}
          metas={[
            {
              content: ['completed', 'abandoned'].includes(status)
                ? `Clôturé le ${formatDateFr(closedAt || updatedAt, timeZone)}`
                : `Mis à jour le ${formatDateFr(updatedAt, timeZone)}`,
              iconId: 'fr-icon-time-line',
            },
            ...(parcelles.length > 0
              ? [
                  {
                    content: `${parcelles.length} parcelle${parcelles.length > 1 ? 's' : ''}`,
                    iconId: 'fr-icon-collage-line',
                  },
                ]
              : []),
            ...(captages.length > 0
              ? [
                  {
                    content: `${captages.length} installation${captages.length > 1 ? 's' : ''}`,
                    iconId: 'fr-icon-drop-line',
                  },
                ]
              : []),
            ...(exploitations.length > 0
              ? [
                  {
                    content: `${exploitations.length} exploitation${exploitations.length > 1 ? 's' : ''}`,
                    iconId: 'fr-icon-map-pin-user-line',
                  },
                ]
              : []),
          ]}
          priority={index % 2 === 1 ? 'secondary' : 'primary'}
          linkProps={{ href: `/projets/${id}` }}
        />
      </div>
    )
  })
}
