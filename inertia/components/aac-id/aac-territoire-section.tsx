import SectionCard from '~/ui/SectionCard'
import ResumeCard from '~/ui/ResumeCard'
import { formatHectares } from '~/functions/surface'

export type AacTerritoireSectionProps = {
  surface: number
  nb_captages_actifs: number | null
  nb_parcelles: number | null
}

export default function AacTerritoireSection({
  surface,
  nb_captages_actifs,
  nb_parcelles,
}: AacTerritoireSectionProps) {
  return (
    <SectionCard title="Synthèse" titleAs="h3" bordered={false}>
      <div className="@container">
        <div className="grid w-full gap-3 grid-cols-1 @2xl:grid-cols-3">
          <ResumeCard
            title="Surface totale (ha)"
            iconId="fr-icon-ruler-line"
            value={surface != null ? formatHectares(surface) : '—'}
            priority="secondary"
          />
          <ResumeCard
            title="Points actifs"
            iconId="fr-icon-drop-line"
            value={nb_captages_actifs}
            priority="secondary"
          />
          <ResumeCard
            title="Parcelles agricoles"
            iconId="fr-icon-collage-line"
            value={nb_parcelles != null ? nb_parcelles.toLocaleString('fr-FR') : '—'}
            priority="secondary"
          />
        </div>
      </div>
    </SectionCard>
  )
}
