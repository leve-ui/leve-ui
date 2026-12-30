import {
  component$,
  getPlatform,
  type PropsOf,
  type QRL,
  type Signal,
  Slot,
  useComputed$,
  useContextProvider,
  useId,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { stopPointerDrag } from '@leve-ui/utils';
import { useControllableState } from '@leve-ui/utils/qwik';
import {
  type DrawerDrag,
  type DrawerIds,
  type DrawerSide,
  drawerContextId,
} from './drawer-context';

export type DrawerRootProps = PropsOf<'div'> & {
  /** Overrides the element IDs of the parts. */
  ids?: Partial<DrawerIds>;
  /**
   * Whether the drawer is open initially (uncontrolled). The drawer opens when the page resumes,
   * since it is shown from the client.
   * @default false
   */
  defaultOpen?: boolean;
  /** A signal with the open state (controlled). */
  'bind:open'?: Signal<boolean>;
  /** Called when the drawer opens or closes by a user interaction. */
  onOpenChange$?: QRL<(open: boolean) => void>;
  /**
   * Whether the drawer is modal: it traps focus, blocks the page and closes on outside click,
   * like a Dialog. By default the page stays usable while the drawer is open.
   * @default false
   */
  modal?: boolean;
  /**
   * The edge of the screen the drawer is attached to. Only sets `data-side`; place it with CSS.
   * @default 'right'
   */
  side?: DrawerSide;
};

/**
 * ドロワー（画面の端から出るパネル）のルート要素です。開閉状態を持ち、子パーツに Context を提供します。
 *
 * 既定では非モーダルのダイアログです（`adr/0028`）。開いている間もページを操作でき、
 * フォーカスは閉じ込めず、外側をクリックしても閉じません。`modal` を付けると、
 * WAI-ARIA APG の Dialog (Modal) パターンに従うモーダルになります。
 * Content はネイティブの `<dialog>` で、最前面（top layer）に描画します（`adr/0029`）。
 */
export const DrawerRoot = component$<DrawerRootProps>((props) => {
  const {
    ids: propIds,
    defaultOpen = false,
    'bind:open': bindOpen,
    onOpenChange$,
    modal: _modal,
    side: _side,
    ...rest
  } = props;
  const [open, setOpen$] = useControllableState({
    value: bindOpen,
    defaultValue: defaultOpen ?? false,
    onChange$: onOpenChange$,
  });
  const modal = useComputed$(() => Boolean(props.modal));
  const side = useComputed$(() => props.side ?? 'right');
  const contentRef = useSignal<HTMLDialogElement>();
  const drag = useSignal<DrawerDrag | null>(null);
  const activeDragOwner = useSignal<HTMLElement>();
  const prevOpen = useSignal(open.value);
  const prevSide = useSignal(side.value);

  useTask$(({ track, cleanup }) => {
    const currentOpen = track(() => open.value);
    const currentSide = track(() => side.value);
    const isDragging = track(() => activeDragOwner.value !== undefined);
    // Use runtime getPlatform().isServer (not build-time isServer) so SSR skips cleanup
    // while both browsers and Vitest createDOM() register unmount cleanup.
    if (getPlatform().isServer) return;

    const wasOpen = prevOpen.value;
    const wasSide = prevSide.value;
    prevOpen.value = currentOpen;
    prevSide.value = currentSide;

    if (!currentOpen) {
      const ownerEl = activeDragOwner.value;
      if (ownerEl) {
        stopPointerDrag(ownerEl);
        activeDragOwner.value = undefined;
      }
      if (drag.value && drag.value.state !== 'end') {
        drag.value = null;
      }
      return;
    }

    if (!wasOpen && currentOpen) {
      drag.value = null;
    } else if (wasSide !== currentSide) {
      const ownerEl = activeDragOwner.value;
      if (ownerEl) {
        stopPointerDrag(ownerEl);
        activeDragOwner.value = undefined;
      }
      drag.value = null;
      return;
    }

    if (isDragging) {
      const ownerEl = activeDragOwner.value;
      cleanup(() => {
        if (ownerEl && activeDragOwner.value === ownerEl) {
          stopPointerDrag(ownerEl);
          activeDragOwner.value = undefined;
        }
      });
    }
  });

  const base = useId();
  const ids: DrawerIds = {
    trigger: propIds?.trigger ?? `${base}-trigger`,
    content: propIds?.content ?? `${base}-content`,
    title: propIds?.title ?? `${base}-title`,
    description: propIds?.description ?? `${base}-description`,
  };

  useContextProvider(drawerContextId, {
    ids,
    open,
    setOpen$,
    modal,
    side,
    contentRef,
    drag,
    activeDragOwner,
  });

  return (
    <div
      {...rest}
      data-leve-drawer=""
      data-state={open.value ? 'open' : 'closed'}
      data-side={side.value}
    >
      <Slot />
    </div>
  );
});
