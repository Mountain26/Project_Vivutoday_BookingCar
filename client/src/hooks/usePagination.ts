import { useState } from "react";

/** Keep filtering separate so every result remains reachable, including after deletion. */
export function usePagination<T>(
  items: readonly T[],
  pageSize: number,
  resetKey = "",
) {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  if (state.key !== resetKey || state.page > totalPages) {
    setState({ key: resetKey, page: state.key !== resetKey ? 1 : totalPages });
  }
  const page = state.key === resetKey ? Math.min(state.page, totalPages) : 1;
  const onPageChange = (next: number) =>
    setState({ key: resetKey, page: Math.max(1, Math.min(next, totalPages)) });
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    total: items.length,
    page,
    pageSize,
    onPageChange,
  };
}
