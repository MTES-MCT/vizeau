import type { Data } from '@generated/data'
import SectionCard from '~/ui/SectionCard'
import EmptyPlaceholder from '~/ui/EmptyPlaceholder'
import CustomTag from '~/ui/CustomTag'
import { Card } from '@codegouvfr/react-dsfr/Card'

import MetasList from '~/ui/MetasList'
import { formatDateFr } from '~/functions/date'
import { useTimeZone } from '~/hooks/use_time_zone'
export type ProjetsEnCoursProps = {
  projets: Data.Project[]
}

function getNextStep(steps: Data.ProjectStep[]): Data.ProjectStep | undefined {
  return steps
    .filter(
      (step): step is Data.ProjectStep & { date: string } => !step.isValidated && step.date !== null
    )
    .sort((a, b) => a.date.localeCompare(b.date))[0]
}

export default function ProjetsEnCours({ projets }: ProjetsEnCoursProps) {
  const timeZone = useTimeZone()
  return (
    <SectionCard title="Projets en cours" size="small" actionLabel="Voir tous les projets">
      {projets.length > 0 ? (
        <div className="fr-grid-row fr-grid-row--gutters">
          {projets.map(
            ({
              id,
              name,
              description,
              actionType,
              steps = [],
              exploitations = [],
              updatedAt,
              parcelles = [],
              captages = [],
            }) => {
              const nextStep = getNextStep(steps)

              return (
                <div key={id} className="fr-col-6">
                  <Card
                    background
                    border
                    desc={description}
                    enlargeLink
                    linkProps={{
                      href: `/projets/${id}`,
                    }}
                    size="small"
                    title={name}
                    end={
                      <MetasList
                        size="xs"
                        metas={[
                          {
                            content: `${formatDateFr(updatedAt, timeZone)}`,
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
                                  content: `${captages.length} point${captages.length > 1 ? 's' : ''} de prélèvement`,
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
                      />
                    }
                    start={
                      <ul className="fr-badges-group">
                        <li>
                          <CustomTag label={actionType || "Type d'action non renseigné"} />
                        </li>
                      </ul>
                    }
                    detail={
                      nextStep ? (
                        <span className="block fr-mt-2v">&rarr; {nextStep.title}</span>
                      ) : undefined
                    }
                  />
                </div>
              )
            }
          )}
        </div>
      ) : (
        <EmptyPlaceholder label="Aucun projet en cours." />
      )}
    </SectionCard>
  )
}
