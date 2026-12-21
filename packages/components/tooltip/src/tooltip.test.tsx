import { $, component$, type PropsOf, Slot, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { installBrowserTimers } from '@leve-ui/vite-config/testing';
import { describe, expect, it, vi } from 'vitest';
import { Tooltip } from './index';

function query(screen: HTMLElement, part: string) {
  return screen.querySelector<HTMLElement>(
    part ? `[data-leve-tooltip-${part}]` : '[data-leve-tooltip]',
  );
}

describe('Tooltip', () => {
  it('各パーツが正しい要素・role・data 属性で描画される', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Tooltip.Root>
        <Tooltip.Trigger>Save</Tooltip.Trigger>
        <Tooltip.Content>
          Save the document
          <Tooltip.Arrow />
        </Tooltip.Content>
      </Tooltip.Root>,
    );

    expect(query(screen, '')?.tagName).toBe('SPAN');
    expect(query(screen, 'trigger')?.tagName).toBe('BUTTON');
    expect(query(screen, 'trigger')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'content')?.getAttribute('role')).toBe('tooltip');
    expect(query(screen, 'content')?.getAttribute('popover')).toBe('manual');
    expect(query(screen, 'content')?.tagName).toBe('SPAN');
    expect(query(screen, 'arrow')?.tagName).toBe('SPAN');
    expect(query(screen, 'arrow')?.getAttribute('aria-hidden')).toBe('true');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('Trigger の aria-describedby が Content を指す', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Tooltip.Root>
        <Tooltip.Trigger>Save</Tooltip.Trigger>
        <Tooltip.Content>Save the document</Tooltip.Content>
      </Tooltip.Root>,
    );

    const content = query(screen, 'content');
    expect(query(screen, 'trigger')?.getAttribute('aria-describedby')).toBe(content?.id);
  });

  it('フォーカスで開き、フォーカスが外れると閉じる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Tooltip.Root>
        <Tooltip.Trigger>Save</Tooltip.Trigger>
        <Tooltip.Content>Save the document</Tooltip.Content>
      </Tooltip.Root>,
    );

    await userEvent('[data-leve-tooltip-trigger]', 'focus');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'trigger')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'content')?.getAttribute('data-state')).toBe('open');

    await userEvent('[data-leve-tooltip-trigger]', 'blur');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('Root の ids で ID を上書きでき、独自の props は属性として出力されない', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Tooltip.Root ids={{ trigger: 't', content: 'c' }} openDelay={0} class="root">
        <Tooltip.Trigger class="trigger">Save</Tooltip.Trigger>
        <Tooltip.Content side="bottom" class="content">
          Save the document
        </Tooltip.Content>
      </Tooltip.Root>,
    );

    expect(query(screen, 'trigger')?.id).toBe('t');
    expect(query(screen, 'content')?.id).toBe('c');
    expect(query(screen, '')?.className).toBe('root');
    expect(query(screen, '')?.hasAttribute('opendelay')).toBe(false);
    expect(query(screen, 'trigger')?.className).toBe('trigger');
    expect(query(screen, 'content')?.className).toBe('content');
    expect(query(screen, 'content')?.hasAttribute('side')).toBe(false);
  });

  it('Trigger に as で要素名を渡すとその要素で描画され、不要な type="button" を付けない', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Tooltip.Root>
        <Tooltip.Trigger as="a" href="#help" class="custom-link">
          Help
        </Tooltip.Trigger>
        <Tooltip.Content>Open help</Tooltip.Content>
      </Tooltip.Root>,
    );

    const trigger = query(screen, 'trigger');
    const content = query(screen, 'content');
    expect(trigger?.tagName).toBe('A');
    expect(trigger?.hasAttribute('type')).toBe(false);
    expect(trigger?.getAttribute('href')).toBe('#help');
    expect(trigger?.className).toBe('custom-link');
    expect(trigger?.getAttribute('aria-describedby')).toBe(content?.id);

    await userEvent('[data-leve-tooltip-trigger]', 'focus');
    expect(query(screen, 'trigger')?.getAttribute('data-state')).toBe('open');
  });

  it('Trigger に as で Qwik コンポーネントを渡すと属性とハンドラが合成される', async () => {
    type CustomLinkProps = PropsOf<'a'> & {
      prefetch?: boolean;
    };

    const CustomLink = component$<CustomLinkProps>(({ prefetch, onFocus$, onClick$, ...props }) => {
      const internalFocuses = useSignal(0);
      const internalClicks = useSignal(0);

      return (
        <a
          {...props}
          data-prefetch={prefetch ? 'true' : undefined}
          data-internal-focuses={internalFocuses.value}
          data-internal-clicks={internalClicks.value}
          onFocus$={[
            $(() => {
              internalFocuses.value += 1;
            }),
            onFocus$,
          ]}
          onClick$={[
            $(() => {
              internalClicks.value += 1;
            }),
            onClick$,
          ]}
        >
          <Slot />
        </a>
      );
    });

    const Parent = component$(() => {
      const consumerClicks = useSignal(0);

      return (
        <Tooltip.Root>
          <Tooltip.Trigger
            as={CustomLink}
            href="/docs"
            prefetch
            onClick$={() => {
              consumerClicks.value += 1;
            }}
          >
            Docs ({consumerClicks.value})
          </Tooltip.Trigger>
          <Tooltip.Content>Read the docs</Tooltip.Content>
        </Tooltip.Root>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Parent />);

    const trigger = query(screen, 'trigger');
    const content = query(screen, 'content');
    expect(trigger?.tagName).toBe('A');
    expect(trigger?.hasAttribute('type')).toBe(false);
    expect(trigger?.getAttribute('href')).toBe('/docs');
    expect(trigger?.getAttribute('data-prefetch')).toBe('true');
    expect(trigger?.getAttribute('aria-describedby')).toBe(content?.id);
    expect(trigger?.getAttribute('data-state')).toBe('closed');

    await userEvent('[data-leve-tooltip-trigger]', 'focus');
    expect(trigger?.getAttribute('data-state')).toBe('open');
    expect(trigger?.getAttribute('data-internal-focuses')).toBe('1');

    await userEvent('[data-leve-tooltip-trigger]', 'click');
    expect(trigger?.getAttribute('data-internal-clicks')).toBe('1');
    expect(trigger?.textContent).toBe('Docs (1)');
  });

  it('Trigger に利用者が指定した aria-describedby を Content の ID と合成し重複させない', async () => {
    const { screen, render } = await createDOM();
    await render(
      <>
        <Tooltip.Root ids={{ content: 'tip-1' }}>
          <Tooltip.Trigger aria-describedby="hint-1">Save</Tooltip.Trigger>
          <Tooltip.Content>Save document</Tooltip.Content>
        </Tooltip.Root>
        <Tooltip.Root ids={{ content: 'tip-2' }}>
          <Tooltip.Trigger aria-describedby="hint-2 tip-2">Delete</Tooltip.Trigger>
          <Tooltip.Content>Delete document</Tooltip.Content>
        </Tooltip.Root>
      </>,
    );

    const [first, second] = screen.querySelectorAll('[data-leve-tooltip-trigger]');
    expect(first.getAttribute('aria-describedby')).toBe('hint-1 tip-1');
    expect(second.getAttribute('aria-describedby')).toBe('hint-2 tip-2');
  });

  it('フォーカス中の Trigger からポインタが離れても閉じず、blur で閉じる', async () => {
    const timers = installBrowserTimers(vi);
    try {
      const { screen, render, userEvent } = await createDOM();
      await render(
        <Tooltip.Root closeDelay={100}>
          <Tooltip.Trigger>Save</Tooltip.Trigger>
          <Tooltip.Content>Save document</Tooltip.Content>
        </Tooltip.Root>,
      );

      await userEvent('[data-leve-tooltip-trigger]', 'focus');
      expect(query(screen, '')?.getAttribute('data-state')).toBe('open');

      await userEvent('[data-leve-tooltip-trigger]', 'pointerenter', { pointerType: 'mouse' });
      await userEvent('[data-leve-tooltip-trigger]', 'pointerleave', { pointerType: 'mouse' });

      expect(timers.scheduledIds).toEqual([]);
      vi.advanceTimersByTime(500);
      await userEvent('[data-leve-tooltip]', 'noop');
      expect(query(screen, '')?.getAttribute('data-state')).toBe('open');

      await userEvent('[data-leve-tooltip-trigger]', 'blur');
      expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    } finally {
      timers.cleanup();
    }
  });

  it('ポインタ押下経由のフォーカスではツールチップを開かず、キーボードフォーカスでは開く', async () => {
    const timers = installBrowserTimers(vi);
    try {
      const { screen, render, userEvent } = await createDOM();
      await render(
        <Tooltip.Root openDelay={500} closeDelay={100}>
          <Tooltip.Trigger>Save</Tooltip.Trigger>
          <Tooltip.Content>Save document</Tooltip.Content>
        </Tooltip.Root>,
      );

      await userEvent('[data-leve-tooltip-trigger]', 'pointerdown', { pointerType: 'mouse' });
      await userEvent('[data-leve-tooltip-trigger]', 'focus');
      await userEvent('[data-leve-tooltip-trigger]', 'pointerup', { pointerType: 'mouse' });
      await userEvent('[data-leve-tooltip-trigger]', 'pointerleave', { pointerType: 'mouse' });

      expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
      expect(timers.scheduledIds).toEqual([]);

      await userEvent('[data-leve-tooltip-trigger]', 'blur');
      await userEvent('[data-leve-tooltip-trigger]', 'focus');
      expect(query(screen, '')?.getAttribute('data-state')).toBe('open');

      await userEvent('[data-leve-tooltip-trigger]', 'pointerleave', { pointerType: 'mouse' });
      vi.advanceTimersByTime(500);
      await userEvent('[data-leve-tooltip]', 'noop');
      expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    } finally {
      timers.cleanup();
    }
  });

  it('openDelay タイマー待機中にアンマウントするとタイマーがクリアされる', async () => {
    const timers = installBrowserTimers(vi);
    const openChanges: boolean[] = [];
    try {
      const Host = component$(() => {
        const mounted = useSignal(true);
        return (
          <>
            <button type="button" class="unmount" onClick$={() => (mounted.value = false)}>
              Unmount
            </button>
            {mounted.value && (
              <Tooltip.Root openDelay={500} onOpenChange$={(open) => openChanges.push(open)}>
                <Tooltip.Trigger>Save</Tooltip.Trigger>
                <Tooltip.Content>Save document</Tooltip.Content>
              </Tooltip.Root>
            )}
          </>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<Host />);

      await userEvent('[data-leve-tooltip-trigger]', 'pointerenter', { pointerType: 'mouse' });
      await userEvent('.unmount', 'click');

      expect(timers.clearedIds.length).toBeGreaterThanOrEqual(1);
      expect(query(screen, '')).toBeFalsy();

      vi.advanceTimersByTime(1000);
      expect(openChanges).toEqual([]);
    } finally {
      timers.cleanup();
    }
  });

  it('defaultOpen と onOpenChange$ で非制御の初期表示と変更通知が動作する', async () => {
    const Uncontrolled = component$(() => {
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Tooltip.Root
            defaultOpen
            onOpenChange$={$((open: boolean) => {
              log.value = [...log.value, open];
            })}
          >
            <Tooltip.Trigger>Save</Tooltip.Trigger>
            <Tooltip.Content>Save document</Tooltip.Content>
          </Tooltip.Root>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Uncontrolled />);

    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'trigger')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'content')?.getAttribute('data-state')).toBe('open');

    await userEvent('[data-leve-tooltip-trigger]', 'blur');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');
  });

  it('bind:open と onOpenChange$ で制御モードが動作し、外部変更では onOpenChange$ を呼ばない', async () => {
    const Controlled = component$(() => {
      const open = useSignal(true);
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Tooltip.Root
            bind:open={open}
            onOpenChange$={$((next: boolean) => {
              log.value = [...log.value, next];
            })}
          >
            <Tooltip.Trigger>Save</Tooltip.Trigger>
            <Tooltip.Content>Save document</Tooltip.Content>
          </Tooltip.Root>
          <button
            type="button"
            class="external-toggle"
            onClick$={() => {
              open.value = !open.value;
            }}
          >
            Toggle
          </button>
          <output class="state">{String(open.value)}</output>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');

    await userEvent('[data-leve-tooltip-trigger]', 'blur');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('.external-toggle', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'content')?.getAttribute('data-state')).toBe('open');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('.external-toggle', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('[data-leve-tooltip-trigger]', 'focus');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(screen.querySelector('.state')?.textContent).toBe('true');
    expect(screen.querySelector('.log')?.textContent).toBe('[false,true]');
  });
});
