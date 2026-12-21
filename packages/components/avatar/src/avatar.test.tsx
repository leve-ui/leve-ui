import { $, component$, useSignal } from '@builder.io/qwik';
import { renderToString } from '@builder.io/qwik/server';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { Avatar, type ImageLoadingStatus } from './index';

let ssrStatusCount = 0;
const recordSsrStatus$ = $(() => {
  ssrStatusCount += 1;
});

describe('Avatar', () => {
  it('src が無い場合はフォールバックを表示する', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Avatar.Root>
        <Avatar.Image alt="user" />
        <Avatar.Fallback>LU</Avatar.Fallback>
      </Avatar.Root>,
    );

    const root = screen.querySelector('[data-leve-avatar]');
    const fallback = screen.querySelector('[data-leve-avatar-fallback]');
    expect(root).not.toBeNull();
    expect(root?.tagName).toBe('SPAN');
    expect(fallback?.getAttribute('data-state')).toBe('error');
    expect(fallback?.textContent).toBe('LU');
    expect(screen.querySelector('img')?.hasAttribute('hidden')).toBe(true);
  });

  it('src がある場合は読み込み中としてフォールバックを表示する', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Avatar.Root>
        <Avatar.Image src="/avatar.png" alt="user" />
        <Avatar.Fallback>LU</Avatar.Fallback>
      </Avatar.Root>,
    );

    const image = screen.querySelector('[data-leve-avatar-image]');
    expect(image?.getAttribute('data-state')).toBe('loading');
    expect(image?.hasAttribute('hidden')).toBe(true);
    expect(screen.querySelector('[data-leve-avatar-fallback]')).not.toBeNull();
  });

  it('任意の props（class / aria-label / data-testid / alt など）を各パーツへ渡し data 属性を維持する', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Avatar.Root class="avatar-root" aria-label="User avatar" data-testid="avatar-root">
        <Avatar.Image
          src="/avatar.png"
          alt="Ada Lovelace"
          class="avatar-img"
          data-testid="avatar-img"
        />
        <Avatar.Fallback class="avatar-fallback" aria-label="Fallback initials">
          AL
        </Avatar.Fallback>
      </Avatar.Root>,
    );

    const root = screen.querySelector('[data-leve-avatar]');
    const image = screen.querySelector('[data-leve-avatar-image]');
    const fallback = screen.querySelector('[data-leve-avatar-fallback]');

    expect(root?.getAttribute('class')).toBe('avatar-root');
    expect(root?.getAttribute('aria-label')).toBe('User avatar');
    expect(root?.getAttribute('data-testid')).toBe('avatar-root');

    expect(image?.getAttribute('class')).toBe('avatar-img');
    expect(image?.getAttribute('alt')).toBe('Ada Lovelace');
    expect(image?.getAttribute('data-testid')).toBe('avatar-img');
    expect(image?.getAttribute('data-state')).toBe('loading');

    expect(fallback?.getAttribute('class')).toBe('avatar-fallback');
    expect(fallback?.getAttribute('aria-label')).toBe('Fallback initials');
    expect(fallback?.getAttribute('data-state')).toBe('loading');
  });

  it('onStatusChange$ で idle / loading / loaded を通知し、load で Fallback を非表示にして onLoad$ を合成する', async () => {
    const Demo = component$(() => {
      const statuses = useSignal<ImageLoadingStatus[]>([]);
      const loadCount = useSignal(0);

      return (
        <div>
          <Avatar.Root
            onStatusChange$={$((status: ImageLoadingStatus) => {
              statuses.value = [...statuses.value, status];
            })}
          >
            <Avatar.Image
              src="/ok.png"
              alt="user"
              onLoad$={$(() => {
                loadCount.value += 1;
              })}
            />
            <Avatar.Fallback>LU</Avatar.Fallback>
          </Avatar.Root>
          <output class="statuses">{JSON.stringify(statuses.value)}</output>
          <output class="load-count">{String(loadCount.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Demo />);
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');

    expect(screen.querySelector('.statuses')?.textContent).toBe('["idle","loading"]');

    await userEvent('[data-leve-avatar-image]', 'load');
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');
    const image = screen.querySelector('[data-leve-avatar-image]');
    expect(image?.getAttribute('data-state')).toBe('loaded');
    expect(image?.hasAttribute('hidden')).toBe(false);
    expect(screen.querySelector('[data-leve-avatar-fallback]')).toBeFalsy();
    expect(screen.querySelector('.load-count')?.textContent).toBe('1');
    expect(screen.querySelector('.statuses')?.textContent).toBe('["idle","loading","loaded"]');
  });

  it('onStatusChange$ で error を通知し、onError$ を合成して動的 src 変更に追従する', async () => {
    const Demo = component$(() => {
      const src = useSignal<string | undefined>('/broken.png');
      const statuses = useSignal<ImageLoadingStatus[]>([]);
      const errorCount = useSignal(0);

      return (
        <div>
          <Avatar.Root
            onStatusChange$={$((status: ImageLoadingStatus) => {
              statuses.value = [...statuses.value, status];
            })}
          >
            <Avatar.Image
              src={src.value}
              alt="user"
              onError$={$(() => {
                errorCount.value += 1;
              })}
            />
            <Avatar.Fallback>LU</Avatar.Fallback>
          </Avatar.Root>
          <button
            type="button"
            class="clear-src"
            onClick$={() => {
              src.value = undefined;
            }}
          >
            Clear
          </button>
          <button
            type="button"
            class="retry-src"
            onClick$={() => {
              src.value = '/retry.png';
            }}
          >
            Retry
          </button>
          <output class="statuses">{JSON.stringify(statuses.value)}</output>
          <output class="error-count">{String(errorCount.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Demo />);
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');

    await userEvent('[data-leve-avatar-image]', 'error');
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');
    const image = screen.querySelector('[data-leve-avatar-image]');
    const fallback = screen.querySelector('[data-leve-avatar-fallback]');
    expect(image?.getAttribute('data-state')).toBe('error');
    expect(image?.hasAttribute('hidden')).toBe(true);
    expect(fallback?.getAttribute('data-state')).toBe('error');
    expect(screen.querySelector('.error-count')?.textContent).toBe('1');
    expect(screen.querySelector('.statuses')?.textContent).toBe('["idle","loading","error"]');

    await userEvent('.retry-src', 'click');
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');
    expect(image?.getAttribute('data-state')).toBe('loading');
    expect(screen.querySelector('.statuses')?.textContent).toBe(
      '["idle","loading","error","loading"]',
    );

    await userEvent('.clear-src', 'click');
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');
    expect(image?.getAttribute('data-state')).toBe('error');
    expect(screen.querySelector('.statuses')?.textContent).toBe(
      '["idle","loading","error","loading","error"]',
    );
  });

  it('src が無い場合も onStatusChange$ で idle と error を通知する', async () => {
    const Demo = component$(() => {
      const statuses = useSignal<ImageLoadingStatus[]>([]);
      return (
        <div>
          <Avatar.Root
            onStatusChange$={$((status: ImageLoadingStatus) => {
              statuses.value = [...statuses.value, status];
            })}
          >
            <Avatar.Image alt="user" />
            <Avatar.Fallback>LU</Avatar.Fallback>
          </Avatar.Root>
          <output class="statuses">{JSON.stringify(statuses.value)}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Demo />);
    await new Promise((resolve) => setTimeout(resolve, 10));
    await userEvent(screen, 'noop');

    expect(screen.querySelector('.statuses')?.textContent).toBe('["idle","error"]');
  });

  it('SSR (renderToString) では onStatusChange$ を呼び出さない', async () => {
    ssrStatusCount = 0;

    const { html } = await renderToString(
      <Avatar.Root onStatusChange$={recordSsrStatus$}>
        <Avatar.Image src="/ssr.png" alt="user" />
        <Avatar.Fallback>LU</Avatar.Fallback>
      </Avatar.Root>,
      {
        containerTagName: 'div',
        symbolMapper: (symbolName) => [symbolName, 'test.js'],
      },
    );

    expect(html).toContain('data-leve-avatar');
    expect(ssrStatusCount).toBe(0);
  });
});
