import { useInfiniteQuery } from '@tanstack/react-query';

/** A list paged with the API's cursors. */
export function usePaged<T>(
  key: readonly unknown[],
  load: (cursor: string | undefined) => Promise<{ items: T[]; nextCursor: string | null }>,
) {
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => load(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  return { query, rows: query.data?.pages.flatMap((p) => p.items) ?? [] };
}
