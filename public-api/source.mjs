// Existing public feeds only. Never point these at a private adapter.
const daily = 'https://script.google.com/macros/s/AKfycbxOueEMNf46c9RO7VA1Y2i7sWOQkJCnGT-WNMjfSqImYhoqNrMCRqZ7t_hsGyoUxmOd/exec'
const lifetime = 'https://script.google.com/macros/s/AKfycbyPQznk53znPQ8TgGTcK9tuwq-Vw5deN1YRpbmTHb0OOKHwTu9b1XBJqQuGh7PXh6pKHA/exec'

export async function read(view, year) {
  const url = new URL(view === 'lifetime' ? lifetime : daily)
  if (view !== 'lifetime') url.searchParams.set('view', view)
  if (year) url.searchParams.set('year', String(year))
  const response = await fetch(url, {signal:AbortSignal.timeout(25000)})
  if (!response.ok) throw new Error('Public feed unavailable')
  return response.json()
}
