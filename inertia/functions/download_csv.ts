function getFilenameFromDisposition(disposition: string | null) {
  if (!disposition) return 'export.csv'

  const utf8Filename = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  if (utf8Filename) {
    return decodeURIComponent(utf8Filename)
  }

  return disposition.match(/filename="?([^";]+)"?/i)?.[1] ?? 'export.csv'
}

export async function downloadCsv(url: string) {
  const response = await fetch(url, {
    credentials: 'same-origin',
  })

  if (!response.ok) {
    throw new Error(`Erreur lors de l'export : ${response.status} ${response.statusText}`)
  }

  downloadBlob(
    await response.blob(),
    getFilenameFromDisposition(response.headers.get('Content-Disposition'))
  )
}

export function downloadBlob(blob: Blob, filename: string) {
  const objectUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = objectUrl
  link.download = filename
  link.style.display = 'none'

  document.body.append(link)
  link.click()
  link.remove()

  window.setTimeout(() => {
    window.URL.revokeObjectURL(objectUrl)
  }, 1000)
}
