import { formatDateFr } from '~/functions/date'
import { useTimeZone } from '~/hooks/use_time_zone'
import LabelInfo from '~/ui/LabelInfo'
import SectionCard from '~/ui/SectionCard'
import { fr } from '@codegouvfr/react-dsfr'
import { getLogEntryAdditionalInfos, severityColorMap } from '~/functions/log_entries'
import type { Data } from '@generated/data'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { router } from '@inertiajs/react'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import { urlFor } from '~/client'
import { downloadCalendarEvent } from '~/functions/calendar'

export type LogEntryInformationCardProps = {
  userName?: string
  logEntry: Data.LogEntry
  exploitationId: string
}

export default function LogEntryInformationCard({
  userName,
  logEntry,
  exploitationId,
}: LogEntryInformationCardProps) {
  const timeZone = useTimeZone()
  const completeEntryLogModal = createModal({
    id: 'complete-entry-log-modal',
    isOpenedByDefault: false,
  })

  const additionalInfos = getLogEntryAdditionalInfos(logEntry)

  return (
    <SectionCard title="Informations générales" size={'small'} icon="fr-icon-info-line">
      <div className="flex flex-col gap-4">
        <LabelInfo
          icon="fr-icon-account-line"
          label="Auteur"
          info={userName || 'Utilisateur inconnu'}
        />
        <LabelInfo
          icon="fr-icon-calendar-line"
          label="Date de création"
          info={formatDateFr(logEntry.createdAt, timeZone)}
        />
      </div>
      {logEntry.date && (
        <div className="flex flex-col fr-mt-6w">
          <div className="items-start">
            <span
              className={`fr-icon-time-line fr-mr-1v shrink-0`}
              style={{ color: severityColorMap[additionalInfos.alert?.severity || 'infos'] }}
              aria-hidden="true"
            />
            <div className="flex-1 min-w-0">
              <p className={`fr-mb-0`}>
                <span
                  style={{ color: severityColorMap[additionalInfos.alert?.severity || 'infos'] }}
                >
                  {additionalInfos.message}
                </span>
                <br />
                <span
                  className={'fr-text--sm'}
                  style={{
                    color: fr.colors.decisions.text.mention.grey.default,
                  }}
                >
                  {additionalInfos.alert?.text}
                </span>
              </p>
            </div>
          </div>
          {logEntry.date && !logEntry.isCompleted && (
            <Button
              title="Marquer comme effectuée"
              iconId="fr-icon-check-line"
              style={{ width: '100%', justifyContent: 'center' }}
              nativeButtonProps={{
                onClick: completeEntryLogModal.open,
              }}
              className="fr-mt-2w"
            >
              Marquer comme effectuée
            </Button>
          )}

          {additionalInfos.alert?.severity !== 'error' && (
            <Button
              title="Ajouter à mon calendrier"
              iconId="fr-icon-calendar-event-line"
              priority="secondary"
              style={{ width: '100%', justifyContent: 'center' }}
              nativeButtonProps={{
                onClick: () => {
                  downloadCalendarEvent({
                    date: logEntry.date,
                    title: logEntry.title,
                    description: logEntry.notes,
                  })
                },
              }}
              className="fr-mt-2w"
            >
              Ajouter à mon calendrier
            </Button>
          )}

          <completeEntryLogModal.Component
            title=""
            size="large"
            buttons={[
              { children: 'Annuler', doClosesModal: true },
              {
                children: 'Marquer comme effectuée',
                onClick: () => {
                  router.post(urlFor('log_entries.complete', { exploitationId }), {
                    id: logEntry.id,
                  })
                },
              },
            ]}
          >
            <Alert
              severity="warning"
              title="Complétion d'une tâche planifiée"
              description="Vous êtes sur le point de marquer cette tâche comme effectuée, voulez-vous continuer ?"
            />
          </completeEntryLogModal.Component>
        </div>
      )}
    </SectionCard>
  )
}
