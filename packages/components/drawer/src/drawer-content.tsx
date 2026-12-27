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
import { openDialogElement } from '@leve-ui/utils';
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

const DrawerAutoOpen = component$<{
  dialogRef: Signal<HTMLDialogElement | undefined>;
  closeOnEscape: ReadonlySignal<boolean>;
  closeOnOutsideClick: ReadonlySignal<boolean>;
}>(({ dialogRef, closeOnEscape, closeOnOutsideClick }) => {
  const context = useContext(drawerContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: opens a drawer that started open in SSR HTML or CSR mount once the DOM is ready (adr/0029)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const modal = track(() => context.modal.value);
      const dialog = dialogRef.value;
      if (!dialog || !open) return;
      cleanup(
        openDialogElement(dialog, {
          modal,
          open: context.open,
          setOpen$: context.setOpen$,
          triggerId: context.ids.trigger,
          closeOnEscape,
          closeOnOutsideClick,
        }),
      );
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
 */
export const DrawerContent = component$<DrawerContentProps>(
  ({ closeOnEscape, closeOnOutsideClick, ...props }) => {
    const context = useContext(drawerContextId);
    const ref = useSignal<HTMLDialogElement>();
    const needsAutoOpen = useConstant(() => context.open.value);
    // Read at event time, so that changes to the props apply while the drawer is open
    const closeOnEscapeSignal = useComputed$(() => closeOnEscape ?? true);
    const closeOnOutsideClickSignal = useComputed$(() => closeOnOutsideClick ?? true);

    useTask$(({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const modal = track(() => context.modal.value);
      const dialog = ref.value;
      if (needsAutoOpen || getPlatform().isServer || !dialog || !open) return;
      cleanup(
        openDialogElement(dialog, {
          modal,
          open: context.open,
          setOpen$: context.setOpen$,
          triggerId: context.ids.trigger,
          closeOnEscape: closeOnEscapeSignal,
          closeOnOutsideClick: closeOnOutsideClickSignal,
        }),
      );
    });

    return (
      <dialog
        {...props}
        ref={ref}
        id={context.ids.content}
        tabIndex={props.tabIndex ?? -1}
        popover={context.modal.value ? undefined : 'manual'}
        aria-modal={context.modal.value ? 'true' : undefined}
        aria-labelledby={
          props['aria-labelledby'] ?? (props['aria-label'] ? undefined : context.ids.title)
        }
        aria-describedby={props['aria-describedby'] ?? context.ids.description}
        data-leve-drawer-content=""
        data-state={context.open.value ? 'open' : 'closed'}
        data-side={context.side.value}
      >
        <Slot />
        {needsAutoOpen && (
          <DrawerAutoOpen
            dialogRef={ref}
            closeOnEscape={closeOnEscapeSignal}
            closeOnOutsideClick={closeOnOutsideClickSignal}
          />
        )}
      </dialog>
    );
  },
);
