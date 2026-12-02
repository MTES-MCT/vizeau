import SectionCard from '~/ui/SectionCard'
import ResumeCard from '~/ui/ResumeCard'
import { formatHectares } from '~/functions/surface'

export type AacTerritoireSectionProps = {
  surface: number
  nb_captages_actifs: number | null
  nb_parcelles: number
}

/** Synthèse du territoire de l'AAC : surface, points de prélèvement actifs, parcelles. */
export default function AacTerritoireSection({
  surface,
  nb_captages_actifs,
  nb_parcelles,
}: AacTerritoireSectionProps) {
  return (
    <SectionCard title="Synthèse" caption="RPG 2024">
      <div className="grid w-full gap-2 grid-cols-1 md:grid-cols-3">
        <ResumeCard
          title="Surface totale"
          iconId="fr-icon-ruler-line"
          label="hectares"
          value={surface != null ? formatHectares(surface) : '—'}
          priority="secondary"
        />
        <ResumeCard
          title="Points de prélèvement actifs"
          iconId="fr-icon-drop-line"
          value={nb_captages_actifs}
          priority="secondary"
        />
        <ResumeCard
          title="Parcelles agricoles"
          iconId="fr-icon-collage-line"
          value={nb_parcelles.toLocaleString('fr-FR')}
          priority="secondary"
        />
      </div>
    </SectionCard>
  )
}
