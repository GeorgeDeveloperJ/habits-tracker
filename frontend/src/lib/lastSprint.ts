import type { CycleHistoryItem } from '../services/api';

export function pickLastSprint(cycles: CycleHistoryItem[]): CycleHistoryItem | null {
  return cycles.find((cycle) => cycle.summary.daysLogged > 0) ?? null;
}
