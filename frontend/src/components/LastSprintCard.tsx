import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n/useLanguage';
import { pickLastSprint } from '../lib/lastSprint';
import { fetchCycleHistory, type CycleHistoryItem } from '../services/api';
import { ButtonLink } from './ui/button';

export const LastSprintCard: React.FC = () => {
  const { t, formatPercent } = useLanguage();
  const [lastSprint, setLastSprint] = useState<CycleHistoryItem | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchCycleHistory(undefined, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setLastSprint(pickLastSprint(page.data));
      })
      .catch(() => {
        // Ignore history load failures so starting a sprint is unaffected.
      });
    return () => controller.abort();
  }, []);

  if (!lastSprint) return null;

  return (
    <div className="flex flex-col gap-3 rounded-[28px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="min-w-0">
        <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {t('Your last sprint')}
        </p>
        <p className="mt-1 text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
          {t(
            '{0} complete · {1} of 31 days closed',
            formatPercent(lastSprint.summary.overallCompletionRate),
            lastSprint.summary.closedDays
          )}
        </p>
      </div>

      <ButtonLink
        to={`/analytics?cycle=${encodeURIComponent(lastSprint.id)}`}
        variant="secondary"
        size="sm"
        className="w-fit shrink-0"
      >
        {t('See its stats')}
        <ArrowRight className="h-3.5 w-3.5" />
      </ButtonLink>
    </div>
  );
};
