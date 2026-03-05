# Query hooks

Every TanStack Query usage is a **custom hook** in this folder for easy reuse and a single place to change query keys, options, or API.

## Pattern

1. **Query keys** – Add keys in `src/lib/query-keys.ts` (e.g. `users.all()`, `users.detail(id)`).
2. **Hook** – Create `use-<resource>-query.ts` that calls `useQuery` with:
   - `queryKey` from `queryKeys`
   - `queryFn` that fetches (or calls an API module)
   - `enabled`, `staleTime`, etc. as needed
3. **Export** – Re-export the hook from `index.ts`.

## Example

```ts
// use-example-query.ts
export function useExampleQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.example.detail(id),
    queryFn: () => fetchExample(id),
    enabled: !!id,
  })
}
```

Usage in a component:

```tsx
const { data, isLoading, error } = useExampleQuery('1')
```

For mutations, use the same query keys in `queryClient.invalidateQueries({ queryKey: queryKeys.example.all() })` after success.
