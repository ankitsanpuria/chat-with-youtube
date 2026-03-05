import { QueryClient } from '@tanstack/react-query'

const defaultStaleTime = 1000 * 60 * 5 // 5 minutes

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: defaultStaleTime,
      refetchOnWindowFocus: false,
    },
  },
})
