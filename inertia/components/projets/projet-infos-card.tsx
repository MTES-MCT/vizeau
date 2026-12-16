import SectionCard from '~/ui/SectionCard'
import LabelInfo from '~/ui/LabelInfo'
import type { Data } from '@generated/data'
import { formatDateFr } from '~/functions/date'
import { useTimeZone } from '~/hooks/use_time_zone'
import CustomTag from '~/ui/CustomTag'

const projetStatuts = {
  to_be_started: {
    label: 'À démarrer',
    iconId: 'fr-icon-flag-line',
    color: '#e8edff',
  },
  current: {
    label: 'En cours',
    iconId: 'fr-icon-play-line',
    color: '#f5f5fe',
  },
  completed: {
    label: 'Terminé',
    iconId: 'fr-icon-calendar-check-line',
    color: '#b8fec9',
  },
  abandoned: {
    label: 'Abandonné',
    iconId: 'fr-icon-error-line',
    color: '#ffe9e9',
  },
}

export default function ProjetInfosCard({ projet }: { projet: Data.Project }) {
  const { status, actionType, createdAt, closedAt, updatedAt } = projet
  const timeZone = useTimeZone()

  return (
    <SectionCard title="Informations générales" icon="fr-icon-pass-pending-line" size="small">
      {projetStatuts[status] ? (
        <CustomTag
          iconId={projetStatuts[status].iconId}
          label={projetStatuts[status].label}
          color={projetStatuts[status].color}
        />
      ) : null}

      <div className="flex flex-col gap-1 fr-mt-2v">
        <LabelInfo label="Créé le" info={formatDateFr(createdAt, timeZone)} />
        <LabelInfo label="Mis à jour le" info={formatDateFr(updatedAt, timeZone)} />
        {closedAt && <LabelInfo label="Clôturé le" info={formatDateFr(closedAt, timeZone)} />}
        <LabelInfo
          label="Type d'action"
          info={<CustomTag label={actionType || 'Non renseigné'} color="rgb(186, 217, 247)" />}
        />
      </div>
    </SectionCard>
  )
}
