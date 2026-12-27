import { $, component$, type PropsOf, Slot, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { installBrowserTimers } from '@leve-ui/vite-config/testing';
import { describe, expect, it, vi } from 'vitest';
import { Menu } from './index';

function query(screen: HTMLElement, part: string) {
  return screen.querySelector<HTMLElement>(part ? `[data-leve-menu-${part}]` : '[data-leve-menu]');
}

const BasicMenu = component$(() => (
  <Menu.Root>
    <Menu.Trigger>Actions</Menu.Trigger>
    <Menu.Content>
      <Menu.Item>New file</Menu.Item>
      <Menu.Item disabled textValue="Paste">
        Paste ⌘V
      </Menu.Item>
      <Menu.Separator />
      <Menu.Group>
        <Menu.GroupLabel>Share</Menu.GroupLabel>
        <Menu.Item>Copy link</Menu.Item>
      </Menu.Group>
      <Menu.Arrow />
    </Menu.Content>
  </Menu.Root>
));

describe('Menu', () => {
  it('各パーツが正しい要素・role・data 属性で描画される', async () => {
    const { screen, render } = await createDOM();
    await render(<BasicMenu />);

    expect(query(screen, '')?.tagName).toBe('DIV');
    expect(query(screen, 'trigger')?.getAttribute('type')).toBe('button');
    expect(query(screen, 'content')?.getAttribute('role')).toBe('menu');
    expect(query(screen, 'content')?.getAttribute('popover')).toBe('manual');
    expect(query(screen, 'item')?.getAttribute('role')).toBe('menuitem');
    expect(query(screen, 'item')?.getAttribute('tabindex')).toBe('-1');
    expect(query(screen, 'separator')?.getAttribute('role')).toBe('separator');
    expect(query(screen, 'group')?.getAttribute('role')).toBe('group');
    expect(query(screen, 'arrow')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('Trigger と Content、Group と GroupLabel の ARIA 属性が関連付けられる', async () => {
    const { screen, render } = await createDOM();
    await render(<BasicMenu />);

    const trigger = query(screen, 'trigger');
    const content = query(screen, 'content');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-controls')).toBe(content?.id);
    expect(content?.getAttribute('aria-labelledby')).toBe(trigger?.id);
    expect(query(screen, 'group')?.getAttribute('aria-labelledby')).toBe(
      query(screen, 'group-label')?.id,
    );
  });

  it('無効な項目に aria-disabled と data-disabled、textValue に data-text-value が付く', async () => {
    const { screen, render } = await createDOM();
    await render(<BasicMenu />);

    const paste = screen.querySelectorAll('[data-leve-menu-item]')[1];
    expect(paste.getAttribute('aria-disabled')).toBe('true');
    expect(paste.hasAttribute('data-disabled')).toBe(true);
    expect(paste.getAttribute('data-text-value')).toBe('Paste');
    expect(paste.hasAttribute('disabled')).toBe(false);
    expect(paste.hasAttribute('textvalue')).toBe(false);
  });

  it('Trigger で開閉し、項目のクリックで onSelect$ を呼んで閉じる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(<BasicMenu />);

    await userEvent('[data-leve-menu-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'trigger')?.getAttribute('aria-expanded')).toBe('true');

    await userEvent('[data-leve-menu-item]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('closeOnSelect={false} と無効な項目では、クリックしても閉じない', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root defaultOpen>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item closeOnSelect={false} class="keep">
            Keep open
          </Menu.Item>
          <Menu.Item disabled class="disabled">
            Disabled
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );

    await userEvent('.keep', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    await userEvent('.disabled', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
  });

  it('CheckboxItem は role="menuitemcheckbox" と aria-checked を出力し、クリックで切り替わる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root defaultOpen>
        <Menu.Content>
          <Menu.CheckboxItem defaultChecked closeOnSelect={false}>
            <Menu.ItemIndicator>✓</Menu.ItemIndicator>
            Show grid
          </Menu.CheckboxItem>
        </Menu.Content>
      </Menu.Root>,
    );

    const item = query(screen, 'checkbox-item');
    const indicator = query(screen, 'item-indicator');
    expect(item?.getAttribute('role')).toBe('menuitemcheckbox');
    expect(item?.getAttribute('aria-checked')).toBe('true');
    expect(item?.getAttribute('data-state')).toBe('checked');
    expect(indicator?.hasAttribute('hidden')).toBe(false);
    expect(indicator?.getAttribute('aria-hidden')).toBe('true');

    await userEvent('[data-leve-menu-checkbox-item]', 'click');
    expect(item?.getAttribute('aria-checked')).toBe('false');
    expect(indicator?.hasAttribute('hidden')).toBe(true);
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
  });

  it('RadioItem は 1 つだけ aria-checked="true" になり、RadioGroup は role="group"', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root defaultOpen>
        <Menu.Content>
          <Menu.RadioGroup defaultValue="100" aria-label="Zoom">
            <Menu.RadioItem value="100">100%</Menu.RadioItem>
            <Menu.RadioItem value="200" class="two">
              200%
            </Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Root>,
    );

    expect(query(screen, 'radio-group')?.getAttribute('role')).toBe('group');
    const [one, two] = screen.querySelectorAll('[data-leve-menu-radio-item]');
    expect(one.getAttribute('role')).toBe('menuitemradio');
    expect(one.getAttribute('aria-checked')).toBe('true');
    expect(two.getAttribute('aria-checked')).toBe('false');
    expect(two.hasAttribute('value')).toBe(false);

    await userEvent('.two', 'click');
    expect(one.getAttribute('aria-checked')).toBe('false');
    expect(two.getAttribute('aria-checked')).toBe('true');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('SubTrigger と SubContent の ARIA 属性が関連付けられ、親が閉じるとサブメニューも閉じる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root defaultOpen>
        <Menu.Trigger>File</Menu.Trigger>
        <Menu.Content>
          <Menu.Sub defaultOpen>
            <Menu.SubTrigger>Share</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item>Email</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Root>,
    );

    const subTrigger = query(screen, 'sub-trigger');
    const subContent = query(screen, 'sub-content');
    expect(subTrigger?.getAttribute('role')).toBe('menuitem');
    expect(subTrigger?.getAttribute('aria-haspopup')).toBe('menu');
    expect(subTrigger?.getAttribute('aria-expanded')).toBe('true');
    expect(subTrigger?.getAttribute('aria-controls')).toBe(subContent?.id);
    expect(subContent?.getAttribute('role')).toBe('menu');
    expect(subContent?.getAttribute('aria-labelledby')).toBe(subTrigger?.id);
    expect(query(screen, 'sub')?.getAttribute('data-state')).toBe('open');

    await userEvent('[data-leve-menu-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(query(screen, 'sub')?.getAttribute('data-state')).toBe('closed');
  });

  it('ContextTrigger は data 属性を出力し、contextmenu で開く。Content は aria-label で名前が付く', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root>
        <Menu.ContextTrigger class="area" aria-describedby="hint">
          Right-click here
        </Menu.ContextTrigger>
        <Menu.Content aria-label="Page">
          <Menu.Item>Reload</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );

    const area = query(screen, 'context-trigger');
    const content = query(screen, 'content');
    expect(area?.tagName).toBe('DIV');
    expect(area?.hasAttribute('role')).toBe(false);
    expect(area?.getAttribute('class')).toBe('area');
    expect(area?.getAttribute('aria-describedby')).toBe('hint');
    expect(area?.getAttribute('data-state')).toBe('closed');
    expect(area?.hasAttribute('data-disabled')).toBe(false);
    expect(content?.getAttribute('aria-label')).toBe('Page');
    expect(content?.hasAttribute('aria-labelledby')).toBe(false);

    await userEvent('[data-leve-menu-context-trigger]', 'contextmenu');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(area?.getAttribute('data-state')).toBe('open');
    expect(content?.getAttribute('data-state')).toBe('open');
  });

  it('無効な ContextTrigger は data-disabled を出力し、contextmenu で開かない', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root>
        <Menu.ContextTrigger disabled>Right-click here</Menu.ContextTrigger>
        <Menu.Content aria-label="Page">
          <Menu.Item>Reload</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );

    const area = query(screen, 'context-trigger');
    expect(area?.hasAttribute('data-disabled')).toBe(true);
    expect(area?.hasAttribute('disabled')).toBe(false);
    await userEvent('[data-leve-menu-context-trigger]', 'contextmenu');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('Trigger に as で Qwik コンポーネントを渡すと属性とハンドラが合成される', async () => {
    type CustomButtonProps = PropsOf<'button'> & {
      variant?: string;
    };

    const CustomButton = component$<CustomButtonProps>(({ variant, onClick$, ...props }) => {
      const internalClicks = useSignal(0);

      return (
        <button
          type="button"
          {...props}
          data-variant={variant}
          data-internal-clicks={internalClicks.value}
          onClick$={[
            $(() => {
              internalClicks.value += 1;
            }),
            onClick$,
          ]}
        >
          <Slot />
        </button>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root>
        <Menu.Trigger as={CustomButton} variant="ghost">
          Actions
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item>New file</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );

    const trigger = query(screen, 'trigger');
    const content = query(screen, 'content');
    expect(trigger?.tagName).toBe('BUTTON');
    expect(trigger?.getAttribute('data-variant')).toBe('ghost');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-controls')).toBe(content?.id);

    await userEvent('[data-leve-menu-trigger]', 'click');
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    expect(trigger?.getAttribute('data-internal-clicks')).toBe('1');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
  });

  it('Item に as で要素名や Qwik コンポーネントを渡すと属性が維持され、クリックで閉じてハンドラが合成される', async () => {
    type CustomLinkProps = PropsOf<'a'> & {
      prefetch?: boolean;
    };

    const CustomLink = component$<CustomLinkProps>(({ prefetch, onClick$, ...props }) => {
      const internalClicks = useSignal(0);

      return (
        <a
          {...props}
          data-prefetch={prefetch ? 'true' : undefined}
          data-internal-clicks={internalClicks.value}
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
      const linkClicks = useSignal(0);

      return (
        <Menu.Root defaultOpen>
          <Menu.Trigger>Links</Menu.Trigger>
          <Menu.Content>
            <Menu.Item as="a" href="#docs" class="plain-link">
              Docs
            </Menu.Item>
            <Menu.Item
              as={CustomLink}
              href="/components"
              prefetch
              class="custom-link"
              onClick$={() => {
                linkClicks.value += 1;
              }}
            >
              Components ({linkClicks.value})
            </Menu.Item>
          </Menu.Content>
        </Menu.Root>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Parent />);

    const plain = screen.querySelector('.plain-link');
    const custom = screen.querySelector('.custom-link');
    expect(plain?.tagName).toBe('A');
    expect(plain?.getAttribute('role')).toBe('menuitem');
    expect(plain?.getAttribute('tabindex')).toBe('-1');
    expect(plain?.getAttribute('href')).toBe('#docs');

    expect(custom?.tagName).toBe('A');
    expect(custom?.getAttribute('role')).toBe('menuitem');
    expect(custom?.getAttribute('tabindex')).toBe('-1');
    expect(custom?.getAttribute('href')).toBe('/components');
    expect(custom?.getAttribute('data-prefetch')).toBe('true');

    await userEvent('.custom-link', 'click');
    expect(custom?.getAttribute('data-internal-clicks')).toBe('1');
    expect(custom?.textContent).toBe('Components (1)');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
  });

  it('Content / SubContent の aria-labelledby / aria-label / tabIndex を維持する', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Menu.Root defaultOpen>
        <Menu.Trigger>File</Menu.Trigger>
        <Menu.Content aria-labelledby="custom-menu-label" tabIndex={0}>
          <Menu.Sub defaultOpen>
            <Menu.SubTrigger>Share</Menu.SubTrigger>
            <Menu.SubContent aria-label="Share options" tabIndex={0}>
              <Menu.Item>Email</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Root>,
    );

    const content = query(screen, 'content');
    const subContent = query(screen, 'sub-content');
    expect(content?.getAttribute('aria-labelledby')).toBe('custom-menu-label');
    expect(content?.getAttribute('tabindex')).toBe('0');
    expect(subContent?.getAttribute('aria-label')).toBe('Share options');
    expect(subContent?.hasAttribute('aria-labelledby')).toBe(false);
    expect(subContent?.getAttribute('tabindex')).toBe('0');
  });

  it('RTL では SubTrigger を ArrowLeft で開き、SubContent を ArrowRight で閉じる', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <div dir="rtl">
        <Menu.Root defaultOpen>
          <Menu.Trigger>File</Menu.Trigger>
          <Menu.Content>
            <Menu.Sub>
              <Menu.SubTrigger>Share</Menu.SubTrigger>
              <Menu.SubContent>
                <Menu.Item>Email</Menu.Item>
              </Menu.SubContent>
            </Menu.Sub>
          </Menu.Content>
        </Menu.Root>
      </div>,
    );

    const sub = query(screen, 'sub');
    const subTrigger = query(screen, 'sub-trigger');
    const subContent = query(screen, 'sub-content');
    if (!subTrigger || !subContent) throw new Error('Expected subTrigger and subContent');

    // ArrowRight should NOT open in RTL
    await userEvent(subTrigger, 'keydown', { key: 'ArrowRight', target: subTrigger });
    expect(sub?.getAttribute('data-state')).toBe('closed');

    // ArrowLeft opens in RTL
    await userEvent(subTrigger, 'keydown', { key: 'ArrowLeft', target: subTrigger });
    expect(sub?.getAttribute('data-state')).toBe('open');

    // ArrowLeft should NOT close in RTL
    await userEvent(subContent, 'keydown', { key: 'ArrowLeft', target: subContent });
    expect(sub?.getAttribute('data-state')).toBe('open');

    // ArrowRight closes in RTL
    await userEvent(subContent, 'keydown', { key: 'ArrowRight', target: subContent });
    expect(sub?.getAttribute('data-state')).toBe('closed');
  });

  it('Content / SubContent の ArrowLeft / ArrowRight でページスクロールを抑止する', async () => {
    const contentPrevented: boolean[] = [];
    const subContentPrevented: boolean[] = [];
    const { screen, render, userEvent } = await createDOM();
    await render(
      <Menu.Root defaultOpen>
        <Menu.Trigger>File</Menu.Trigger>
        <Menu.Content onKeyDown$={(event) => contentPrevented.push(event.defaultPrevented)}>
          <Menu.Sub defaultOpen>
            <Menu.SubTrigger>Share</Menu.SubTrigger>
            <Menu.SubContent
              onKeyDown$={(event) => subContentPrevented.push(event.defaultPrevented)}
            >
              <Menu.Item>Email</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Root>,
    );

    const content = query(screen, 'content');
    const subContent = query(screen, 'sub-content');
    if (!content || !subContent) throw new Error('Expected content and subContent');

    await userEvent(content, 'keydown', { key: 'ArrowRight', target: content });
    await userEvent(content, 'keydown', { key: 'ArrowLeft', target: content });
    expect(contentPrevented).toEqual([true, true]);

    await userEvent(subContent, 'keydown', { key: 'ArrowLeft', target: subContent });
    await userEvent(subContent, 'keydown', { key: 'ArrowRight', target: subContent });
    expect(subContentPrevented).toEqual([true, true]);
  });

  it('ContextTrigger のマルチタッチで前のタイマーを破棄して非プライマリ指では再開せず、アンマウント時に保留中のタイマーをクリアする', async () => {
    const timers = installBrowserTimers(vi);
    try {
      const Host = component$(() => {
        const mounted = useSignal(true);
        return (
          <>
            <button type="button" class="unmount" onClick$={() => (mounted.value = false)}>
              Unmount
            </button>
            {mounted.value && (
              <Menu.Root>
                <Menu.ContextTrigger>Area</Menu.ContextTrigger>
                <Menu.Content aria-label="Context">
                  <Menu.Item>Item</Menu.Item>
                </Menu.Content>
              </Menu.Root>
            )}
          </>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<Host />);

      const area = query(screen, 'context-trigger');
      if (!area) throw new Error('Expected context trigger');

      await userEvent(area, 'pointerdown', {
        pointerType: 'touch',
        isPrimary: true,
        clientX: 10,
        clientY: 20,
        target: area,
      });
      expect(timers.scheduledIds).toEqual([1]);

      // Secondary touch cancels the first pending timer without starting a new long press
      await userEvent(area, 'pointerdown', {
        pointerType: 'touch',
        isPrimary: false,
        clientX: 30,
        clientY: 40,
        target: area,
      });
      expect(new Set(timers.clearedIds)).toEqual(new Set([1]));
      expect(timers.scheduledIds).toEqual([1]);

      vi.advanceTimersByTime(1000);
      await userEvent(area, 'noop');
      expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');

      // Primary touch followed by unmount clears the pending timer cleanly
      await userEvent(area, 'pointerdown', {
        pointerType: 'touch',
        isPrimary: true,
        clientX: 15,
        clientY: 25,
        target: area,
      });
      expect(timers.scheduledIds).toEqual([1, 2]);

      await userEvent('.unmount', 'click');
      expect(new Set(timers.clearedIds)).toEqual(new Set([1, 2]));

      vi.advanceTimersByTime(1000);
      expect(query(screen, 'context-trigger')).toBeFalsy();
    } finally {
      timers.cleanup();
    }
  });

  it('ContextTrigger のタッチ移動（10px 超）でロングプレスをキャンセルし、古い pointerup では新しいロングプレスを取り消さない', async () => {
    const timers = installBrowserTimers(vi);
    try {
      const { screen, render, userEvent } = await createDOM();
      await render(
        <Menu.Root>
          <Menu.ContextTrigger>Area</Menu.ContextTrigger>
          <Menu.Content>
            <Menu.Item>Cut</Menu.Item>
          </Menu.Content>
        </Menu.Root>,
      );

      const area = query(screen, 'context-trigger');
      if (!area) throw new Error('Expected context trigger');

      // Moving beyond tolerance cancels the pending long press
      await userEvent(area, 'pointerdown', {
        pointerType: 'touch',
        isPrimary: true,
        clientX: 100,
        clientY: 100,
        target: area,
      });
      expect(timers.scheduledIds).toEqual([1]);

      await userEvent(area, 'pointermove', {
        pointerType: 'touch',
        isPrimary: true,
        clientX: 120,
        clientY: 100,
        target: area,
      });
      expect(new Set(timers.clearedIds)).toEqual(new Set([1]));

      vi.advanceTimersByTime(1000);
      await userEvent(area, 'noop');
      expect(area.getAttribute('data-state')).toBe('closed');

      // Rapid second press after a release whose cancelLongPress$ resolves late
      await userEvent(area, 'pointerup', { pointerType: 'touch', target: area });
      await userEvent(area, 'pointerdown', {
        pointerType: 'touch',
        isPrimary: true,
        clientX: 100,
        clientY: 100,
        target: area,
      });
      expect(timers.scheduledIds).toEqual([1, 2]);

      // Keep leveLongPress.active true while dispatching the stale pointerup so only
      // cancelLongPress$ observes the already-started newer active press sequence.
      const triggerEl = area as HTMLElement & {
        leveLongPress?: { active: boolean; seq: number; x: number; y: number };
      };
      const seq = triggerEl.leveLongPress?.seq ?? 0;
      triggerEl.leveLongPress = {
        get active() {
          return true;
        },
        set active(_next: boolean) {
          // Stale pointerup QRL runs without mutating the newer press's sync state
        },
        seq,
        x: 100,
        y: 100,
      };

      await userEvent(area, 'pointerup', { pointerType: 'touch', target: area });
      expect(new Set(timers.clearedIds)).toEqual(new Set([1]));

      vi.advanceTimersByTime(1000);
      await userEvent(area, 'noop');
      expect(area.getAttribute('data-state')).toBe('open');
    } finally {
      timers.cleanup();
    }
  });

  it('Menu.Root の defaultOpen と onOpenChange$ で非制御の初期開閉と変更通知が動作する', async () => {
    const Uncontrolled = component$(() => {
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Menu.Root
            defaultOpen
            onOpenChange$={$((open: boolean) => {
              log.value = [...log.value, open];
            })}
          >
            <Menu.Trigger>Actions</Menu.Trigger>
            <Menu.Content>
              <Menu.Item>New file</Menu.Item>
            </Menu.Content>
          </Menu.Root>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Uncontrolled />);

    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'trigger')?.getAttribute('aria-expanded')).toBe('true');

    await userEvent('[data-leve-menu-item]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');
  });

  it('Menu.Root の bind:open と onOpenChange$ で制御モードが動作し、外部変更では onOpenChange$ を呼ばない', async () => {
    const Controlled = component$(() => {
      const open = useSignal(true);
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Menu.Root
            bind:open={open}
            onOpenChange$={$((next: boolean) => {
              log.value = [...log.value, next];
            })}
          >
            <Menu.Trigger>Actions</Menu.Trigger>
            <Menu.Content>
              <Menu.Item>New file</Menu.Item>
            </Menu.Content>
          </Menu.Root>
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

    await userEvent('[data-leve-menu-item]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('.external-toggle', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('open');
    expect(query(screen, 'trigger')?.getAttribute('aria-expanded')).toBe('true');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('[data-leve-menu-trigger]', 'click');
    expect(query(screen, '')?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false,false]');
  });

  it('Menu.Sub の bind:open と onOpenChange$ がキーボード操作・親クローズ・外部更新と同期する', async () => {
    const ControlledSub = component$(() => {
      const subOpen = useSignal(false);
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Menu.Root defaultOpen>
            <Menu.Trigger>File</Menu.Trigger>
            <Menu.Content>
              <Menu.Sub
                bind:open={subOpen}
                onOpenChange$={$((next: boolean) => {
                  log.value = [...log.value, next];
                })}
              >
                <Menu.SubTrigger>Share</Menu.SubTrigger>
                <Menu.SubContent>
                  <Menu.Item>Email</Menu.Item>
                </Menu.SubContent>
              </Menu.Sub>
            </Menu.Content>
          </Menu.Root>
          <button
            type="button"
            class="external-sub"
            onClick$={() => {
              subOpen.value = true;
            }}
          >
            Open sub
          </button>
          <output class="sub-state">{String(subOpen.value)}</output>
          <output class="sub-log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledSub />);

    const sub = query(screen, 'sub');
    const subTrigger = query(screen, 'sub-trigger');
    const subContent = query(screen, 'sub-content');
    if (!subTrigger || !subContent) throw new Error('Expected submenu parts');

    await userEvent(subTrigger, 'keydown', { key: 'ArrowRight', target: subTrigger });
    expect(sub?.getAttribute('data-state')).toBe('open');
    expect(screen.querySelector('.sub-state')?.textContent).toBe('true');
    expect(screen.querySelector('.sub-log')?.textContent).toBe('[true]');

    await userEvent(subContent, 'keydown', { key: 'ArrowLeft', target: subContent });
    expect(sub?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.sub-state')?.textContent).toBe('false');
    expect(screen.querySelector('.sub-log')?.textContent).toBe('[true,false]');

    // External toggle opens without invoking onOpenChange$
    await userEvent('.external-sub', 'click');
    expect(sub?.getAttribute('data-state')).toBe('open');
    expect(screen.querySelector('.sub-log')?.textContent).toBe('[true,false]');

    // Closing parent menu closes controlled submenu and notifies onOpenChange$
    await userEvent('[data-leve-menu-trigger]', 'click');
    expect(sub?.getAttribute('data-state')).toBe('closed');
    expect(screen.querySelector('.sub-state')?.textContent).toBe('false');
    expect(screen.querySelector('.sub-log')?.textContent).toBe('[true,false,false]');
  });

  it('Menu.CheckboxItem の bind:checked と onCheckedChange$ で制御モードが動作する', async () => {
    const ControlledCheckbox = component$(() => {
      const checked = useSignal(true);
      const log = useSignal<boolean[]>([]);
      return (
        <div>
          <Menu.Root defaultOpen>
            <Menu.Content>
              <Menu.CheckboxItem
                bind:checked={checked}
                closeOnSelect={false}
                onCheckedChange$={$((next: boolean) => {
                  log.value = [...log.value, next];
                })}
              >
                <Menu.ItemIndicator>✓</Menu.ItemIndicator>
                Show grid
              </Menu.CheckboxItem>
            </Menu.Content>
          </Menu.Root>
          <button
            type="button"
            class="external-check"
            onClick$={() => {
              checked.value = !checked.value;
            }}
          >
            Toggle checked
          </button>
          <output class="state">{String(checked.value)}</output>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledCheckbox />);

    const item = query(screen, 'checkbox-item');
    const indicator = query(screen, 'item-indicator');
    expect(item?.getAttribute('aria-checked')).toBe('true');
    expect(item?.getAttribute('data-state')).toBe('checked');
    expect(indicator?.hasAttribute('hidden')).toBe(false);

    await userEvent('[data-leve-menu-checkbox-item]', 'click');
    expect(item?.getAttribute('aria-checked')).toBe('false');
    expect(indicator?.hasAttribute('hidden')).toBe(true);
    expect(screen.querySelector('.state')?.textContent).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');

    await userEvent('.external-check', 'click');
    expect(item?.getAttribute('aria-checked')).toBe('true');
    expect(item?.getAttribute('data-state')).toBe('checked');
    expect(indicator?.hasAttribute('hidden')).toBe(false);
    expect(screen.querySelector('.log')?.textContent).toBe('[false]');
  });

  it('Menu.RadioGroup の bind:value と onValueChange$ で制御モードが動作する', async () => {
    const ControlledRadio = component$(() => {
      const value = useSignal<string | null>('100');
      const log = useSignal<string[]>([]);
      return (
        <div>
          <Menu.Root defaultOpen>
            <Menu.Content>
              <Menu.RadioGroup
                bind:value={value}
                aria-label="Zoom"
                onValueChange$={$((next: string) => {
                  log.value = [...log.value, next];
                })}
              >
                <Menu.RadioItem value="100" class="r-100">
                  100%
                </Menu.RadioItem>
                <Menu.RadioItem value="200" class="r-200">
                  200%
                </Menu.RadioItem>
              </Menu.RadioGroup>
            </Menu.Content>
          </Menu.Root>
          <button
            type="button"
            class="external-radio"
            onClick$={() => {
              value.value = '100';
            }}
          >
            Reset 100
          </button>
          <output class="state">{value.value ?? ''}</output>
          <output class="log">{JSON.stringify(log.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<ControlledRadio />);

    const [one, two] = screen.querySelectorAll('[data-leve-menu-radio-item]');
    expect(one.getAttribute('aria-checked')).toBe('true');
    expect(two.getAttribute('aria-checked')).toBe('false');

    await userEvent('.r-200', 'click');
    expect(one.getAttribute('aria-checked')).toBe('false');
    expect(two.getAttribute('aria-checked')).toBe('true');
    expect(screen.querySelector('.state')?.textContent).toBe('200');
    expect(screen.querySelector('.log')?.textContent).toBe('["200"]');

    await userEvent('.external-radio', 'click');
    expect(one.getAttribute('aria-checked')).toBe('true');
    expect(two.getAttribute('aria-checked')).toBe('false');
    expect(screen.querySelector('.log')?.textContent).toBe('["200"]');
  });
});
