import { fr } from '@codegouvfr/react-dsfr'
import { useIsDark } from './use_is_dark'

/** Chart.js dessine dans un canvas, qui ne lit pas les variables CSS du DSFR : il lui faut les valeurs du thème. */
export function useChartColors() {
  const { text, border, background, artwork } = fr.colors.getHex({ isDark: useIsDark() }).decisions

  return {
    text: text.mention.grey.default,
    grid: border.default.grey.default,
    tooltip: {
      backgroundColor: background.overlap.grey.default,
      titleColor: text.title.grey.default,
      bodyColor: text.title.grey.default,
      borderColor: border.default.grey.default,
    },
    conforme: background.actionHigh.blueFrance.default,
    norme: background.flat.error.default,
    alerte: artwork.minor.yellowMoutarde.default,
  }
}
