import { useEffect, useState } from 'react'
import { getHealth, type ApiHealth } from '../services/api'

export function HomePage() {
  const [health, setHealth] = useState<ApiHealth | null>(null)

  useEffect(() => {
    getHealth().then(setHealth).catch(() => setHealth({ status: 'offline' }))
  }, [])

  return (
    <main>
      <h1>Ruby Survivors</h1>
      <p>Estrutura inicial pronta.</p>
      <small>API: {health?.status ?? 'verificando...'}</small>
    </main>
  )
}
