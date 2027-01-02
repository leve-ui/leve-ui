import {
  component$,
  type PropsOf,
  type ReadonlySignal,
  type Signal,
  Slot,
  useComputed$,
  useContext,
  useVisibleTask$,
} from '@builder.io/qwik';
import { dataAttr, openDialogElement, stopPointerDrag, withCssVars } from '@leve-ui/utils';
import { drawerContextId } from './drawer-context';

export type DrawerContentProps = PropsOf<'dialog'> & {
  /**
   * Whether Escape closes the drawer.
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Whether a pointer down on the backdrop closes a modal drawer. A non-modal drawer never
   * closes on outside interaction.
   * @default true
   */
  closeOnOutsideClick?: boolean;
};

const DrawerController = component$<{
  dialogRef: Signal<HTMLDialogElement | undefined>;
  closeOnEscape: ReadonlySignal<boolean>;
  closeOnOutsideClick: ReadonlySignal<boolean>;
}>(({ dialogRef, closeOnEscape, closeOnOutsideClick }) => {
  const context = useContext(drawerContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: mounted only while open; showModal() / showPopover(), focus, and listeners require the committed DOM (adr/0029)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const modal = track(() => context.modal.value);
      const dialog = dialogRef.value;
      if (!dialog || !open) return;
      const dispose = openDialogElement(dialog, {
        modal,
        open: context.open,
        setOpen$: context.setOpen$,
        triggerId: context.ids.trigger,
        closeOnEscape,
        closeOnOutsideClick,
      });
      cleanup(() => {
        const ownerEl = context.activeDragOwner.value;
        if (ownerEl) {
          stopPointerDrag(ownerEl);
          context.activeDragOwner.value = undefined;
        }
        dispose();
      });
    },
    { strategy: 'document-ready' },
  );
  return null;
});

/**
 * ドロワー本体です。ネイティブの `<dialog>` を使います（`adr/0029`）。
 *
 * - 非モーダル（既定）: `popover="manual"` の `<dialog>` を `showPopover()` で最前面に出します。
 *   ページは操作できるままで、フォーカスは閉じ込めず、外側をクリックしても閉じません。
 * - モーダル（Root の `modal`）: `showModal()` で開き、`aria-modal="true"` を出力して、フォーカスを
 *   閉じ込め、ページのスクロールを止め、背景（`::backdrop`）のクリックで閉じます。
 * - どちらも、開くと最初のフォーカス可能な要素にフォーカスし、Escape で閉じ、閉じるとフォーカスを
 *   Trigger（開く前にフォーカスがあった要素）に戻します。非モーダルで、閉じたときにフォーカスが
 *   ページの別の場所にあれば、フォーカスは動かしません。
 * - 位置は `data-side` を使って CSS で決めてください。
 * - `Drawer.Handle` をドラッグしている間は `data-drag="move"`、`data-dragging`、
 *   `--leve-drawer-drag-x`、`--leve-drawer-drag-y`、`--leve-drawer-drag-progress` を出力します。
 */
export const DrawerContent = component$<DrawerContentProps>(
  ({ closeOnEscape, closeOnOutsideClick, ...props }) => {
    const context = useContext(drawerContextId);
    // Read at event time, so that changes to the props apply while the drawer is open
    const closeOnEscapeSignal = useComputed$(() => closeOnEscape ?? true);
    const closeOnOutsideClickSignal = useComputed$(() => closeOnOutsideClick ?? true);
    const drag = context.drag.value;
    const isDragging = drag?.state === 'move';

    return (
      <dialog
        {...props}
        ref={context.contentRef}
        id={context.ids.content}
        tabIndex={props.tabIndex ?? -1}
        popover={context.modal.value ? undefined : 'manual'}
        aria-modal={context.modal.value ? 'true' : undefined}
        aria-labelledby={
          props['aria-labelledby'] ?? (props['aria-label'] ? undefined : context.ids.title)
        }
        aria-describedby={props['aria-describedby'] ?? context.ids.description}
        // Expose live drag offset and progress as CSS custom properties while dragging (exception per component-architecture.md).
        style={withCssVars(props.style, {
          '--leve-drawer-drag-x': isDragging ? `${drag.x}px` : undefined,
          '--leve-drawer-drag-y': isDragging ? `${drag.y}px` : undefined,
          '--leve-drawer-drag-progress': isDragging ? String(drag.progress) : undefined,
        })}
        data-leve-drawer-content=""
        data-state={context.open.value ? 'open' : 'closed'}
        data-side={context.side.value}
        data-drag={drag?.state}
        data-dragging={dataAttr(isDragging)}
      >
        <Slot />
        {context.open.value && (
          <DrawerController
            dialogRef={context.contentRef}
            closeOnEscape={closeOnEscapeSignal}
            closeOnOutsideClick={closeOnOutsideClickSignal}
          />
        )}
      </dialog>
    );
  },
);
