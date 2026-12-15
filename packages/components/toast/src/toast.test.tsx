import { component$, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it, vi } from 'vitest';
import { Toast, type ToastOptions, type ToastProviderProps } from './index';

async function waitFor(condition: () => boolean) {
  for (let i = 0; i < 20 && !condition(); i++)
    await new Promise((resolve) => setTimeout(resolve, 10));
}

function query(screen: HTMLElement, part: string) {
  return screen.querySelector<HTMLElement>(
    part ? `[data-leve-toast-${part}]` : '[data-leve-toast]',
  );
}

const Toaster = component$(() => {
  const toaster = Toast.useToaster<{ undo?: boolean }>();
  return (
    <Toast.Region class="region">
      <Toast.List class="list">
        {toaster.toasts.value.map((toast) => (
          <Toast.Root key={toast.id} toast={toast} class="toast" aria-describedby="hint">
            <Toast.Title class="title">{toast.title}</Toast.Title>
            {toast.description && <Toast.Description>{toast.description}</Toast.Description>}
            {toast.data?.undo && <Toast.Action>Undo</Toast.Action>}
            <Toast.Close aria-label="Close">×</Toast.Close>
          </Toast.Root>
        ))}
      </Toast.List>
    </Toast.Region>
  );
});

const Add = component$<{ options: ToastOptions<{ undo?: boolean }>; class: string }>((props) => {
  const toaster = Toast.useToaster<{ undo?: boolean }>();
  return (
    <button type="button" class={props.class} onClick$={() => toaster.add$(props.options)}>
      Add
    </button>
  );
});

const App = component$<ToastProviderProps>((props) => (
  <Toast.Provider {...props}>
    <Add class="add" options={{ title: 'Saved', description: 'Your changes were saved.' }} />
    <Add
      class="add-action"
      options={{ title: 'Deleted', type: 'background', data: { undo: true } }}
    />
    <Toaster />
  </Toast.Provider>
));

function flushRafQueue(
  rafQueue: Array<{ id: number; cb: FrameRequestCallback; cancelled: boolean }>,
) {
  const pending = rafQueue.splice(0, rafQueue.length);
  for (const item of pending) {
    if (!item.cancelled) item.cb(0);
  }
}

describe('Toast', () => {
  it('Region は section と aria-label（ホットキー付き）、List は ol で描画される', async () => {
    const { screen, render } = await createDOM();
    await render(<App />);

    const region = query(screen, 'region');
    expect(region?.tagName).toBe('SECTION');
    expect(region?.getAttribute('aria-label')).toBe('Notifications (F8)');
    expect(region?.getAttribute('tabindex')).toBe('-1');
    expect(region?.getAttribute('class')).toBe('region');
    expect(region?.getAttribute('data-placement')).toBe('bottom-end');
    expect(region?.hasAttribute('data-expanded')).toBe(false);
    expect(query(screen, 'list')?.tagName).toBe('OL');
    expect(query(screen, '')).toBeFalsy();
  });

  it('label・placement・hotkey を変えられる', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Toast.Provider placement="top" hotkey={['altKey', 'KeyT']}>
        <Toast.Region label="Alerts, {hotkey}">
          <Toast.List />
        </Toast.Region>
      </Toast.Provider>,
    );

    const region = query(screen, 'region');
    expect(region?.getAttribute('aria-label')).toBe('Alerts, alt+T');
    expect(region?.getAttribute('data-placement')).toBe('top');
  });

  it('add$ で通知が追加され、パーツと data 属性・CSS 変数が出力される', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<App />);

    await userEvent('.add', 'click');
    const toast = query(screen, '');
    expect(toast?.tagName).toBe('LI');
    expect(toast?.getAttribute('tabindex')).toBe('0');
    expect(toast?.hasAttribute('role')).toBe(false);
    expect(toast?.getAttribute('class')).toBe('toast');
    expect(toast?.getAttribute('aria-describedby')).toBe('hint');
    expect(toast?.getAttribute('data-state')).toBe('open');
    expect(toast?.getAttribute('data-type')).toBe('foreground');
    expect(toast?.getAttribute('data-placement')).toBe('bottom-end');
    expect(toast?.getAttribute('data-swipe-direction')).toBe('right');
    expect(toast?.hasAttribute('data-front')).toBe(true);
    expect(toast?.getAttribute('style')).toContain('--leve-toast-index:0');
    expect(toast?.getAttribute('style')).toContain('--leve-toast-count:1');
    expect(query(screen, 'title')?.textContent).toBe('Saved');
    expect(query(screen, 'description')?.textContent).toBe('Your changes were saved.');
    expect(query(screen, 'close')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'close')?.getAttribute('aria-label')).toBe('Close');
  });

  it('新しい通知が手前（index 0）になり、古い通知の index が増える', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<App />);

    await userEvent('.add', 'click');
    await userEvent('.add-action', 'click');
    const [older, newer] = Array.from(screen.querySelectorAll('[data-leve-toast]'));
    expect(older.getAttribute('style')).toContain('--leve-toast-index:1');
    expect(older.hasAttribute('data-front')).toBe(false);
    expect(newer.getAttribute('style')).toContain('--leve-toast-index:0');
    expect(newer.getAttribute('style')).toContain('--leve-toast-count:2');
    expect(newer.getAttribute('data-type')).toBe('background');
    expect(newer.querySelector('[data-leve-toast-action]')?.getAttribute('type')).toBe('button');
  });

  it('Close と Action で閉じ、一覧から消える', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<App />);

    await userEvent('.add', 'click');
    await userEvent('[data-leve-toast-close]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    await waitFor(() => !query(screen, ''));
    expect(query(screen, '')).toBeFalsy();

    await userEvent('.add-action', 'click');
    await userEvent('[data-leve-toast-action]', 'click');
    await waitFor(() => !query(screen, ''));
    expect(query(screen, '')).toBeFalsy();
  });

  it('swipeDirection は placement から決まり、明示もできる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<App placement="top" />);
    await userEvent('.add', 'click');
    expect(query(screen, '')?.getAttribute('data-swipe-direction')).toBe('up');

    const second = await createDOM();
    await second.render(<App placement="bottom-start" swipeDirection="down" />);
    await second.userEvent('.add', 'click');
    expect(query(second.screen, '')?.getAttribute('data-swipe-direction')).toBe('down');
  });

  it('閉じるアニメーション待機中のアンマウントで rAF をキャンセルし、保留中の remove$ を実行しない', async () => {
    const rafQueue: Array<{ id: number; cb: FrameRequestCallback; cancelled: boolean }> = [];
    let nextRafId = 1;
    const cancelSpy = vi.fn((id: number) => {
      const entry = rafQueue.find((item) => item.id === id);
      if (entry) entry.cancelled = true;
    });
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb, cancelled: false });
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', cancelSpy);

    try {
      const Host = component$(() => {
        const toaster = Toast.useToaster();
        const showList = useSignal(true);
        return (
          <>
            <button
              type="button"
              class="add-item"
              onClick$={() => toaster.add$({ title: 'Saved' })}
            >
              Add
            </button>
            <button type="button" class="unmount-list" onClick$={() => (showList.value = false)}>
              Unmount
            </button>
            <span class="toast-count">{toaster.toasts.value.length}</span>
            <Toast.Region>
              {showList.value && (
                <Toast.List>
                  {toaster.toasts.value.map((toast) => (
                    <Toast.Root key={toast.id} toast={toast}>
                      <Toast.Title>{toast.title}</Toast.Title>
                      <Toast.Close>Close</Toast.Close>
                    </Toast.Root>
                  ))}
                </Toast.List>
              )}
            </Toast.Region>
          </>
        );
      });

      // Case 0: unmount while outer requestAnimationFrame is pending
      const dom0 = await createDOM();
      await dom0.render(
        <Toast.Provider>
          <Host />
        </Toast.Provider>,
      );
      await dom0.userEvent('.add-item', 'click');
      const toastEl0 = query(dom0.screen, '');
      if (!toastEl0) throw new Error('Expected toast element');
      Object.defineProperty(toastEl0, 'getAnimations', {
        value: () => [{ finished: Promise.resolve() }],
        configurable: true,
      });

      await dom0.userEvent('[data-leve-toast-close]', 'click');
      expect(rafQueue).toHaveLength(1);
      const outerId = rafQueue[0].id;

      await dom0.userEvent('.unmount-list', 'click');
      expect(cancelSpy).toHaveBeenCalledWith(outerId);
      flushRafQueue(rafQueue);
      expect(rafQueue).toHaveLength(0);
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(dom0.screen.querySelector('.toast-count')?.textContent).toBe('1');

      rafQueue.length = 0;
      cancelSpy.mockClear();

      // Case 1: unmount while inner requestAnimationFrame is pending
      const dom1 = await createDOM();
      await dom1.render(
        <Toast.Provider>
          <Host />
        </Toast.Provider>,
      );
      await dom1.userEvent('.add-item', 'click');
      const toastEl1 = query(dom1.screen, '');
      if (!toastEl1) throw new Error('Expected toast element');
      Object.defineProperty(toastEl1, 'getAnimations', {
        value: () => [{ finished: Promise.resolve() }],
        configurable: true,
      });

      await dom1.userEvent('[data-leve-toast-close]', 'click');
      expect(rafQueue).toHaveLength(1);
      // Advance outer rAF so inner rAF is scheduled
      flushRafQueue(rafQueue);
      expect(rafQueue).toHaveLength(1);
      const innerId = rafQueue[0].id;

      await dom1.userEvent('.unmount-list', 'click');
      expect(cancelSpy).toHaveBeenCalledWith(innerId);
      flushRafQueue(rafQueue);
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(dom1.screen.querySelector('.toast-count')?.textContent).toBe('1');

      rafQueue.length = 0;
      cancelSpy.mockClear();

      // Case 2: unmount while Promise.allSettled(...).then(remove$) is pending
      const dom2 = await createDOM();
      await dom2.render(
        <Toast.Provider>
          <Host />
        </Toast.Provider>,
      );
      await dom2.userEvent('.add-item', 'click');
      let resolveAnimation!: () => void;
      const animationFinished = new Promise<void>((resolve) => {
        resolveAnimation = resolve;
      });
      const toastEl2 = query(dom2.screen, '');
      if (!toastEl2) throw new Error('Expected toast element');
      Object.defineProperty(toastEl2, 'getAnimations', {
        value: () => [{ finished: animationFinished }],
        configurable: true,
      });

      await dom2.userEvent('[data-leve-toast-close]', 'click');
      flushRafQueue(rafQueue);
      flushRafQueue(rafQueue);

      await dom2.userEvent('.unmount-list', 'click');
      resolveAnimation();
      await new Promise((resolve) => setTimeout(resolve, 20));
      await dom2.userEvent('.toast-count', 'noop');
      expect(dom2.screen.querySelector('.toast-count')?.textContent).toBe('1');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
