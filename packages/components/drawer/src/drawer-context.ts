import { createContextId, type QRL, type ReadonlySignal, type Signal } from '@builder.io/qwik';

export interface DrawerIds {
  trigger: string;
  content: string;
  title: string;
  description: string;
}

export type DrawerSide = 'top' | 'right' | 'bottom' | 'left';

export type DrawerDragState = 'move' | 'cancel' | 'end';

export interface DrawerDrag {
  state: DrawerDragState;
  x: number;
  y: number;
  progress: number;
}

export interface DrawerContext {
  ids: DrawerIds;
  open: ReadonlySignal<boolean>;
  setOpen$: QRL<(open: boolean) => Promise<void>>;
  modal: ReadonlySignal<boolean>;
  side: ReadonlySignal<DrawerSide>;
  contentRef: Signal<HTMLDialogElement | undefined>;
  drag: Signal<DrawerDrag | null>;
  activeDragOwner: Signal<HTMLElement | undefined>;
}

export const drawerContextId = createContextId<DrawerContext>('leve-ui.drawer');
