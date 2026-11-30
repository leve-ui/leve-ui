import { $, component$, useStyles$ } from '@builder.io/qwik';
import { Clipboard } from '@leve-ui/clipboard';
import { LuCheck, LuCopy } from '@qwikest/icons/lucide';
import styles from './dynamic-value.css?inline';

export default component$(() => {
  useStyles$(styles);

  // Read the text to copy from the adjacent <pre> block when the trigger is clicked
  const getValue$ = $((trigger: HTMLButtonElement) => {
    return trigger.closest('.clipboard-dynamic-value')?.querySelector('pre')?.textContent ?? '';
  });

  return (
    <div class="clipboard-dynamic-value">
      <div class="clipboard-dynamic-value-header">
        <span class="clipboard-dynamic-value-title">example.ts</span>
        <Clipboard.Root getValue$={getValue$} class="clipboard-dynamic-value-root">
          <Clipboard.Trigger class="clipboard-dynamic-value-trigger" aria-label="Copy code snippet">
            <Clipboard.Indicator class="clipboard-dynamic-value-indicator">
              <LuCopy
                class="clipboard-dynamic-value-icon clipboard-dynamic-value-icon-idle"
                aria-hidden="true"
              />
              <LuCheck
                class="clipboard-dynamic-value-icon clipboard-dynamic-value-icon-copied"
                aria-hidden="true"
              />
            </Clipboard.Indicator>
          </Clipboard.Trigger>
        </Clipboard.Root>
      </div>
      <pre class="clipboard-dynamic-value-code">
        <code>{"import { Clipboard } from '@leve-ui/clipboard';"}</code>
      </pre>
    </div>
  );
});
