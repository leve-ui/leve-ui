import { component$ } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';
import { Clipboard } from '@leve-ui/core';
import { css } from 'styled-system/css';
import { localizeHref } from '../../i18n/locales';
import { t } from '../../i18n/translate';
import { useLocale } from '../../i18n/use-locale';
import { LuArrowRight, LuCheck, LuCopy, LuGithub } from '../icons';

const GITHUB_URL = 'https://github.com/leve-ui/leve-ui';

export const HeroSection = component$<{ version: string; componentCount: number }>((props) => {
  const locale = useLocale();

  return (
    <section
      class={css({
        background:
          'radial-gradient(120% 140% at 50% 0%, token(colors.accent-subtle) 0%, token(colors.bg-canvas) 70%)',
        pt: { base: '16', md: '28' },
        pb: { base: '14', md: '24' },
        px: { base: '4', sm: '6' },
      })}
    >
      <div
        class={css({
          maxW: '1200px',
          mx: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '7',
        })}
      >
        <div
          class={css({
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2',
            bg: 'bg-canvas',
            borderRadius: 'full',
            border: '1px solid {colors.border-default}',
            px: '3.5',
            py: '1.5',
          })}
        >
          <span
            class={css({
              w: '2',
              h: '2',
              borderRadius: 'full',
              bg: 'secondary-default',
              flexShrink: 0,
            })}
            aria-hidden="true"
          />
          <span class={css({ fontSize: '13px', fontWeight: '500', color: 'fg-muted' })}>
            {t(locale, 'leve-ui v{version} — {count} components, pre-1.0')
              .replace('{version}', props.version)
              .replace('{count}', String(props.componentCount))}
          </span>
        </div>

        <h1
          class={css({
            fontSize: { base: '40px', sm: '52px', md: '64px' },
            fontWeight: '700',
            letterSpacing: '-1.5px',
            lineHeight: '1.1',
            color: 'fg-default',
            textAlign: 'center',
          })}
        >
          {t(locale, 'Headless UI for Qwik')}
        </h1>

        <p
          class={css({
            maxW: '640px',
            fontSize: { base: '17px', md: '20px' },
            lineHeight: '1.6',
            color: 'fg-muted',
            textAlign: 'center',
          })}
        >
          {t(
            locale,
            'leve-ui provides accessible, unstyled UI components for Qwik that follow the WAI-ARIA Authoring Practices. Bring your own CSS — every part is yours to style.',
          )}
        </p>

        <div
          class={css({
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '3',
            pt: '2',
          })}
        >
          <Link
            href={localizeHref('/overview/getting-started/', locale)}
            class={css({
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2',
              bg: 'accent-default',
              color: 'accent-fg',
              borderRadius: 'lg',
              px: '5',
              py: '3',
              fontSize: '15px',
              fontWeight: '600',
              textDecoration: 'none',
              transition: 'opacity 0.15s ease',
              _hover: { opacity: 0.9 },
              _focusVisible: {
                outline: '2px solid',
                outlineColor: 'accent-default',
                outlineOffset: '2px',
              },
              '& svg': { w: '4', h: '4' },
            })}
          >
            <span>{t(locale, 'Get Started')}</span>
            <LuArrowRight aria-hidden="true" />
          </Link>

          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            class={css({
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2',
              bg: 'bg-canvas',
              color: 'fg-default',
              border: '1px solid {colors.border-default}',
              borderRadius: 'lg',
              px: '5',
              py: '3',
              fontSize: '15px',
              fontWeight: '600',
              textDecoration: 'none',
              transition: 'border-color 0.15s ease, background-color 0.15s ease',
              _hover: { bg: 'bg-subtle', borderColor: 'accent-default' },
              _focusVisible: {
                outline: '2px solid',
                outlineColor: 'accent-default',
                outlineOffset: '2px',
              },
              '& svg': { w: '4', h: '4' },
            })}
          >
            <LuGithub aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </div>

        <Clipboard.Root
          value="pnpm add @leve-ui/core"
          copiedAnnouncement={t(locale, 'Copied to clipboard')}
        >
          <Clipboard.Trigger
            aria-label={t(locale, 'Copy install command')}
            class={css({
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3',
              bg: 'bg-subtle',
              border: '1px solid {colors.border-default}',
              borderRadius: 'lg',
              px: '4',
              py: '2.5',
              fontFamily: 'mono',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'border-color 0.15s ease',
              _hover: { borderColor: 'accent-default' },
              _focusVisible: {
                outline: '2px solid',
                outlineColor: 'accent-default',
                outlineOffset: '2px',
              },
              '& svg': { w: '15px', h: '15px', color: 'fg-subtle' },
            })}
          >
            <span class={css({ color: 'fg-subtle' })}>$</span>
            <span class={css({ color: 'fg-default' })}>pnpm add @leve-ui/core</span>
            <Clipboard.Indicator
              class={css({
                display: 'inline-flex',
                alignItems: 'center',
                '& [data-icon="copied"]': { display: 'none', color: 'accent-text!' },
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
    </section>
  );
});
