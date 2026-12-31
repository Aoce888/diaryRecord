export function positiveInteger(value: string | null, fallback: number, maximum: number) {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? Math.min(number, maximum) : fallback;
}

export function pageFromInput(value: string, totalPages: number): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const number = Number(value);
  if (!Number.isSafeInteger(number)) return null;
  return Math.max(1, Math.min(number, Math.max(1, totalPages)));
}

export function visiblePages(current: number, total: number): (number | "gap")[] {
  const last = Math.max(1, total);
  if (last <= 7) return Array.from({ length: last }, (_, index) => index + 1);
  const pages = new Set([1, last, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach(page => pages.add(page));
  if (current >= last - 2) [last - 3, last - 2, last - 1].forEach(page => pages.add(page));
  const sorted = [...pages].filter(page => page >= 1 && page <= last).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((page, index) => {
    if (index && page - sorted[index - 1] > 1) result.push("gap");
    result.push(page);
  });
  return result;
}
