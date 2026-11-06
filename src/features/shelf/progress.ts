/** 0-100 progress, rounded; null when the edition's page total is unknown. */
export function progressPercent(
  currentPage: number,
  totalPages: number | null | undefined,
): number | null {
  if (
    totalPages === null ||
    totalPages === undefined ||
    !Number.isFinite(totalPages) ||
    totalPages <= 0
  ) {
    return null;
  }

  const page = Number.isFinite(currentPage) ? Math.max(0, currentPage) : 0;
  return Math.min(100, Math.max(0, Math.round((page / totalPages) * 100)));
}
