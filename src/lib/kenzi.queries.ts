import { queryOptions } from '@tanstack/react-query';
import { loadContent } from './kenzi.functions';
export const contentQuery = queryOptions({ queryKey: ['kenzi-content'], queryFn: () => loadContent(), staleTime: 60_000 });
