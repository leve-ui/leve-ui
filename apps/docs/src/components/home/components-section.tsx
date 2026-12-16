import { component$ } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';
import { css } from 'styled-system/css';
import { docsNav } from '../../docs-nav';
import { localizeHref } from '../../i18n/locales';
import { t } from '../../i18n/translate';
import { useLocale } from '../../i18n/use-locale';
import { LuArrowRight, LuArrowUpRight } from '../icons';

const componentItems =
  docsNav
    .find((section) => section.items.some((i) => i.href === '/components/accordion/'))
    ?.items.filter((item) => item.href !== '/components/') ?? [];

export const ComponentsSection = component$<{ componentCount: number }>((props) => {
  const locale = useLocale();

  return (
    <section
      class={css({
        maxW: '1200px',
        mx: 'auto',
        px: { base: '4', sm: '6', lg: '8' },
        py: { base: '14', md: '24' },
        display: 'flex',
        flexDirection: 'column',
        gap: '8',
      })}
    >
      <div
        class={css({
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '4',
        })}
      >
        <div class={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
          <h2
            class={css({
              fontSize: { base: '30px', md: '40px' },
              fontWeight: '700',
              letterSpacing: '-0.8px',
              lineHeight: '1.2',
              color: 'fg-default',
            })}
          >
            {t(locale, '{count} components, more on the way').replace(
              '{count}',
              String(props.componentCount),
            )}
          </h2>
          <p class={css({ fontSize: '17px', color: 'fg-muted' })}>
            {t(locale, 'More components and Qwik v2 support are next on the roadmap.')}
          </p>
        </div>

        <Link
          href={localizeHref('/overview/roadmap/', locale)}
          class={css({
            display: 'inline-flex',
            alignItems: 'center',
            gap: '1.5',
            fontSize: '15px',
            fontWeight: '600',
            color: 'accent-text',
            textDecoration: 'none',
            borderRadius: 'sm',
            _hover: { textDecoration: 'underline' },
            _focusVisible: {
              outline: '2px solid',
              outlineColor: 'accent-default',
              outlineOffset: '2px',
            },
            '& svg': { w: '4', h: '4' },
          })}
        >
          <span>{t(locale, 'See the roadmap')}</span>
          <LuArrowRight aria-hidden="true" />
        </Link>
      </div>

      <div
        class={css({
          display: 'grid',
          gridTemplateColumns: {
            base: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
            lg: 'repeat(5, 1fr)',
          },
          gap: '4',
        })}
      >
        {componentItems.map((item) => (
          <Link
            key={item.href}
            href={localizeHref(item.href, locale)}
            class={css({
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '2',
              borderRadius: 'lg',
              border: '1px solid {colors.border-default}',
              px: '5',
              py: '4',
              textDecoration: 'none',
              transition: 'border-color 0.15s ease, background-color 0.15s ease',
              _hover: { borderColor: 'accent-default', bg: 'bg-subtle' },
              _focusVisible: {
                outline: '2px solid',
                outlineColor: 'accent-default',
                outlineOffset: '2px',
              },
              '& svg': { w: '4', h: '4', color: 'fg-subtle', flexShrink: 0 },
            })}
          >
            <span class={css({ fontSize: '15px', fontWeight: '500', color: 'fg-default' })}>
              {t(locale, item.title)}
            </span>
            <LuArrowUpRight aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
});
