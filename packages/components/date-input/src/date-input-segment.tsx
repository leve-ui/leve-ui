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
  __levePendingImeDigit?: string | null;
  __leveActiveComp?: string;
};

type QueuedKeyboardEvent = KeyboardEvent & {
  __leveQueued?: boolean;
};

type QueuedInputEvent = InputEvent & {
  __leveQueued?: boolean;
  __leveInputData?: string;
  __leveInputType?: string;
  __leveSnapshotText?: string;
};

function extractNormalizedDigits(text: string): string[] {
  const digits: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch >= '0' && ch <= '9') {
      digits.push(ch);
    } else {
      const charCode = text.charCodeAt(i);
      if (charCode >= 0xff10 && charCode <= 0xff19) {
        digits.push(String.fromCharCode(charCode - 0xfee0));
      }
    }
  }
  return digits;
}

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

function restoreSegmentDomText(el: HTMLElement, expectedText: string): void {
  if (el.textContent === expectedText && el.childNodes.length <= 1) {
    return;
  }
  if (el.firstChild && el.firstChild.nodeType === 3) {
    (el.firstChild as Text).data = expectedText;
    while (el.childNodes.length > 1) {
      const last = el.lastChild;
      if (last) el.removeChild(last);
    }
  } else {
    el.textContent = expectedText;
  }
}

const syncKeyDown$ = sync$((event: KeyboardEvent, target: HTMLElement) => {
  if (target.hasAttribute('data-disabled')) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const key = event.key;
  if (key === 'Enter' && !target.hasAttribute('data-readonly')) {
    // Prevent contentEditable from inserting a newline inside the segment
    event.preventDefault();
    return;
  }

  let normalized: string | null = null;
  let fromImeFallback = false;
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
        fromImeFallback = true;
      } else if (
        code.length === 7 &&
        code.startsWith('Numpad') &&
        code[6] >= '0' &&
        code[6] <= '9'
      ) {
        normalized = code[6];
        fromImeFallback = true;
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
    segEl.__levePendingImeDigit = fromImeFallback ? normalized : null;
    (event as QueuedKeyboardEvent).__leveQueued = true;
  }
});

const syncKeyUp$ = sync$((_event: KeyboardEvent, target: HTMLElement) => {
  (target as DateInputSegmentElement).__levePendingImeDigit = null;
});

const syncBeforeInput$ = sync$((event: InputEvent, target: HTMLElement) => {
  if (target.hasAttribute('data-disabled') || target.hasAttribute('data-readonly')) {
    event.preventDefault();
    return;
  }

  const inputEvent = event as QueuedInputEvent;
  const inputType = inputEvent.inputType || '';
  if (inputType === 'insertCompositionText') {
    // insertCompositionText is not cancelable in browsers; handled in input/compositionend
    inputEvent.__leveQueued = true;
    return;
  }

  event.preventDefault();
  if (inputType === 'insertFromPaste') {
    inputEvent.__leveQueued = true;
    return;
  }

  const segEl = target as DateInputSegmentElement;
  if (!segEl.__leveKeyQueue) {
    segEl.__leveKeyQueue = [];
  }

  if (
    inputType === 'deleteContentBackward' ||
    inputType === 'deleteWordBackward' ||
    inputType === 'deleteSoftLineBackward'
  ) {
    segEl.__levePendingImeDigit = null;
    segEl.__leveKeyQueue.push('Backspace');
    inputEvent.__leveQueued = true;
    return;
  }

  if (
    inputType === 'deleteContentForward' ||
    inputType === 'deleteWordForward' ||
    inputType === 'deleteSoftLineForward'
  ) {
    segEl.__levePendingImeDigit = null;
    segEl.__leveKeyQueue.push('Delete');
    inputEvent.__leveQueued = true;
    return;
  }

  const raw = inputEvent.data || '';
  const digits: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch >= '0' && ch <= '9') {
      digits.push(ch);
    } else {
      const charCode = raw.charCodeAt(i);
      if (charCode >= 0xff10 && charCode <= 0xff19) {
        digits.push(String.fromCharCode(charCode - 0xfee0));
      }
    }
  }

  if (digits.length === 1 && segEl.__levePendingImeDigit === digits[0]) {
    segEl.__levePendingImeDigit = null;
    inputEvent.__leveQueued = true;
    return;
  }

  if (digits.length > 0) {
    segEl.__levePendingImeDigit = null;
    for (const d of digits) {
      segEl.__leveKeyQueue.push(d);
    }
    inputEvent.__leveQueued = true;
  }
});

const syncInput$ = sync$((event: InputEvent, target: HTMLElement) => {
  const inputEvent = event as QueuedInputEvent;
  const inputType = inputEvent.inputType || '';
  const data = inputEvent.data ?? '';
  inputEvent.__leveInputData = data;
  inputEvent.__leveInputType = inputType;
  inputEvent.__leveSnapshotText = target.textContent ?? '';

  if (target.hasAttribute('data-disabled') || target.hasAttribute('data-readonly')) {
    return;
  }

  const segEl = target as DateInputSegmentElement;
  if (!segEl.__leveKeyQueue) {
    segEl.__leveKeyQueue = [];
  }

  if (
    inputType === 'deleteContentBackward' ||
    inputType === 'deleteWordBackward' ||
    inputType === 'deleteSoftLineBackward'
  ) {
    segEl.__levePendingImeDigit = null;
    segEl.__leveKeyQueue.push('Backspace');
    inputEvent.__leveQueued = true;
    return;
  }

  if (
    inputType === 'deleteContentForward' ||
    inputType === 'deleteWordForward' ||
    inputType === 'deleteSoftLineForward'
  ) {
    segEl.__levePendingImeDigit = null;
    segEl.__leveKeyQueue.push('Delete');
    inputEvent.__leveQueued = true;
    return;
  }

  let sourceText = data;
  if (inputType === 'insertCompositionText') {
    const prev = segEl.__leveActiveComp || '';
    sourceText = data.startsWith(prev) ? data.slice(prev.length) : data;
    segEl.__leveActiveComp = data;
  }

  const digits: string[] = [];
  for (let i = 0; i < sourceText.length; i++) {
    const ch = sourceText[i];
    if (ch >= '0' && ch <= '9') {
      digits.push(ch);
    } else {
      const charCode = sourceText.charCodeAt(i);
      if (charCode >= 0xff10 && charCode <= 0xff19) {
        digits.push(String.fromCharCode(charCode - 0xfee0));
      }
    }
  }

  if (digits.length === 1 && segEl.__levePendingImeDigit === digits[0]) {
    segEl.__levePendingImeDigit = null;
    inputEvent.__leveQueued = true;
    return;
  }

  if (digits.length > 0) {
    segEl.__levePendingImeDigit = null;
    for (const d of digits) {
      segEl.__leveKeyQueue.push(d);
    }
    inputEvent.__leveQueued = true;
  }
});

const syncCompositionEnd$ = sync$((event: CompositionEvent, target: HTMLElement) => {
  const segEl = target as DateInputSegmentElement;
  const compData = event.data ?? '';
  const prev = segEl.__leveActiveComp || '';
  const deltaText = compData.startsWith(prev) ? compData.slice(prev.length) : '';
  segEl.__leveActiveComp = '';

  if (target.hasAttribute('data-disabled') || target.hasAttribute('data-readonly')) {
    segEl.__levePendingImeDigit = null;
    return;
  }

  const digits: string[] = [];
  for (let i = 0; i < deltaText.length; i++) {
    const ch = deltaText[i];
    if (ch >= '0' && ch <= '9') {
      digits.push(ch);
    } else {
      const charCode = deltaText.charCodeAt(i);
      if (charCode >= 0xff10 && charCode <= 0xff19) {
        digits.push(String.fromCharCode(charCode - 0xfee0));
      }
    }
  }

  if (digits.length === 1 && segEl.__levePendingImeDigit === digits[0]) {
    segEl.__levePendingImeDigit = null;
    (event as unknown as QueuedInputEvent).__leveQueued = true;
    return;
  }

  if (digits.length > 0) {
    segEl.__levePendingImeDigit = null;
    if (!segEl.__leveKeyQueue) {
      segEl.__leveKeyQueue = [];
    }
    for (const d of digits) {
      segEl.__leveKeyQueue.push(d);
    }
    (event as unknown as QueuedInputEvent).__leveQueued = true;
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
 * `aria-valuemax`, `aria-valuenow`, `aria-valuetext`) with `contentEditable` for
 * mobile virtual keyboards and IME composition, numeric digit entry, auto-advance,
 * arrow/Page/Home/End stepping, Backspace/Delete clearing, and paste support.
 */
export const DateInputSegment = component$<DateInputSegmentProps>((props) => {
  const { type, placeholder, ...restProps } = props;
  const context = useContext(dateInputContextId);
  const typingBuffer = useSignal('');

  const segVal = context.segments[type];
  const isDisabled = context.disabled.value;
  const isReadOnly = context.readOnly.value;
  const isEditable = !isDisabled && !isReadOnly;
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

  const drainKeyQueue$ = $(async (el: DateInputSegmentElement) => {
    if (!el.__leveKeyQueue || el.__leveKeyDraining) return;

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

  const handleFocus$ = $((_event: FocusEvent, target: HTMLElement) => {
    if (context.disabled.value || context.readOnly.value) return;
    if (target.ownerDocument.activeElement !== target) return;
    if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return;
    const selection = window.getSelection();
    if (!selection) return;
    const range = target.ownerDocument.createRange();
    range.selectNodeContents(target);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  });

  const handleBlur$ = $((_event: FocusEvent, target: HTMLElement) => {
    typingBuffer.value = '';
    const el = target as DateInputSegmentElement;
    el.__levePendingImeDigit = null;
    el.__leveActiveComp = '';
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
    await drainKeyQueue$(el);
  });

  const handleBeforeInput$ = $(async (event: InputEvent, target: HTMLElement) => {
    const el = (target || (event.target as HTMLElement)) as DateInputSegmentElement;
    const inputEvent = event as QueuedInputEvent;
    if (!el.__leveKeyQueue) {
      el.__leveKeyQueue = [];
    }
    if (!inputEvent.__leveQueued) {
      if (context.disabled.value || context.readOnly.value) return;
      const inputType = inputEvent.inputType || '';
      if (inputType === 'insertCompositionText' || inputType === 'insertFromPaste') return;
      if (
        inputType === 'deleteContentBackward' ||
        inputType === 'deleteWordBackward' ||
        inputType === 'deleteSoftLineBackward'
      ) {
        el.__leveKeyQueue.push('Backspace');
      } else if (
        inputType === 'deleteContentForward' ||
        inputType === 'deleteWordForward' ||
        inputType === 'deleteSoftLineForward'
      ) {
        el.__leveKeyQueue.push('Delete');
      } else {
        const digits = extractNormalizedDigits(inputEvent.data ?? '');
        for (const d of digits) {
          el.__leveKeyQueue.push(d);
        }
      }
    }
    await drainKeyQueue$(el);
  });

  const handleInput$ = $(async (event: InputEvent, target: HTMLElement) => {
    const el = (target || (event.target as HTMLElement)) as DateInputSegmentElement;
    const inputEvent = event as QueuedInputEvent;

    const currentSegVal = context.segments[type];
    const expectedText =
      currentSegVal === null
        ? (placeholder ?? DEFAULT_PLACEHOLDERS[type])
        : formatSegmentValue(type, currentSegVal);

    const snapshotText = inputEvent.__leveSnapshotText ?? el.textContent ?? '';
    restoreSegmentDomText(el, expectedText);

    if (!el.__leveKeyQueue) {
      el.__leveKeyQueue = [];
    }

    if (!inputEvent.__leveQueued) {
      if (context.disabled.value || context.readOnly.value) return;
      const inputType = inputEvent.__leveInputType ?? inputEvent.inputType ?? '';
      const rawData = inputEvent.__leveInputData ?? inputEvent.data ?? '';

      if (
        inputType === 'deleteContentBackward' ||
        inputType === 'deleteWordBackward' ||
        inputType === 'deleteSoftLineBackward'
      ) {
        el.__leveKeyQueue.push('Backspace');
      } else if (
        inputType === 'deleteContentForward' ||
        inputType === 'deleteWordForward' ||
        inputType === 'deleteSoftLineForward'
      ) {
        el.__leveKeyQueue.push('Delete');
      } else {
        let digits = extractNormalizedDigits(rawData);
        // Fallback for browsers that omit event.data on input
        if (digits.length === 0 && snapshotText !== expectedText) {
          if (snapshotText.length < expectedText.length) {
            el.__leveKeyQueue.push('Backspace');
          } else {
            const addedText = snapshotText.startsWith(expectedText)
              ? snapshotText.slice(expectedText.length)
              : snapshotText.endsWith(expectedText)
                ? snapshotText.slice(0, snapshotText.length - expectedText.length)
                : snapshotText;
            digits = extractNormalizedDigits(addedText);
          }
        }
        for (const d of digits) {
          el.__leveKeyQueue.push(d);
        }
      }
    }

    await drainKeyQueue$(el);

    const updatedSegVal = context.segments[type];
    const updatedExpectedText =
      updatedSegVal === null
        ? (placeholder ?? DEFAULT_PLACEHOLDERS[type])
        : formatSegmentValue(type, updatedSegVal);
    restoreSegmentDomText(el, updatedExpectedText);
  });

  const handleCompositionEnd$ = $(async (event: CompositionEvent, target: HTMLElement) => {
    const el = (target || (event.target as HTMLElement)) as DateInputSegmentElement;
    const currentSegVal = context.segments[type];
    const expectedText =
      currentSegVal === null
        ? (placeholder ?? DEFAULT_PLACEHOLDERS[type])
        : formatSegmentValue(type, currentSegVal);
    restoreSegmentDomText(el, expectedText);

    await drainKeyQueue$(el);

    const updatedSegVal = context.segments[type];
    const updatedExpectedText =
      updatedSegVal === null
        ? (placeholder ?? DEFAULT_PLACEHOLDERS[type])
        : formatSegmentValue(type, updatedSegVal);
    restoreSegmentDomText(el, updatedExpectedText);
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
      contentEditable={isEditable ? 'true' : undefined}
      inputMode="numeric"
      spellcheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      aria-label={ariaLabel}
      aria-valuemin={minVal}
      aria-valuemax={maxVal}
      aria-valuenow={segVal ?? undefined}
      aria-valuetext={ariaValueText}
      aria-disabled={isDisabled ? 'true' : undefined}
      aria-readonly={isReadOnly ? 'true' : undefined}
      aria-required={isRequired ? 'true' : undefined}
      aria-invalid={isInvalid ? 'true' : undefined}
      onFocus$={[handleFocus$, restProps.onFocus$]}
      onBlur$={[handleBlur$, restProps.onBlur$]}
      onKeyDown$={[syncKeyDown$, handleKeyDown$, restProps.onKeyDown$]}
      onKeyUp$={[syncKeyUp$, restProps.onKeyUp$]}
      onBeforeinput$={[syncBeforeInput$, handleBeforeInput$, restProps.onBeforeinput$]}
      onInput$={[syncInput$, handleInput$, restProps.onInput$]}
      onCompositionEnd$={[syncCompositionEnd$, handleCompositionEnd$, restProps.onCompositionEnd$]}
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
