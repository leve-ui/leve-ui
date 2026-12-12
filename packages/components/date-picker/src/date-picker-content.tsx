import {
  component$,
  type PropsOf,
  Slot,
  useComputed$,
  useContext,
  useSignal,
  useVisibleTask$,
} from '@builder.io/qwik';
import {
  type FloatingAlign,
  type FloatingSide,
  getElementByIdInContainer,
  openPopoverElement,
} from '@leve-ui/utils';
import { datePickerContextId } from './date-picker-context';

export type DatePickerContentProps = PropsOf<'div'> & {
  /**
   * The side of `DatePicker.Control` (or `Trigger`) to place the calendar dialog on.
   * @default 'bottom'
   */
  side?: FloatingSide;
  /**
   * The alignment along that side.
   * @default 'start'
   */
  align?: FloatingAlign;
  /**
   * Distance from the anchor in px.
   * @default 4
   */
  sideOffset?: number;
  /**
   * Offset along the side in px.
   * @default 0
   */
  alignOffset?: number;
  /**
   * Whether to flip and shift the dialog to stay within the viewport.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * Padding from the viewport edges when avoiding collisions, in px.
   * @default 0
   */
  collisionPadding?: number;
  /**
   * Padding between the arrow and the corners of the dialog, in px.
   * @default 0
   */
  arrowPadding?: number;
  /**
   * Whether pressing Escape closes the calendar dialog.
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Whether clicking outside closes the calendar dialog.
   * @default true
   */
  closeOnOutsideClick?: boolean;
  /**
   * Whether the calendar dialog traps Tab focus (`aria-modal="true"`), per WAI-ARIA APG Date Picker Dialog.
   * @default true
   */
  modal?: boolean;
};

/**
 * Top-layer floating calendar dialog (`role="dialog"`, `popover="manual"`) positioned with
 * Floating UI (`adr/0029`, `adr/0030`).
 *
 * Moves initial focus to the calendar's active day cell trigger (`[tabindex="0"]`), traps
 * Tab / Shift+Tab focus when `modal` is `true`, and restores focus to `DatePicker.Trigger` on close.
 */
export const DatePickerContent = component$<DatePickerContentProps>(
  ({
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
    arrowPadding,
    closeOnEscape,
    closeOnOutsideClick,
    modal,
    ...props
  }) => {
    const context = useContext(datePickerContextId);
    const ref = useSignal<HTMLElement>();
    const closeOnEscapeSignal = useComputed$(() => closeOnEscape ?? true);
    const closeOnOutsideClickSignal = useComputed$(() => closeOnOutsideClick ?? true);
    const modalSignal = useComputed$(() => modal ?? true);
    const floating = useComputed$(() => ({
      side: side ?? 'bottom',
      align: align ?? 'start',
      sideOffset: sideOffset ?? 4,
      alignOffset: alignOffset ?? 0,
      avoidCollisions: avoidCollisions ?? true,
      collisionPadding: collisionPadding ?? 0,
      arrowPadding: arrowPadding ?? 0,
    }));

    // biome-ignore lint/correctness/noQwikUseVisibleTask: showPopover(), positioning, and focus trap require the DOM (adr/0029, adr/0030)
    useVisibleTask$(
      ({ track, cleanup }) => {
        const open = track(() => context.open.value);
        const options = track(() => floating.value);
        const isModal = track(() => modalSignal.value);
        const element = ref.value;
        if (!element || !open) return;

        const triggerEl = getElementByIdInContainer(element, context.ids.trigger);
        const controlEl = getElementByIdInContainer(element, context.ids.control);
        cleanup(
          openPopoverElement(element, {
            open: context.open,
            setOpen$: context.setOpen$,
            trigger: triggerEl,
            anchor: controlEl ?? triggerEl,
            floating: {
              ...options,
              cssVarPrefix: '--leve-date-picker',
              arrowSelector: '[data-leve-date-picker-arrow]',
            },
            moveFocus: true,
            trapFocus: isModal,
            initialFocus: () =>
              element.querySelector<HTMLElement>(
                '[data-leve-calendar-cell-trigger][tabindex="0"]',
              ) ?? undefined,
            closeOnEscape: closeOnEscapeSignal,
            closeOnOutsideClick: closeOnOutsideClickSignal,
          }),
        );
      },
      { strategy: 'document-ready' },
    );

    return (
      <div
        tabIndex={-1}
        {...props}
        ref={ref}
        id={props.id ?? context.ids.content}
        role="dialog"
        aria-modal={modalSignal.value ? 'true' : undefined}
        aria-labelledby={
          props['aria-labelledby'] ?? (props['aria-label'] ? undefined : context.ids.label)
        }
        popover="manual"
        data-leve-date-picker-content=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
      </div>
    );
  },
);
