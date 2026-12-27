import { $, component$, type QRL, useSignal } from '@builder.io/qwik';
import { renderToString } from '@builder.io/qwik/server';
import { createDOM } from '@builder.io/qwik/testing';
import { describe, expect, it } from 'vitest';
import { useFormReset } from './form-reset';

interface QwikListenerHost extends Element {
  _qc_?: {
    li?: Array<
      [
        string,
        {
          getFn: (
            args: unknown[],
            isConnected: () => boolean,
          ) => (ev: Event, el: Element) => unknown;
        },
      ]
    >;
  };
}

async function dispatchReset(
  form: HTMLFormElement,
  screen: HTMLElement,
  userEvent: Awaited<ReturnType<typeof createDOM>>['userEvent'],
) {
  const event = form.ownerDocument.createEvent('Event');
  event.initEvent('reset', true, true);
  // Mirror qwikloader's capture-phase document broadcast for on-document:reset
  // (createDOM does not load qwikloader).
  const doc = form.ownerDocument;
  function listener(ev: Event) {
    const elements = Array.from(screen.querySelectorAll('[on-document\\:reset]'));
    for (const el of elements) {
      const listeners = (el as QwikListenerHost)._qc_?.li ?? [];
      for (const [name, qrl] of listeners) {
        if (name === 'on-document:reset') {
          void qrl.getFn([el, ev], () => el.isConnected)(ev, el);
        }
      }
    }
  }
  doc.addEventListener('reset', listener, true);
  try {
    form.dispatchEvent(event);
  } finally {
    doc.removeEventListener('reset', listener, true);
  }
  await new Promise<void>((resolve) => setTimeout(resolve, 25));
  await userEvent(screen, 'noop');
}

const ResettableInput = component$<{ formId?: string; onReset$: QRL<() => void> }>(
  ({ formId, onReset$ }) => {
    const inputRef = useSignal<HTMLInputElement>();
    const onDocumentReset$ = useFormReset(inputRef, onReset$);
    const formAttr = formId ? ({ form: formId } as Record<string, string>) : undefined;
    return (
      <input
        ref={inputRef}
        type="hidden"
        data-testid="hidden-input"
        {...formAttr}
        document:onReset$={onDocumentReset$}
      />
    );
  },
);

describe('useFormReset', () => {
  it('祖先 form の reset イベントで onReset$ が呼ばれる', async () => {
    const Parent = component$(() => {
      const count = useSignal(0);
      return (
        <div>
          <form id="my-form">
            <ResettableInput
              onReset$={$(() => {
                count.value += 1;
              })}
            />
          </form>
          <output id="count">{count.value}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Parent />);

    const form = screen.querySelector('#my-form') as HTMLFormElement;
    await dispatchReset(form, screen, userEvent);

    expect(screen.querySelector('#count')?.textContent).toBe('1');
  });

  it('form 属性で外部の form id を指定したときも reset イベントで onReset$ が呼ばれる', async () => {
    const Parent = component$(() => {
      const count = useSignal(0);
      return (
        <div>
          <form id="external-form" />
          <ResettableInput
            formId="external-form"
            onReset$={$(() => {
              count.value += 1;
            })}
          />
          <output id="count">{count.value}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Parent />);

    const form = screen.querySelector('#external-form') as HTMLFormElement;
    await dispatchReset(form, screen, userEvent);

    expect(screen.querySelector('#count')?.textContent).toBe('1');
  });

  it('reset イベントで preventDefault() された場合は onReset$ を呼ばない', async () => {
    const Parent = component$(() => {
      const count = useSignal(0);
      return (
        <div>
          <form id="prevented-form">
            <ResettableInput
              onReset$={$(() => {
                count.value += 1;
              })}
            />
          </form>
          <output id="count">{count.value}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Parent />);

    const form = screen.querySelector('#prevented-form') as HTMLFormElement;
    form.addEventListener('reset', (event) => {
      event.preventDefault();
    });
    await dispatchReset(form, screen, userEvent);

    expect(screen.querySelector('#count')?.textContent).toBe('0');
  });

  it('form の外に配置してもエラーにならず安全に動作する', async () => {
    const Parent = component$(() => {
      const count = useSignal(0);
      return (
        <div>
          <ResettableInput
            onReset$={$(() => {
              count.value += 1;
            })}
          />
          <output id="count">{count.value}</output>
        </div>
      );
    });

    const { screen, render } = await createDOM();
    await render(<Parent />);

    expect(screen.querySelector('[data-testid="hidden-input"]')).not.toBeNull();
    expect(screen.querySelector('#count')?.textContent).toBe('0');
  });

  it('コンポーネントがアンマウントされると reset リスナーが解除される', async () => {
    const Parent = component$(() => {
      const show = useSignal(true);
      const count = useSignal(0);
      return (
        <div>
          <form id="cleanup-form">
            {show.value && (
              <ResettableInput
                onReset$={$(() => {
                  count.value += 1;
                })}
              />
            )}
          </form>
          <button
            type="button"
            id="unmount"
            onClick$={() => {
              show.value = false;
            }}
          >
            unmount
          </button>
          <output id="count">{count.value}</output>
        </div>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Parent />);

    const form = screen.querySelector('#cleanup-form') as HTMLFormElement;
    await dispatchReset(form, screen, userEvent);
    expect(screen.querySelector('#count')?.textContent).toBe('1');

    await userEvent('#unmount', 'click');
    await dispatchReset(form, screen, userEvent);
    expect(screen.querySelector('#count')?.textContent).toBe('1');
  });

  it('emits on-document:reset and no eager on:qvisible in SSR', async () => {
    const { html } = await renderToString(
      <form id="ssr-form">
        <ResettableInput onReset$={$(() => {})} />
      </form>,
      {
        containerTagName: 'div',
        symbolMapper: (symbolName: string): [string, string] => [symbolName, 'test.js'],
      },
    );

    expect(html).toContain('on-document:reset');
    expect(html).not.toContain('on-document:qinit');
    expect(html).not.toContain('on:qvisible');
  });
});
