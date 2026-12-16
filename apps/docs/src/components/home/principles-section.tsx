import { component$ } from '@builder.io/qwik';
import { css } from 'styled-system/css';
import { msg, t } from '../../i18n/translate';
import { useLocale } from '../../i18n/use-locale';
import { LuAccessibility, LuBoxes, LuPaintbrush, LuZap } from '../icons';

const PRINCIPLES = [
  {
    title: msg('WAI-ARIA first'),
    desc: msg('Roles, states, keyboard and focus follow the APG. Verified with E2E tests.'),
    iconBg: 'accent-subtle',
    iconColor: 'accent-text',
    icon: 'accessibility' as const,
  },
  {
    title: msg('Unstyled'),
    desc: msg(
      'No class or style output. Style parts through data-state and data-leve-* attributes.',
    ),
    iconBg: 'secondary-subtle',
    iconColor: 'secondary-default',
    icon: 'paintbrush' as const,
  },
  {
    title: msg('Install only what you use'),
    desc: msg('Install @leve-ui/core, or only the components you use.'),
    iconBg: 'accent-subtle',
    iconColor: 'accent-text',
    icon: 'boxes' as const,
  },
  {
    title: msg('Built for Qwik'),
    desc: msg('Resumable, SSR-safe ids, native top-layer overlays, and bind: signals.'),
    iconBg: 'secondary-subtle',
    iconColor: 'secondary-default',
    icon: 'zap' as const,
  },
] as const;

export const PrinciplesSection = component$(() => {
  const locale = useLocale();

  return (
    <section
      class={css({
        maxW: '1200px',
        mx: 'auto',
        px: { base: '4', sm: '6', lg: '8' },
        pt: '6',
        pb: { base: '14', md: '24' },
      })}
    >
      <div
        class={css({
          display: 'grid',
          gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          gap: { base: '8', lg: '0' },
        })}
      >
        {PRINCIPLES.map((item, idx) => (
          <div
            key={item.title}
            class={css({
              display: 'flex',
              flexDirection: 'column',
              gap: '3',
              py: '2',
              px: { base: '0', lg: '7' },
              borderInlineStart: {
                base: 'none',
                lg: idx > 0 ? '1px solid {colors.border-default}' : 'none',
              },
            })}
          >
            <div
              class={css({
                w: '10',
                h: '10',
                borderRadius: 'lg',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bg: item.iconBg,
                color: item.iconColor,
                '& svg': { w: '5', h: '5' },
              })}
              aria-hidden="true"
            >
              {item.icon === 'accessibility' && <LuAccessibility />}
              {item.icon === 'paintbrush' && <LuPaintbrush />}
              {item.icon === 'boxes' && <LuBoxes />}
              {item.icon === 'zap' && <LuZap />}
            </div>
            <h2 class={css({ fontSize: '18px', fontWeight: '600', color: 'fg-default' })}>
              {t(locale, item.title)}
            </h2>
            <p class={css({ fontSize: '15px', lineHeight: '1.6', color: 'fg-muted' })}>
              {t(locale, item.desc)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
});
