import {
  component$,
  getPlatform,
  type PropsOf,
  type ReadonlySignal,
  type Signal,
  Slot,
  useComputed$,
  useConstant,
  useContext,
  useSignal,
  useTask$,
  useVisibleTask$,
} from '@builder.io/qwik';
import {
  type FloatingAlign,
  type FloatingSide,
  getElementByIdInContainer,
  openPopoverElement,
  stopPointerDrag,
} from '@leve-ui/utils';
import { colorPickerContextId } from './color-picker-context';

export type ColorPickerContentProps = PropsOf<'div'> & {
  /**
   * The side of `ColorPicker.Control` (or `Trigger`) to place the popover on.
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
   * Whether to flip and shift the popover to stay within the viewport.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * Padding from the viewport edges when avoiding collisions, in px.
   * @default 0
   */
  collisionPadding?: number;
  /**
   * Padding between the arrow and the corners of the popover, in px.
   * @default 0
   */
  arrowPadding?: number;
  /**
   * Whether pressing Escape closes the popover.
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Whether clicking outside closes the popover.
   * @default true
   */
  closeOnOutsideClick?: boolean;
  /**
   * Whether the popover traps Tab focus (`aria-modal="true"`).
   * @default false
   */
  modal?: boolean;
};

interface ColorPickerFloatingOptions {
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
  arrowPadding: number;
}

const ColorPickerAutoOpen = component$<{
  elementRef: Signal<HTMLElement | undefined>;
  floating: ReadonlySignal<ColorPickerFloatingOptions>;
  modal: ReadonlySignal<boolean>;
  closeOnEscape: ReadonlySignal<boolean>;
  closeOnOutsideClick: ReadonlySignal<boolean>;
}>(({ elementRef, floating, modal, closeOnEscape, closeOnOutsideClick }) => {
  const context = useContext(colorPickerContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: opens a color picker popover that started open in SSR HTML or CSR mount once the DOM is ready (adr/0029, adr/0030)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const isModal = track(() => modal.value);
      const element = elementRef.value;
      if (!element || !open) return;

      const triggerEl = getElementByIdInContainer(element, context.ids.trigger);
      const controlEl = getElementByIdInContainer(element, context.ids.control);
      const closePopover = openPopoverElement(element, {
        open: context.open,
        setOpen$: context.setOpen$,
        trigger: triggerEl,
        anchor: controlEl ?? triggerEl,
        floating: {
          ...options,
          cssVarPrefix: '--leve-color-picker',
          arrowSelector: '[data-leve-color-picker-arrow]',
        },
        moveFocus: true,
        trapFocus: isModal,
        initialFocus: () =>
          element.querySelector<HTMLElement>('[data-leve-color-picker-area-thumb][tabindex="0"]') ??
          undefined,
        closeOnEscape,
        closeOnOutsideClick,
      });
      cleanup(() => {
        closePopover();
        const ownerEl = context.activeDragOwner.value ?? context.rootRef.value;
        if (ownerEl) {
          stopPointerDrag(ownerEl);
        }
        context.activeDragOwner.value = undefined;
        if (context.activeControl.value !== null) {
          context.activeControl.value = null;
        }
      });
    },
    { strategy: 'document-ready' },
  );
  return null;
});

/**
 * Top-layer floating color picker popover (`role="dialog"`, `popover="manual"`) positioned with
 * Floating UI (`adr/0029`, `adr/0030`).
 *
 * Moves initial focus to `ColorPicker.AreaThumb` (or the first focusable element), closes on
 * `Escape` or outside interaction, and restores focus to `ColorPicker.Trigger` on `Escape`.
 */
export const ColorPickerContent = component$<ColorPickerContentProps>(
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
    const context = useContext(colorPickerContextId);
    const ref = useSignal<HTMLElement>();
    const needsAutoOpen = useConstant(() => context.open.value);
    const closeOnEscapeSignal = useComputed$(() => closeOnEscape ?? true);
    const closeOnOutsideClickSignal = useComputed$(() => closeOnOutsideClick ?? true);
    const modalSignal = useComputed$(() => modal ?? false);
    const floating = useComputed$<ColorPickerFloatingOptions>(() => ({
      side: side ?? 'bottom',
      align: align ?? 'start',
      sideOffset: sideOffset ?? 4,
      alignOffset: alignOffset ?? 0,
      avoidCollisions: avoidCollisions ?? true,
      collisionPadding: collisionPadding ?? 0,
      arrowPadding: arrowPadding ?? 0,
    }));

    useTask$(({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const options = track(() => floating.value);
      const isModal = track(() => modalSignal.value);
      const element = ref.value;
      if (needsAutoOpen || getPlatform().isServer || !element || !open) return;

      const triggerEl = getElementByIdInContainer(element, context.ids.trigger);
      const controlEl = getElementByIdInContainer(element, context.ids.control);
      const closePopover = openPopoverElement(element, {
        open: context.open,
        setOpen$: context.setOpen$,
        trigger: triggerEl,
        anchor: controlEl ?? triggerEl,
        floating: {
          ...options,
          cssVarPrefix: '--leve-color-picker',
          arrowSelector: '[data-leve-color-picker-arrow]',
        },
        moveFocus: true,
        trapFocus: isModal,
        initialFocus: () =>
          element.querySelector<HTMLElement>('[data-leve-color-picker-area-thumb][tabindex="0"]') ??
          undefined,
        closeOnEscape: closeOnEscapeSignal,
        closeOnOutsideClick: closeOnOutsideClickSignal,
      });
      cleanup(() => {
        closePopover();
        const ownerEl = context.activeDragOwner.value ?? context.rootRef.value;
        if (ownerEl) {
          stopPointerDrag(ownerEl);
        }
        context.activeDragOwner.value = undefined;
        if (context.activeControl.value !== null) {
          context.activeControl.value = null;
        }
      });
    });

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
        data-leve-color-picker-content=""
        data-state={context.open.value ? 'open' : 'closed'}
      >
        <Slot />
        {needsAutoOpen && (
          <ColorPickerAutoOpen
            elementRef={ref}
            floating={floating}
            modal={modalSignal}
            closeOnEscape={closeOnEscapeSignal}
            closeOnOutsideClick={closeOnOutsideClickSignal}
          />
        )}
      </div>
    );
  },
);
