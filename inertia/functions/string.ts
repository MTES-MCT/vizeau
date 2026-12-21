import { truncate } from 'lodash-es'

export const truncateStr = (str: string, length: number): string => {
  if (str.length <= length) {
    return str
  }
  return truncate(str, { length })
}

const listFormat = new Intl.ListFormat('fr')

/** « le cadmium, le cuivre et les fluorures » */
export const formatList = (items: string[]): string => listFormat.format(items)

/** « 1 parcelle », « 3 parcelles » : le nombre suivi de la forme accordée. */
export const pluralize = (count: number, singular: string, plural: string): string =>
  `${count.toLocaleString('fr-FR')} ${count > 1 ? plural : singular}`
