import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query-keys.ts'

/** Example response type – replace with your API shape */
type ExampleItem = {
  id: string
  title: string
}

async function fetchExample(id: string): Promise<ExampleItem> {
  const res = await fetch(`https://jsonplaceholder.typicode.com/posts/${id}`)
  if (!res.ok) throw new Error('Failed to fetch')
  const data = await res.json()
  return { id: String(data.id), title: data.title }
}

/**
 * Example custom query hook. Use this pattern for all queries:
 * - One hook per query (or per resource + variant).
 * - Hook encapsulates queryKey, queryFn, and options.
 * - Export only the hook; components use it for easy integration.
 */
export function useExampleQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.example.detail(id),
    queryFn: () => fetchExample(id),
    enabled: !!id,
  })
}
