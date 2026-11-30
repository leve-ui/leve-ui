import { $, component$, Resource, useResource$ } from '@builder.io/qwik';
import { Clipboard } from '@leve-ui/clipboard';
import { Collapsible } from '@leve-ui/collapsible';
import { Tabs } from '@leve-ui/tabs';
import { css } from 'styled-system/css';
import type { Locale } from '../../i18n/locales';
import { t } from '../../i18n/translate';
import { LuCheck, LuChevronRight, LuCopy, LuExternalLink } from '../icons';
import { loadDemoSource } from './demo-highlighted';

const STORYBOOK_URL = 'https://storybook.leve-ui.dev';

/** `radio-group/with-field` → the Storybook story `components-radiogroup--with-field` */
function storybookUrl(id: string) {
  const [component, story] = id.split('/');
  return `${STORYBOOK_URL}/?path=/story/components-${component.replaceAll('-', '')}--${story}`;
}

const codeHeaderStyles = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '2',
  h: '44px',
  ps: '4',
  pe: '2',
  borderTop: '1px solid {colors.border-default}',
  borderBottom: '1px solid {colors.border-default}',
  bg: 'bg-subtle',
});

const tabListStyles = css({ display: 'flex', alignSelf: 'stretch' });

const tabTriggerStyles = css({
  position: 'relative',
  px: '10px',
  fontFamily: 'mono',
  fontSize: '13px',
  fontWeight: '500',
  color: 'fg-subtle',
  bg: 'transparent',
  border: 'none',
  cursor: 'pointer',
  _hover: { color: 'fg-default' },
  _focusVisible: { outline: '2px solid', outlineColor: 'accent-default', outlineOffset: '-2px' },
  '&[aria-selected="true"]': {
    color: 'fg-default',
    _after: {
      content: '""',
      position: 'absolute',
      insetX: 0,
      bottom: 0,
      h: '2px',
      bg: 'accent-default',
    },
  },
});

const iconButtonStyles = css({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  w: '31px',
  h: '31px',
  borderRadius: 'md',
  color: 'fg-muted',
  bg: 'transparent',
  border: 'none',
  cursor: 'pointer',
  _hover: { bg: 'bg-muted', color: 'fg-default' },
  _focusVisible: { outline: '2px solid', outlineColor: 'accent-default', outlineOffset: '2px' },
  '& svg': { w: '15px', h: '15px' },
});

const codeStyles = css({
  bg: 'bg-code',
  maxH: '480px',
  overflow: 'auto',
  _focusVisible: { outline: '2px solid', outlineColor: 'accent-default', outlineOffset: '-2px' },
  '& pre': {
    m: 0,
    py: '4',
    px: '5',
    fontFamily: 'mono',
    fontSize: '13px',
    lineHeight: '1.7',
  },
});

const collapsibleTriggerStyles = css({
  display: 'flex',
  alignItems: 'center',
  gap: '1.5',
  w: 'full',
  px: '4',
  py: '2.5',
  borderTop: '1px solid {colors.border-default}',
  bg: 'bg-subtle',
  color: 'fg-muted',
  fontSize: 'sm',
  fontWeight: '500',
  fontFamily: 'inherit',
  cursor: 'pointer',
  border: 'none',
  _hover: { color: 'fg-default' },
  _focusVisible: { outline: '2px solid', outlineColor: 'accent-default', outlineOffset: '-2px' },
  '& svg': { w: '4', h: '4', transition: 'transform 0.15s ease' },
  '&[data-state="open"] svg': { transform: 'rotate(90deg)' },
  '&[data-state="open"] [data-label="show"]': { display: 'none' },
  '&[data-state="closed"] [data-label="hide"]': { display: 'none' },
});

const getValue$ = $((trigger: HTMLButtonElement) => {
  return (
    trigger.closest('[data-docs-demo]')?.querySelector('[data-leve-tabs-content]:not([hidden]) pre')
      ?.textContent ?? ''
  );
});

export type DemoFile = {
  file: string;
  /** `avatar/default.tsx` */
  source: string;
  /** Highlighted HTML. Empty when the page was rendered in the browser (SPA navigation). */
  html: string;
};

type DemoCodeProps = {
  name: string;
  files: DemoFile[];
  /** From useLocale() of the calling component (inline components cannot use hooks) */
  locale: Locale;
};

/** Loads the highlighted source in the browser when the page was not rendered on the server. */
const LazyHighlightedCode = component$<{ source: string }>(({ source }) => {
  const html = useResource$(() => loadDemoSource(source));
  return <Resource value={html} onResolved={(value) => <div dangerouslySetInnerHTML={value} />} />;
});

/**
 * The source tabs of a demo. This is an inline component (not `component$`) so
 * that the highlighted HTML is rendered once on the server and is never
 * serialized as props for the browser.
 */
export function DemoCode({ name, files, locale }: DemoCodeProps) {
  return (
    <Tabs.Root defaultValue={files[0].file}>
      <div class={codeHeaderStyles}>
        <Tabs.List
          aria-label={t(locale, 'Source of {demo}').replace('{demo}', name)}
          class={tabListStyles}
        >
          {files.map(({ file }) => (
            <Tabs.Trigger key={file} value={file} class={tabTriggerStyles}>
              {file}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div class={css({ display: 'flex', alignItems: 'center' })}>
          <a
            href={storybookUrl(name)}
            target="_blank"
            rel="noreferrer"
            aria-label={t(locale, 'Open in Storybook')}
            class={iconButtonStyles}
          >
            <LuExternalLink aria-hidden="true" />
          </a>
          <Clipboard.Root
            getValue$={getValue$}
            copiedAnnouncement={t(locale, 'Copied')}
            class={css({ display: 'inline-flex' })}
          >
            <Clipboard.Trigger class={iconButtonStyles} aria-label={t(locale, 'Copy code')}>
              <Clipboard.Indicator
                class={css({
                  display: 'inline-flex',
                  alignItems: 'center',
                  '& [data-icon="copied"]': { display: 'none' },
                  '&[data-state="copied"] [data-icon="idle"]': { display: 'none' },
                  '&[data-state="copied"] [data-icon="copied"]': { display: 'block' },
                })}
              >
                <LuCopy data-icon="idle" aria-hidden="true" />
                <LuCheck data-icon="copied" aria-hidden="true" />
              </Clipboard.Indicator>
            </Clipboard.Trigger>
          </Clipboard.Root>
        </div>
      </div>
      {files.map(({ file, source, html }) => (
        <Tabs.Content key={file} value={file} class={codeStyles}>
          {html ? <div dangerouslySetInnerHTML={html} /> : <LazyHighlightedCode source={source} />}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

/** DemoCode behind a "Show code" toggle (used for Examples). Inline for the same reason. */
export function CollapsedDemoCode(props: DemoCodeProps) {
  const { locale } = props;
  return (
    <Collapsible.Root>
      <Collapsible.Trigger class={collapsibleTriggerStyles}>
        <LuChevronRight aria-hidden="true" />
        <span data-label="show">{t(locale, 'Show code')}</span>
        <span data-label="hide">{t(locale, 'Hide code')}</span>
      </Collapsible.Trigger>
      <Collapsible.Content>
        <DemoCode {...props} />
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
