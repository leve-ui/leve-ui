import {
  $,
  component$,
  type NoSerialize,
  noSerialize,
  sync$,
  useComputed$,
  useId,
  useSignal,
} from '@builder.io/qwik';
import { useNavigate } from '@builder.io/qwik-city';
import { Dialog } from '@leve-ui/core';
import { css } from 'styled-system/css';
import { docsNav } from '../../docs-nav';
import { localePathSegment, localizeHref } from '../../i18n/locales';
import { loadLocaleMessages, t } from '../../i18n/translate';
import { useLocale } from '../../i18n/use-locale';
import { LuArrowRight, LuSearch, LuX } from '../icons';

type SearchSection = {
  id: string;
  title: string;
  text: string;
};

type SearchPage = {
  href: string;
  title: string;
  section: string;
  description: string;
  text: string;
  sections: SearchSection[];
};

type IndexedSearchSection = SearchSection & {
  titleLower: string;
  textLower: string;
};

type IndexedSearchPage = Omit<SearchPage, 'sections'> & {
  titleLower: string;
  descriptionLower: string;
  textLower: string;
  sections: IndexedSearchSection[];
};

type SearchHit = {
  href: string;
  title: string;
  breadcrumb: string;
  snippet: string;
  score: number;
};

const defaultEntries: SearchHit[] = docsNav.flatMap((section) =>
  section.items
    .filter((item) => item.href !== '/components/')
    .slice(0, 6)
    .map((item) => ({
      href: item.href,
      title: item.title,
      breadcrumb: section.title,
      snippet: '',
      score: 0,
    })),
);

const indexCache = new Map<string, IndexedSearchPage[]>();
const pendingFetches = new Map<string, Promise<IndexedSearchPage[] | null>>();

function indexPages(raw: SearchPage[]): IndexedSearchPage[] {
  return raw.map((page) => ({
    href: page.href,
    title: page.title,
    section: page.section,
    description: page.description,
    text: page.text,
    titleLower: page.title.toLowerCase(),
    descriptionLower: page.description.toLowerCase(),
    textLower: page.text.toLowerCase(),
    sections: page.sections.map((sec) => ({
      id: sec.id,
      title: sec.title,
      text: sec.text,
      titleLower: sec.title.toLowerCase(),
      textLower: sec.text.toLowerCase(),
    })),
  }));
}

function buildSnippet(text: string, lower: string, query: string): string {
  const idx = lower.indexOf(query);
  if (idx === -1) return text.slice(0, 100);
  const start = Math.max(0, idx - 36);
  const end = Math.min(text.length, idx + query.length + 64);
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

// Inline sync$ handler avoids downloading DocsSearch chunks on arbitrary keypresses
const syncShortcut$ = sync$((event: KeyboardEvent, element: HTMLElement) => {
  if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    const dialog = element.querySelector<HTMLDialogElement>('dialog[data-leve-dialog-content]');
    if (dialog?.open || dialog?.getAttribute('data-state') === 'open') {
      element.querySelector<HTMLButtonElement>('[data-leve-dialog-close]')?.click();
    } else {
      element.querySelector<HTMLButtonElement>('[data-leve-dialog-trigger]')?.click();
    }
  }
});

// Prevent caret movement on ArrowUp/Down and accidental submit on Enter synchronously
const preventComboboxKey$ = sync$((event: KeyboardEvent, element: HTMLInputElement) => {
  if (event.isComposing) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
  } else if (event.key === 'Enter' && element.hasAttribute('aria-activedescendant')) {
    event.preventDefault();
  }
});

export const DocsSearch = component$(() => {
  const locale = useLocale();
  const nav = useNavigate();
  const searchId = useId();
  const listboxId = `${searchId}-listbox`;
  const open = useSignal(false);
  const query = useSignal('');
  const activeIndex = useSignal(0);
  const pages = useSignal<NoSerialize<IndexedSearchPage[]>>(undefined);
  const loadedLocale = useSignal<string | null>(null);

  const loadIndex$ = $(async () => {
    await loadLocaleMessages(locale);
    if (pages.value && loadedLocale.value === locale) return;
    const cached = indexCache.get(locale);
    if (cached) {
      pages.value = noSerialize(cached);
      loadedLocale.value = locale;
      return;
    }

    let pending = pendingFetches.get(locale);
    if (!pending) {
      pending = fetch(`/search-index-${localePathSegment(locale)}.json`)
        .then(async (res) => {
          if (!res.ok) return null;
          const raw = (await res.json()) as SearchPage[];
          const indexed = indexPages(raw);
          indexCache.set(locale, indexed);
          return indexed;
        })
        .catch(() => null)
        .finally(() => {
          pendingFetches.delete(locale);
        });
      pendingFetches.set(locale, pending);
    }

    const indexed = await pending;
    if (indexed) {
      pages.value = noSerialize(indexed);
      loadedLocale.value = locale;
    }
  });

  const results = useComputed$((): SearchHit[] => {
    const q = query.value.trim().toLowerCase();
    if (!q) {
      return defaultEntries.map((item) => ({
        ...item,
        title: t(locale, item.title),
        breadcrumb: t(locale, item.breadcrumb),
      }));
    }

    const source = pages.value;
    if (!source) {
      return docsNav
        .flatMap((section) =>
          section.items
            .filter((item) => item.href !== '/components/')
            .map((item) => ({
              href: item.href,
              title: t(locale, item.title),
              breadcrumb: t(locale, section.title),
              snippet: '',
              score: 1,
            })),
        )
        .filter((item) => item.title.toLowerCase().includes(q))
        .slice(0, 15);
    }

    const hits: SearchHit[] = [];

    for (const page of source) {
      const sectionLabel = t(locale, page.section);

      if (page.titleLower.includes(q)) {
        hits.push({
          href: page.href,
          title: page.title,
          breadcrumb: sectionLabel,
          snippet: page.description,
          score: page.titleLower.startsWith(q) ? 100 : 80,
        });
      } else if (page.descriptionLower.includes(q) || page.textLower.includes(q)) {
        hits.push({
          href: page.href,
          title: page.title,
          breadcrumb: sectionLabel,
          snippet: page.descriptionLower.includes(q)
            ? buildSnippet(page.description, page.descriptionLower, q)
            : buildSnippet(page.text, page.textLower, q),
          score: 40,
        });
      }

      for (const sec of page.sections) {
        if (sec.titleLower.includes(q)) {
          hits.push({
            href: `${page.href}#${sec.id}`,
            title: sec.title,
            breadcrumb: `${sectionLabel} › ${page.title}`,
            snippet: buildSnippet(sec.text, sec.textLower, q),
            score: 60,
          });
        } else if (sec.textLower.includes(q)) {
          hits.push({
            href: `${page.href}#${sec.id}`,
            title: sec.title,
            breadcrumb: `${sectionLabel} › ${page.title}`,
            snippet: buildSnippet(sec.text, sec.textLower, q),
            score: 20,
          });
        }
      }
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, 16);
  });

  const navigateTo$ = $((href: string) => {
    open.value = false;
    query.value = '';
    activeIndex.value = 0;
    nav(localizeHref(href, locale));
  });

  const handleInputKeyDown$ = $((event: KeyboardEvent) => {
    if (event.isComposing) return;
    const list = results.value;
    if (list.length === 0) return;
    const current = Math.min(activeIndex.value, list.length - 1);
    if (event.key === 'ArrowDown') {
      const next = (current + 1) % list.length;
      activeIndex.value = next;
      document.getElementById(`${searchId}-option-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'ArrowUp') {
      const next = (current - 1 + list.length) % list.length;
      activeIndex.value = next;
      document.getElementById(`${searchId}-option-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      const hit = list[current];
      if (hit) {
        void navigateTo$(hit.href);
      }
    }
  });

  const list = results.value;
  const hasResults = list.length > 0;
  const clampedActiveIndex = hasResults ? Math.min(activeIndex.value, list.length - 1) : -1;
  const activeOptionId =
    clampedActiveIndex >= 0 ? `${searchId}-option-${clampedActiveIndex}` : undefined;

  return (
    <div document:onKeyDown$={syncShortcut$}>
      <Dialog.Root
        bind:open={open}
        onOpenChange$={(isOpen) => {
          if (isOpen) {
            void loadIndex$();
          } else {
            query.value = '';
            activeIndex.value = 0;
          }
        }}
      >
        {/* Single responsive trigger keeps one DOM id and reliable mobile focus restoration */}
        <Dialog.Trigger
          aria-label={t(locale, 'Search docs')}
          class={css({
            display: { base: 'inline-flex', lg: 'flex' },
            alignItems: 'center',
            justifyContent: { base: 'center', lg: 'space-between' },
            gap: { base: '0', lg: '2' },
            w: { base: '8', lg: '240px' },
            h: { base: '8', lg: '9' },
            px: { base: '0', lg: '3' },
            bg: { base: 'transparent', lg: 'bg-subtle' },
            border: { base: 'none', lg: '1px solid {colors.border-default}' },
            borderRadius: { base: 'md', lg: 'lg' },
            color: { base: 'fg-muted', lg: 'fg-subtle' },
            fontFamily: 'inherit',
            fontSize: '14px',
            cursor: 'pointer',
            transition: 'color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease',
            _hover: {
              color: { base: 'fg-default', lg: 'fg-subtle' },
              bg: { base: 'bg-muted', lg: 'bg-subtle' },
              borderColor: { lg: 'accent-default' },
            },
            _focusVisible: {
              outline: '2px solid',
              outlineColor: 'accent-default',
              outlineOffset: '2px',
            },
          })}
        >
          <span
            class={css({
              display: 'inline-flex',
              alignItems: 'center',
              gap: { base: '0', lg: '2' },
            })}
          >
            <LuSearch
              aria-hidden="true"
              class={css({
                w: { base: '5', md: '18px', lg: '4' },
                h: { base: '5', md: '18px', lg: '4' },
              })}
            />
            <span class={css({ display: { base: 'none', lg: 'inline' } })}>
              {t(locale, 'Search docs')}
            </span>
          </span>
          <kbd
            class={css({
              display: { base: 'none', lg: 'inline' },
              fontFamily: 'mono',
              fontSize: '11px',
              color: 'fg-subtle',
              bg: 'bg-canvas',
              border: '1px solid {colors.border-default}',
              borderRadius: 'sm',
              px: '1.5',
              py: '0.5',
            })}
          >
            ⌘K
          </kbd>
        </Dialog.Trigger>

        <Dialog.Content
          class={css({
            m: '0 auto',
            mt: { base: '12', md: '20' },
            p: 0,
            w: 'calc(100vw - 32px)',
            maxW: '560px',
            bg: 'bg-canvas',
            color: 'fg-default',
            border: '1px solid {colors.border-default}',
            borderRadius: 'xl',
            boxShadow: '0 24px 48px -12px rgb(15 23 42 / 0.25)',
            overflow: 'hidden',
            _backdrop: { bg: 'rgb(15 23 42 / 0.45)', backdropFilter: 'blur(2px)' },
          })}
        >
          <Dialog.Title class={css({ srOnly: true })}>{t(locale, 'Search docs')}</Dialog.Title>

          {/* TODO(leve-ui): replace with inline Combobox (or Command) once @leve-ui/combobox supports inline mode without popover */}
          <div
            class={css({
              display: 'flex',
              alignItems: 'center',
              gap: '3',
              px: '4',
              py: '3',
              borderBlockEnd: '1px solid {colors.border-default}',
            })}
          >
            <LuSearch
              aria-hidden="true"
              class={css({ w: '4', h: '4', color: 'fg-subtle', flexShrink: 0 })}
            />
            <input
              type="search"
              role="combobox"
              autoComplete="off"
              aria-autocomplete="list"
              aria-expanded={hasResults ? 'true' : 'false'}
              aria-controls={listboxId}
              aria-activedescendant={activeOptionId}
              value={query.value}
              placeholder={t(locale, 'Search docs')}
              aria-label={t(locale, 'Search docs')}
              onInput$={(_, el) => {
                query.value = el.value;
                activeIndex.value = 0;
              }}
              onKeyDown$={[preventComboboxKey$, handleInputKeyDown$]}
              class={css({
                flex: 1,
                minW: 0,
                bg: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: '15px',
                color: 'fg-default',
                _placeholder: { color: 'fg-subtle' },
              })}
            />
            <Dialog.Close
              aria-label={t(locale, 'Close search')}
              class={css({
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                w: '7',
                h: '7',
                borderRadius: 'md',
                bg: 'transparent',
                border: 'none',
                color: 'fg-subtle',
                cursor: 'pointer',
                _hover: { color: 'fg-default', bg: 'bg-muted' },
                _focusVisible: {
                  outline: '2px solid',
                  outlineColor: 'accent-default',
                  outlineOffset: '2px',
                },
                '& svg': { w: '4', h: '4' },
              })}
            >
              <LuX aria-hidden="true" />
            </Dialog.Close>
          </div>

          <div role="status" aria-live="polite" aria-atomic="true" class={css({ srOnly: true })}>
            {open.value && query.value.trim().length > 0
              ? hasResults
                ? t(locale, '{count} results').replace('{count}', String(list.length))
                : t(locale, 'No results found')
              : ''}
          </div>

          <div class={css({ maxH: '380px', overflowY: 'auto', p: '2' })}>
            {!hasResults && (
              <p
                class={css({
                  py: '8',
                  textAlign: 'center',
                  fontSize: '14px',
                  color: 'fg-subtle',
                })}
              >
                {t(locale, 'No results found')}
              </p>
            )}
            <div
              id={listboxId}
              role="listbox"
              aria-label={t(locale, 'Search results')}
              hidden={!hasResults}
              class={css({
                display: 'flex',
                flexDirection: 'column',
                gap: '1',
                '&[hidden]': { display: 'none' },
              })}
            >
              {list.map((hit, idx) => {
                const isActive = idx === clampedActiveIndex;
                return (
                  // biome-ignore lint/a11y/useFocusableInteractive: focus stays in the combobox input; active option is conveyed via aria-activedescendant
                  <div
                    key={hit.href}
                    id={`${searchId}-option-${idx}`}
                    role="option"
                    aria-selected={isActive ? 'true' : 'false'}
                    data-highlighted={isActive ? '' : undefined}
                    preventdefault:mousedown
                    onMouseEnter$={() => {
                      activeIndex.value = idx;
                    }}
                    onClick$={() => {
                      void navigateTo$(hit.href);
                    }}
                    class={css({
                      w: 'full',
                      textAlign: 'start',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '3',
                      px: '3',
                      py: '2.5',
                      borderRadius: 'lg',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      bg: isActive ? 'accent-subtle' : 'transparent',
                      color: isActive ? 'accent-text' : 'fg-default',
                      transition: 'background-color 0.1s ease',
                    })}
                  >
                    <div class={css({ minW: 0, flex: 1 })}>
                      <div
                        class={css({
                          fontSize: '12px',
                          color: isActive ? 'accent-text' : 'fg-subtle',
                          mb: '0.5',
                        })}
                      >
                        {hit.breadcrumb}
                      </div>
                      <div class={css({ fontSize: '14px', fontWeight: '600' })}>{hit.title}</div>
                      {hit.snippet && (
                        <div
                          class={css({
                            fontSize: '12px',
                            color: 'fg-muted',
                            mt: '0.5',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          })}
                        >
                          {hit.snippet}
                        </div>
                      )}
                    </div>
                    <LuArrowRight
                      aria-hidden="true"
                      class={css({
                        w: '4',
                        h: '4',
                        flexShrink: 0,
                        opacity: isActive ? 1 : 0.4,
                      })}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
});
