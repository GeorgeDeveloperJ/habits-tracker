import { useEffect, useRef, useState } from 'react';
import { useHabits } from '../../context/useHabits';
import { runTrackerWrite } from '../../context/trackerWrite';
import type { Message } from '../../i18n/messages';
import { localDayKey } from '../../lib/dates';
import type { CycleProgressResponse, DailyLog, PlannedAction } from '../../services/api';

export interface TrackerFeedbackState {
  type: 'success' | 'error';
  message: string;
  values: (string | number)[];
}

export interface PendingTrackerWrite {
  confirmed: boolean;
  cycleId: string | undefined;
  matches: (snapshot: CycleProgressResponse) => boolean;
  onSaved?: () => void;
}

export interface TrackerWrites {
  busy: boolean;
  closing: boolean;
  startingSprint: boolean;
  run(job: {
    write: () => Promise<unknown>;
    matches: (snapshot: CycleProgressResponse) => boolean;
    errorMessage: Message;
    onSaved?: () => void;
  }): Promise<void>;
  notify(type: 'success' | 'error', message: Message, ...values: (string | number)[]): void;
  saveGoal(categoryId: string, targetDate: 'today' | 'tomorrow', text: string): Promise<void>;
  toggle(action: PlannedAction): Promise<void>;
  edit(action: PlannedAction, text: string): Promise<boolean>; // true when editing should end
  remove(actionId: string): Promise<void>;
  closeDay(log: DailyLog, savedMessage: Message, ...values: (string | number)[]): Promise<void>;
  startNextSprint(): Promise<void>;
}

interface UseTrackerWritesOptions {
  canMutateDisplayedDay: boolean;
  onDraftSaved: (categoryId: string, targetDate: 'today' | 'tomorrow', text: string) => void;
}

export function useTrackerWrites({ canMutateDisplayedDay, onDraftSaved }: UseTrackerWritesOptions) {
  const {
    activeCycle,
    yesterdayLog,
    todayLog,
    tomorrowLog,
    saveGoal,
    editGoal,
    removeGoal,
    closeDay,
    startSprint,
    refreshProgress,
  } = useHabits();

  const writing = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pendingWrite, setPendingWrite] = useState<PendingTrackerWrite | null>(null);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [draftDay, setDraftDay] = useState(() => localDayKey());
  const [rollover, setRollover] = useState<string | null>(null);
  const [isWritingAction, setIsWritingAction] = useState(false);
  const [isClosingDay, setIsClosingDay] = useState(false);
  const [isRollingOver, setIsRollingOver] = useState(false);
  const [feedback, setFeedback] = useState<TrackerFeedbackState | null>(null);

  const busy = Boolean(pendingWrite) || isWritingAction || isClosingDay || isRollingOver;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (type: 'success' | 'error', message: string, ...values: (string | number)[]) => {
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    const notification: TrackerFeedbackState = { type, message, values };
    setFeedback(notification);
    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setFeedback((prev) => (prev === notification ? null : prev));
    }, 3500);
  };

  const notify: TrackerWrites['notify'] = (type, message, ...values) => {
    showToast(type, message, ...values);
  };

  const execute = async (
    job: {
      write: () => Promise<unknown>;
      matches: (snapshot: CycleProgressResponse) => boolean;
      errorMessage: Message;
      onSaved?: () => void;
    },
    kind: 'action' | 'close' = 'action'
  ) => {
    if (pendingWrite || writing.current) return;
    try {
      writing.current = true;
      if (kind === 'close') {
        setIsClosingDay(true);
      } else {
        setIsWritingAction(true);
      }
      const result = await runTrackerWrite(job.write, async () => {
        if (!(await refreshProgress())) throw new Error('Cycle unavailable');
      });
      if (result === 'saved') {
        job.onSaved?.();
      } else {
        setPendingWrite({
          confirmed: result === 'saved-stale',
          cycleId: activeCycle?.id,
          matches: job.matches,
          onSaved: job.onSaved,
        });
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast('error', msg || job.errorMessage);
    } finally {
      writing.current = false;
      if (kind === 'close') {
        setIsClosingDay(false);
      } else {
        setIsWritingAction(false);
      }
    }
  };

  const run: TrackerWrites['run'] = (job) => execute(job, 'action');

  const refreshWriteStatus = async () => {
    if (!pendingWrite || refreshingStatus) return;
    setRefreshingStatus(true);
    try {
      const snapshot = await refreshProgress();
      if (!snapshot) throw new Error('Cycle unavailable');
      if (
        pendingWrite.confirmed ||
        (pendingWrite.cycleId === snapshot.stats.cycleId && pendingWrite.matches(snapshot))
      ) {
        pendingWrite.onSaved?.();
      } else {
        showToast('error', 'The change is not in the latest server state. Review it before retrying.');
      }
      setPendingWrite(null);
    } catch {
      showToast('error', 'Unable to refresh status. Check your connection and try again.');
    } finally {
      setRefreshingStatus(false);
    }
  };

  const handleSaveGoal: TrackerWrites['saveGoal'] = async (categoryId, targetDate, rawText) => {
    const text = rawText.trim();
    if (!text || pendingWrite || writing.current) return;
    const currentDay = localDayKey();
    if (draftDay !== currentDay) {
      setRollover(currentDay);
      return;
    }
    const targetLog = targetDate === 'today' ? todayLog : tomorrowLog;

    await run({
      write: () => saveGoal(categoryId, text, targetDate, targetLog?.id),
      matches: (snapshot) => {
        const log = targetDate === 'today' ? snapshot.todayLog : snapshot.tomorrowLog;
        return Boolean(
          log?.plans.some((plan) => plan.categoryId === categoryId && plan.description === text)
        );
      },
      errorMessage: 'Unable to save goal.',
      onSaved: () => {
        onDraftSaved(categoryId, targetDate, text);
        showToast('success', targetDate === 'today' ? "Today's goal added." : "Tomorrow's pillar planned.");
      },
    });
  };

  const handleToggle: TrackerWrites['toggle'] = async (action) => {
    const canToggle =
      action.logId === yesterdayLog?.id
        ? !yesterdayLog.isClosed
        : canMutateDisplayedDay;
    if (!canToggle || pendingWrite || writing.current) return;
    await run({
      write: () => editGoal(action.id, { isCompleted: !action.isCompleted }),
      matches: (snapshot) =>
        snapshot.logs.some((log) =>
          log.plans.some((plan) => plan.id === action.id && plan.isCompleted === !action.isCompleted)
        ),
      errorMessage: 'Failed to update status.',
    });
  };

  const handleEdit: TrackerWrites['edit'] = async (action, rawText) => {
    if (pendingWrite || writing.current) return false;
    const trimmed = rawText.trim();
    if (!trimmed) {
      showToast('error', 'Goal description cannot be empty.');
      return false;
    }
    if (trimmed === action.description) {
      return true;
    }
    let saved = false;
    await run({
      write: () => editGoal(action.id, { description: trimmed }),
      matches: (snapshot) =>
        snapshot.logs.some((log) =>
          log.plans.some((plan) => plan.id === action.id && plan.description === trimmed)
        ),
      errorMessage: 'Failed to edit goal.',
      onSaved: () => {
        saved = true;
        showToast('success', 'Goal updated.');
      },
    });
    return saved;
  };

  const handleRemove: TrackerWrites['remove'] = async (actionId) => {
    if (pendingWrite || writing.current) return;
    await run({
      write: () => removeGoal(actionId),
      matches: (snapshot) => !snapshot.logs.some((log) => log.plans.some((plan) => plan.id === actionId)),
      errorMessage: 'Failed to remove goal.',
      onSaved: () => showToast('success', 'Goal removed.'),
    });
  };

  const handleCloseDay: TrackerWrites['closeDay'] = async (log, savedMessage, ...values) => {
    if (pendingWrite || writing.current) return;
    await execute(
      {
        write: () => closeDay(log.id),
        matches: (snapshot) => snapshot.logs.some((item) => item.id === log.id && item.isClosed),
        errorMessage: 'Unable to close the day.',
        onSaved: () => showToast('success', savedMessage, ...values),
      },
      'close'
    );
  };

  const handleStartNextSprint: TrackerWrites['startNextSprint'] = async () => {
    if (pendingWrite || writing.current) return;
    try {
      writing.current = true;
      setIsRollingOver(true);
      await startSprint();
      showToast('success', 'New 31-Day Sprint initialized!');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast('error', msg || 'Failed to roll over sprint.');
    } finally {
      writing.current = false;
      setIsRollingOver(false);
    }
  };

  const acceptRollover = () => {
    if (!rollover) return;
    setDraftDay(rollover);
    setRollover(null);
  };

  const writes: TrackerWrites = {
    busy,
    closing: isClosingDay,
    startingSprint: isRollingOver,
    run,
    notify,
    saveGoal: handleSaveGoal,
    toggle: handleToggle,
    edit: handleEdit,
    remove: handleRemove,
    closeDay: handleCloseDay,
    startNextSprint: handleStartNextSprint,
  };

  return {
    writes,
    feedback,
    dismissFeedback: () => setFeedback(null),
    pendingWrite,
    refreshingStatus,
    refreshWriteStatus,
    draftDay,
    rollover,
    acceptRollover,
  };
}
