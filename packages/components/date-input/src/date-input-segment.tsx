import { $, component$, type PropsOf, sync$, useContext, useSignal } from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { dateInputContextId } from './date-input-context';
import {
  type DateInputSegmentType,
  formatMonthValueText,
  formatSegmentValue,
  getDaysInMonth,
  getPlaceholderSegments,
  getSegmentLabel,
  parseIsoDate,
  parsePastedDate,
} from './date-utils';

export type DateInputSegmentProps = PropsOf<'span'> & {
  /** Which date field this spinbutton segment represents. */
  type: DateInputSegmentType;
  /**
   * Placeholder text displayed while the segment is empty.
   * @default 'yyyy' | 'mm' | 'dd'
   */
  placeholder?: string;
};

const DEFAULT_PLACEHOLDERS: Record<DateInputSegmentType, string> = {
  year: 'yyyy',
  month: 'mm',
  day: 'dd',
};

function getGroupSegments(element: HTMLElement): HTMLElement[] {
  const root = element.closest('[data-leve-date-input]');
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLElement>('[data-leve-date-input-segment]')).filter(
    (el) => el.closest('[data-leve-date-input]') === root,
  );
}

function findAdjacentEnabledSegment(
  segments: HTMLElement[],
  current: HTMLElement,
  delta: 1 | -1,
): HTMLElement | undefined {
  const index = segments.indexOf(current);
  if (index === -1) return undefined;
  for (let i = index + delta; i >= 0 && i < segments.length; i += delta) {
    if (!segments[i].hasAttribute('data-disabled')) {
      return segments[i];
    }
  }
  return undefined;
}

type DateInputSegmentElement = HTMLElement & {
  __leveKeyQueue?: string[];
  __leveKeyDraining?: boolean;
};

type QueuedKeyboardEvent = KeyboardEvent & {
  __leveQueued?: boolean;
};

function normalizeSegmentKey(event: KeyboardEvent): string | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;

  const key = event.key;
  if (
    key === 'ArrowUp' ||
    key === 'ArrowDown' ||
    key === 'ArrowLeft' ||
    key === 'ArrowRight' ||
    key === 'Home' ||
    key === 'End' ||
    key === 'PageUp' ||
    key === 'PageDown' ||
    key === 'Backspace' ||
    key === 'Delete'
  ) {
    return key;
  }

  if (key.length === 1) {
    if (key >= '0' && key <= '9') return key;
    const charCode = key.charCodeAt(0);
    if (charCode >= 0xff10 && charCode <= 0xff19) {
      return String.fromCharCode(charCode - 0xfee0);
    }
  }

  if (key === 'Process' || key === 'Unidentified' || event.keyCode === 229) {
    const code = event.code || '';
    if (!event.shiftKey) {
      if (code.length === 6 && code.startsWith('Digit') && code[5] >= '0' && code[5] <= '9') {
        return code[5];
      }
      if (code.length === 7 && code.startsWith('Numpad') && code[6] >= '0' && code[6] <= '9') {
        return code[6];
      }
    }
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Home' ||
      code === 'End' ||
      code === 'PageUp' ||
      code === 'PageDown' ||
      code === 'Backspace' ||
      code === 'Delete'
    ) {
      return code;
    }
  }

  return null;
}

const syncKeyDown$ = sync$((event: KeyboardEvent, target: HTMLElement) => {
  if (target.hasAttribute('data-disabled')) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  let normalized: string | null = null;
  const key = event.key;
  if (
    key === 'ArrowUp' ||
    key === 'ArrowDown' ||
    key === 'ArrowLeft' ||
    key === 'ArrowRight' ||
    key === 'Home' ||
    key === 'End' ||
    key === 'PageUp' ||
    key === 'PageDown' ||
    key === 'Backspace' ||
    key === 'Delete'
  ) {
    normalized = key;
  } else if (key.length === 1) {
    if (key >= '0' && key <= '9') {
      normalized = key;
    } else {
      const charCode = key.charCodeAt(0);
      if (charCode >= 0xff10 && charCode <= 0xff19) {
        normalized = String.fromCharCode(charCode - 0xfee0);
      }
    }
  }

  if (
    normalized === null &&
    (key === 'Process' || key === 'Unidentified' || event.keyCode === 229)
  ) {
    const code = event.code || '';
    if (!event.shiftKey) {
      if (code.length === 6 && code.startsWith('Digit') && code[5] >= '0' && code[5] <= '9') {
        normalized = code[5];
      } else if (
        code.length === 7 &&
        code.startsWith('Numpad') &&
        code[6] >= '0' &&
        code[6] <= '9'
      ) {
        normalized = code[6];
      }
    }
    if (
      normalized === null &&
      (code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Home' ||
        code === 'End' ||
        code === 'PageUp' ||
        code === 'PageDown' ||
        code === 'Backspace' ||
        code === 'Delete')
    ) {
      normalized = code;
    }
  }

  if (normalized !== null) {
    event.preventDefault();
    const segEl = target as DateInputSegmentElement;
    if (!segEl.__leveKeyQueue) {
      segEl.__leveKeyQueue = [];
    }
    segEl.__leveKeyQueue.push(normalized);
    (event as QueuedKeyboardEvent).__leveQueued = true;
  }
});

const syncPaste$ = sync$((event: ClipboardEvent, target: HTMLElement) => {
  if (target.hasAttribute('data-disabled') || target.hasAttribute('data-readonly')) return;
  event.preventDefault();
  const pasted = event.clipboardData?.getData('text');
  if (pasted) {
    (event as ClipboardEvent & { __levePastedText?: string }).__levePastedText = pasted;
  }
});

/**
 * Editable spinbutton segment (`year`, `month`, or `day`) inside `DateInput.Root`.
 *
 * Implements the WAI-ARIA Spinbutton pattern (`role="spinbutton"`, `aria-valuemin`,
 * `aria-valuemax`, `aria-valuenow`, `aria-valuetext`) with numeric digit entry,
 * auto-advance, arrow/Page/Home/End stepping, Backspace/Delete clearing, and paste support.
 */
export const DateInputSegment = component$<DateInputSegmentProps>((props) => {
  const { type, placeholder, ...restProps } = props;
  const context = useContext(dateInputContextId);
  const typingBuffer = useSignal('');

  const segVal = context.segments[type];
  const isDisabled = context.disabled.value;
  const isReadOnly = context.readOnly.value;
  const isRequired = context.required.value;
  const isInvalid = context.invalid.value;

  const maxDays = getDaysInMonth(context.segments.year, context.segments.month);
  const minVal = 1;
  const maxVal = type === 'year' ? 9999 : type === 'month' ? 12 : maxDays;

  const displayText =
    segVal === null
      ? (placeholder ?? DEFAULT_PLACEHOLDERS[type])
      : formatSegmentValue(type, segVal);

  const ariaLabel =
    restProps['aria-label'] ??
    (restProps['aria-labelledby'] ? undefined : getSegmentLabel(type, context.locale.value));

  const ariaValueText =
    segVal === null
      ? 'Empty'
      : type === 'month'
        ? formatMonthValueText(segVal, context.locale.value)
        : formatSegmentValue(type, segVal);

  const handleBlur$ = $(() => {
    typingBuffer.value = '';
  });

  const handleKeyDown$ = $(async (event: KeyboardEvent, target: HTMLElement) => {
    const el = (target || (event.target as HTMLElement)) as DateInputSegmentElement;

    if (!el.__leveKeyQueue) {
      el.__leveKeyQueue = [];
    }
    if (!(event as QueuedKeyboardEvent).__leveQueued) {
      if (context.disabled.value) return;
      const normalized = normalizeSegmentKey(event);
      if (!normalized) return;
      el.__leveKeyQueue.push(normalized);
    }
    if (el.__leveKeyDraining) return;

    el.__leveKeyDraining = true;
    let pendingTransfer: { target: HTMLElement; keys: string[] } | null = null;
    try {
      while (el.__leveKeyQueue.length > 0) {
        if (context.disabled.value) {
          el.__leveKeyQueue.length = 0;
          break;
        }
        const key = el.__leveKeyQueue.shift();
        if (!key) continue;

        if (key === 'ArrowLeft' || key === 'ArrowRight') {
          typingBuffer.value = '';
          const isRtl =
            typeof getComputedStyle === 'function' && getComputedStyle(el).direction === 'rtl';
          const delta: 1 | -1 = key === 'ArrowLeft' ? (isRtl ? 1 : -1) : isRtl ? -1 : 1;
          const segments = getGroupSegments(el);
          const nextSeg = findAdjacentEnabledSegment(segments, el, delta);
          if (nextSeg && nextSeg !== el) {
            pendingTransfer = { target: nextSeg, keys: el.__leveKeyQueue.splice(0) };
            break;
          }
          continue;
        }

        if (context.readOnly.value) continue;

        const currentVal = context.segments[type];
        const currentMaxDays = getDaysInMonth(context.segments.year, context.segments.month);

        // Digit typing (0-9)
        if (key.length === 1 && key >= '0' && key <= '9') {
          const digit = key;
          const segments = getGroupSegments(el);

          if (type === 'year') {
            let nextBuf = typingBuffer.value + digit;
            if (nextBuf.length > 4) {
              nextBuf = digit;
            }
            const num = Number(nextBuf);
            if (num === 0) {
              typingBuffer.value = nextBuf.length < 4 ? nextBuf : '000';
              continue;
            }
            const shouldAdvance = nextBuf.length === 4;
            typingBuffer.value = shouldAdvance ? '' : nextBuf;
            await context.setSegment$('year', num);
            if (shouldAdvance) {
              const nextSeg = findAdjacentEnabledSegment(segments, el, 1);
              if (nextSeg && nextSeg !== el) {
                pendingTransfer = { target: nextSeg, keys: el.__leveKeyQueue.splice(0) };
                break;
              }
            }
            continue;
          }

          // Month (1..12) and Day (1..currentMaxDays)
          const upperBound = type === 'month' ? 12 : currentMaxDays;
          const nextBuf = typingBuffer.value + digit;

          if (nextBuf.length === 1) {
            if (digit === '0') {
              typingBuffer.value = '0';
              continue;
            }
            const num = Number(digit);
            const shouldAdvance = num * 10 > upperBound;
            typingBuffer.value = shouldAdvance ? '' : digit;
            await context.setSegment$(type, num);
            if (shouldAdvance) {
              const nextSeg = findAdjacentEnabledSegment(segments, el, 1);
              if (nextSeg && nextSeg !== el) {
                pendingTransfer = { target: nextSeg, keys: el.__leveKeyQueue.splice(0) };
                break;
              }
            }
            continue;
          }

          if (nextBuf === '00') {
            typingBuffer.value = '0';
            continue;
          }

          const num = Number(nextBuf);
          if (num >= 1 && num <= upperBound) {
            typingBuffer.value = '';
            await context.setSegment$(type, num);
            const nextSeg = findAdjacentEnabledSegment(segments, el, 1);
            if (nextSeg && nextSeg !== el) {
              pendingTransfer = { target: nextSeg, keys: el.__leveKeyQueue.splice(0) };
              break;
            }
            continue;
          }

          // 2-digit combination exceeded upperBound: restart buffer with the new digit
          if (digit === '0') {
            typingBuffer.value = '0';
            continue;
          }
          const single = Number(digit);
          const shouldAdvance = single * 10 > upperBound;
          typingBuffer.value = shouldAdvance ? '' : digit;
          await context.setSegment$(type, single);
          if (shouldAdvance) {
            const nextSeg = findAdjacentEnabledSegment(segments, el, 1);
            if (nextSeg && nextSeg !== el) {
              pendingTransfer = { target: nextSeg, keys: el.__leveKeyQueue.splice(0) };
              break;
            }
          }
          continue;
        }

        if (key === 'Backspace') {
          if (type === 'year' && typingBuffer.value.length > 0) {
            const trimmed = typingBuffer.value.slice(0, -1);
            typingBuffer.value = trimmed;
            const num = trimmed.length > 0 ? Number(trimmed) : 0;
            await context.setSegment$('year', num >= 1 ? num : null);
            continue;
          }

          if (typingBuffer.value.length > 0) {
            typingBuffer.value = '';
            if (currentVal !== null) {
              await context.setSegment$(type, null);
            }
            continue;
          }

          if (currentVal !== null) {
            await context.setSegment$(type, null);
            continue;
          }

          typingBuffer.value = '';
          const segments = getGroupSegments(el);
          const nextSeg = findAdjacentEnabledSegment(segments, el, -1);
          if (nextSeg && nextSeg !== el) {
            pendingTransfer = { target: nextSeg, keys: el.__leveKeyQueue.splice(0) };
            break;
          }
          continue;
        }

        typingBuffer.value = '';

        if (key === 'Delete') {
          await context.setSegment$(type, null);
          continue;
        }

        if (key === 'ArrowUp' || key === 'ArrowDown') {
          if (currentVal === null) {
            const ph = getPlaceholderSegments(context.placeholderDate.value);
            const initVal = type === 'day' ? Math.min(ph.day, currentMaxDays) : ph[type];
            await context.setSegment$(type, initVal);
            continue;
          }

          const delta = key === 'ArrowUp' ? 1 : -1;
          if (type === 'year') {
            const nextYear = Math.min(9999, Math.max(1, currentVal + delta));
            await context.setSegment$('year', nextYear);
          } else if (type === 'month') {
            const nextMonth = ((currentVal - 1 + delta + 12) % 12) + 1;
            await context.setSegment$('month', nextMonth);
          } else {
            const nextDay = ((currentVal - 1 + delta + currentMaxDays) % currentMaxDays) + 1;
            await context.setSegment$('day', nextDay);
          }
          continue;
        }

        if (key === 'PageUp' || key === 'PageDown') {
          if (currentVal === null) {
            const ph = getPlaceholderSegments(context.placeholderDate.value);
            const initVal = type === 'day' ? Math.min(ph.day, currentMaxDays) : ph[type];
            await context.setSegment$(type, initVal);
            continue;
          }

          const sign = key === 'PageUp' ? 1 : -1;
          if (type === 'year') {
            const nextYear = Math.min(9999, Math.max(1, currentVal + sign * 10));
            await context.setSegment$('year', nextYear);
          } else if (type === 'month') {
            const nextMonth = ((((currentVal - 1 + sign * 3) % 12) + 12) % 12) + 1;
            await context.setSegment$('month', nextMonth);
          } else {
            const nextDay =
              ((((currentVal - 1 + sign * 7) % currentMaxDays) + currentMaxDays) % currentMaxDays) +
              1;
            await context.setSegment$('day', nextDay);
          }
          continue;
        }

        if (key === 'Home') {
          if (type === 'year') {
            const minDate = parseIsoDate(context.min.value);
            await context.setSegment$('year', minDate ? minDate.year : 1);
          } else {
            await context.setSegment$(type, 1);
          }
          continue;
        }

        if (key === 'End') {
          if (type === 'year') {
            const maxDate = parseIsoDate(context.max.value);
            await context.setSegment$('year', maxDate ? maxDate.year : 9999);
          } else if (type === 'month') {
            await context.setSegment$('month', 12);
          } else {
            await context.setSegment$('day', currentMaxDays);
          }
        }
      }
    } finally {
      el.__leveKeyDraining = false;
    }

    if (pendingTransfer) {
      pendingTransfer.target.focus();
      for (const nextKey of pendingTransfer.keys) {
        pendingTransfer.target.dispatchEvent(
          new KeyboardEvent('keydown', { key: nextKey, bubbles: true, cancelable: true }),
        );
      }
    }
  });

  const handlePaste$ = $(async (event: ClipboardEvent) => {
    if (context.disabled.value || context.readOnly.value) return;
    typingBuffer.value = '';
    const syncedText = (event as ClipboardEvent & { __levePastedText?: string }).__levePastedText;
    const pasted = syncedText ?? event.clipboardData?.getData('text') ?? '';
    const parsed = parsePastedDate(pasted, context.locale.value);
    if (!parsed) return;
    await context.setSegments$(parsed);
  });

  return (
    <span
      {...restProps}
      role="spinbutton"
      tabIndex={isDisabled ? -1 : (restProps.tabIndex ?? 0)}
      inputMode="numeric"
      aria-label={ariaLabel}
      aria-valuemin={minVal}
      aria-valuemax={maxVal}
      aria-valuenow={segVal ?? undefined}
      aria-valuetext={ariaValueText}
      aria-disabled={isDisabled ? 'true' : undefined}
      aria-readonly={isReadOnly ? 'true' : undefined}
      aria-required={isRequired ? 'true' : undefined}
      aria-invalid={isInvalid ? 'true' : undefined}
      onBlur$={[handleBlur$, restProps.onBlur$]}
      onKeyDown$={[syncKeyDown$, handleKeyDown$, restProps.onKeyDown$]}
      onPaste$={[syncPaste$, handlePaste$, restProps.onPaste$]}
      data-leve-date-input-segment=""
      data-type={type}
      data-placeholder={dataAttr(segVal === null)}
      data-state={segVal === null ? 'empty' : 'filled'}
      data-disabled={dataAttr(isDisabled)}
      data-readonly={dataAttr(isReadOnly)}
      data-invalid={dataAttr(isInvalid)}
    >
      {displayText}
    </span>
  );
});
