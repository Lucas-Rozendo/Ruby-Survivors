export type ApiHealth = {
  status: string
}

export async function getHealth(): Promise<ApiHealth> {
  const response = await fetch('/api/health')

  if (!response.ok) {
    throw new Error('Falha ao consultar a API')
  }

  return response.json() as Promise<ApiHealth>
}

