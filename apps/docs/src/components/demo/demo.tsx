import { component$, noSerialize, Resource, useResource$ } from '@builder.io/qwik';
import { css } from 'styled-system/css';
import { useLocale } from '../../i18n/use-locale';
import { CollapsedDemoCode, DemoCode, type DemoFile } from './demo-code';
import { demoSources } from './demo-highlighted';
import { demoLoaders, loadDemoComponent } from './demo-sources';

export type DemoProps = {
  /** `<component>/<story>`, e.g. `avatar/default` (apps/storybook/stories/demos) */
  id: string;
  /** Hide the code behind a "Show code" toggle (used for Examples) */
  collapsed?: boolean;
};

const previewStyles = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minH: '220px',
  p: '8',
  bg: 'bg-canvas',
  color: 'fg-default',
  overflowX: 'auto',
});

/** Renders a demo component loaded lazily by ID so SSR emits HTML and SPA loads one chunk. */
export const LazyDemoComponent = component$<{ id: string }>(({ id }) => {
  const key = `${id}.tsx`;
  if (!demoLoaders[key]) {
    throw new Error(`Demo "${id}" was not found in apps/storybook/stories/demos`);
  }
  const demoResource = useResource$(async ({ track }) => {
    const demoId = track(() => id);
    const comp = await loadDemoComponent(`${demoId}.tsx`);
    return comp ? noSerialize(comp) : undefined;
  });

  return (
    <Resource
      value={demoResource}
      onResolved={(DemoComponent) => (DemoComponent ? <DemoComponent /> : null)}
    />
  );
});

/**
 * A live demo with its TSX and CSS sources in tabs.
 * Usage in MDX: `<Demo id="avatar/default" />`
 */
export const Demo = component$<DemoProps>(({ id, collapsed = false }) => {
  const locale = useLocale();
  const story = id.split('/')[1];
  if (!demoLoaders[`${id}.tsx`]) {
    throw new Error(`Demo "${id}" was not found in apps/storybook/stories/demos`);
  }

  const files = [`${story}.tsx`, `${story}.css`]
    .map((file, i) => {
      const source = `${id}${i === 0 ? '.tsx' : '.css'}`;
      return { file, source, html: demoSources[source] };
    })
    .filter((f): f is DemoFile => typeof f.html === 'string');

  return (
    <div
      data-docs-demo={id}
      class={css({
        my: '6',
        border: '1px solid',
        borderColor: 'border-default',
        borderRadius: 'xl',
        overflow: 'hidden',
      })}
    >
      <div class={previewStyles}>
        <LazyDemoComponent id={id} />
      </div>
      {collapsed ? (
        <CollapsedDemoCode name={id} files={files} locale={locale} />
      ) : (
        <DemoCode name={id} files={files} locale={locale} />
      )}
    </div>
  );
});
