import { useState } from 'react'

import { downloadCsv } from '~/functions/download_csv'

export function useDownloadCsv() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const download = (url: string) => {
    setIsLoading(true)
    setError(null)
    downloadCsv(url)
      .catch((cause) => {
        console.error(cause)
        setError('Le téléchargement a échoué. Réessayez dans quelques instants.')
      })
      .finally(() => setIsLoading(false))
  }

  return { download, isLoading, error }
}
