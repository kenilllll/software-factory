/** Pure wording and timing for a trace: which stages show, their state and their time. */
import type { RunStatus } from '#contracts/api/console.ts';
import type { TraceStage, TraceView } from '#contracts/api/trace.ts';
import { STAGES } from './stages.ts';

export const STATE_WORD: Record<RunStatus, string> = {
  done: 'Done',
  failed: 'Failed',
  paused: 'Paused',
  stopped: 'Stopped',
  waiting: 'Waiting for a person',
  working: 'Working',
};

export const isLive = (status: RunStatus) => ['working', 'waiting', 'paused'].includes(status);

export function headline(view: TraceView): string {
  const { name } = STAGES[view.current];
  if (view.status === 'done') return `Worked through ${reachedStages(view).length} stages`;
  if (view.status === 'stopped') return `Stopped at ${name}`;
  if (view.status === 'failed') return `Failed at ${name}`;
  if (view.status === 'paused') return `Paused at ${name}`;
  if (view.status === 'waiting') return `${name}: waiting for a person`;
  return `${name}: the factory is working`;
}

export const reachedStages = (view: TraceView) =>
  view.stages.filter((stage) => stage.state !== 'todo' || stage.id === view.current);

export const stateOf = (view: TraceView, stage: TraceStage): RunStatus =>
  stage.id === view.current ? view.status : 'done';

/** The server's `seconds` stops at the newest event, so the running stage adds the time since. */
export function secondsOf(view: TraceView, stage: TraceStage, elapsed: number): number {
  const running = stage.id === view.current && ['working', 'waiting'].includes(view.status);
  if (!running) return stage.seconds;
  if (view.estimate) return view.estimate.spentSeconds + elapsed;
  if (!stage.startedAt || stage.tries > 1) return stage.seconds + elapsed;
  return (Date.parse(view.now) - Date.parse(stage.startedAt)) / 1000 + elapsed;
}

export function mmss(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  if (whole < 3600) {
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  }
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
