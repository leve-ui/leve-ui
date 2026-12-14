import {
  createContextId,
  type QRL,
  type ReadonlySignal,
  type Signal,
  useContext,
} from '@builder.io/qwik';
import type { DateInputSegmentsState, DateInputSegmentType } from './date-utils';

export type DateInputState = 'empty' | 'partial' | 'filled';

export interface DateInputIds {
  root: string;
  label: string;
}

export interface DateInputContext {
  ids: DateInputIds;
  rootRef: Signal<HTMLElement | undefined>;
  value: ReadonlySignal<string | null>;
  segments: DateInputSegmentsState;
  state: ReadonlySignal<DateInputState>;
  locale: ReadonlySignal<string>;
  min: ReadonlySignal<string | undefined>;
  max: ReadonlySignal<string | undefined>;
  placeholderDate: ReadonlySignal<string | undefined>;
  disabled: ReadonlySignal<boolean>;
  readOnly: ReadonlySignal<boolean>;
  required: ReadonlySignal<boolean>;
  invalid: ReadonlySignal<boolean>;
  setSegment$: QRL<(type: DateInputSegmentType, value: number | null) => Promise<void>>;
  setSegments$: QRL<(next: DateInputSegmentsState) => Promise<void>>;
  reset$: QRL<() => Promise<void>>;
}

export type { DateInputSegmentsState };

export const dateInputContextId = createContextId<DateInputContext>('leve-ui.date-input');

/**
 * Returns the nearest `DateInput.Root` context.
 */
export const useDateInput = (): DateInputContext => useContext(dateInputContextId);
