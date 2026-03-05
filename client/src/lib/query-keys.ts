/**
 * Central query key factory. Use these keys in your custom query hooks
 * so cache invalidation and prefetching stay consistent.
 *
 * Add new keys here as you add new API surfaces, e.g.:
 *   users: {
 *     all: () => ['users'] as const,
 *     detail: (id: string) => ['users', id] as const,
 *     list: (filters: UserFilters) => ['users', 'list', filters] as const,
 *   },
 */
export const queryKeys = {
  example: {
    all: () => ['example'] as const,
    detail: (id: string) => ['example', id] as const,
  },
} as const
