import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { translateFeedback } from '../../i18n/messages';
import { useLanguage } from '../../i18n/useLanguage';
import { Button } from '../ui/button';
import type { PendingTrackerWrite, TrackerFeedbackState } from './useTrackerWrites';

interface TrackerNoticesProps {
  pendingWrite: PendingTrackerWrite | null;
  refreshingStatus: boolean;
  onRefreshStatus: () => void;
  draftDay: string;
  rollover: string | null;
  onAcceptRollover: () => void;
}

export const TrackerNotices: React.FC<TrackerNoticesProps> = ({
  pendingWrite,
  refreshingStatus,
  onRefreshStatus,
  draftDay,
  rollover,
  onAcceptRollover,
}) => {
  const { t } = useLanguage();

  return (
    <>
      {pendingWrite && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border p-4">
          <p>
            {t(
              pendingWrite.confirmed
                ? 'Saved. Refresh to see the latest progress.'
                : 'Save status is unknown. Refresh before retrying.'
            )}
          </p>
          <Button type="button" onClick={onRefreshStatus} disabled={refreshingStatus}>
            {t('Refresh status')}
          </Button>
        </div>
      )}
      {rollover && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border p-4">
          <p>{t('Your drafts were started on {0} UTC. Today is now {1} UTC.', draftDay, rollover)}</p>
          <Button type="button" onClick={onAcceptRollover}>
            {t('Use drafts for the new day')}
          </Button>
        </div>
      )}
    </>
  );
};

interface TrackerFeedbackProps {
  feedback: TrackerFeedbackState | null;
  onDismiss: () => void;
}

export const TrackerFeedback: React.FC<TrackerFeedbackProps> = ({ feedback, onDismiss }) => {
  const { language, t } = useLanguage();

  if (!feedback) return null;

  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-[24px] border px-4 py-3 text-sm font-medium ${
        feedback.type === 'success'
          ? 'border-complete/50 bg-complete/15 text-[#121212] dark:border-complete/35 dark:bg-complete/15 dark:text-complete'
          : 'border-[#DC2626]/35 bg-[#DC2626]/10 text-[#DC2626] dark:border-[#F87171]/35 dark:bg-[#F87171]/15 dark:text-[#F87171]'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {feedback.type === 'success' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0" />
        )}
        <span>{translateFeedback(language, feedback.message, ...feedback.values)}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('Dismiss notification')}
        className="flex h-7 w-7 items-center justify-center rounded-full opacity-75 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
