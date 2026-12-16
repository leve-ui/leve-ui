import { component$ } from '@builder.io/qwik';
import { Switch } from '@leve-ui/core';
import { css } from 'styled-system/css';
import { t } from '../../i18n/translate';
import { useLocale } from '../../i18n/use-locale';

const variantCardStyles = css({
  bg: 'bg-canvas',
  borderRadius: 'xl',
  border: '1px solid {colors.border-default}',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
});

const variantPreviewStyles = css({
  h: '180px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '3',
  px: '4',
});

const variantCaptionStyles = css({
  borderBlockStart: '1px solid {colors.border-default}',
  px: '4',
  py: '3',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '2',
});

export const ShowcaseSection = component$(() => {
  const locale = useLocale();

  return (
    <section
      class={css({
        bg: 'bg-subtle',
        borderBlockStart: '1px solid {colors.border-default}',
        borderBlockEnd: '1px solid {colors.border-default}',
        py: { base: '14', md: '24' },
        px: { base: '4', sm: '6', lg: '8' },
      })}
    >
      <div
        class={css({
          maxW: '1200px',
          mx: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10',
        })}
      >
        <div class={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
          <span
            class={css({
              fontSize: '13px',
              fontWeight: '600',
              letterSpacing: '1px',
              color: 'secondary-default',
              textTransform: 'uppercase',
            })}
          >
            {t(locale, 'ONE COMPONENT, ANY LOOK')}
          </span>
          <h2
            class={css({
              fontSize: { base: '30px', md: '40px' },
              fontWeight: '700',
              letterSpacing: '-0.8px',
              lineHeight: '1.2',
              color: 'fg-default',
            })}
          >
            {t(locale, 'Same markup. Your styles.')}
          </h2>
          <p
            class={css({
              maxW: '640px',
              fontSize: '17px',
              lineHeight: '1.6',
              color: 'fg-muted',
            })}
          >
            {t(
              locale,
              'leve-ui renders the semantics and behavior. You decide how it looks with plain CSS, Panda, Tailwind or anything else.',
            )}
          </p>
        </div>

        <div
          class={css({
            display: 'grid',
            gridTemplateColumns: { base: '1fr', md: 'repeat(3, 1fr)' },
            gap: '6',
          })}
        >
          {/* Variant 1: Minimal */}
          <div class={variantCardStyles}>
            <div class={variantPreviewStyles}>
              <Switch.Root
                defaultChecked
                class={css({
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3',
                  cursor: 'pointer',
                })}
              >
                <Switch.Control
                  class={css({
                    w: '44px',
                    h: '24px',
                    borderRadius: 'full',
                    p: '3px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    bg: 'border-default',
                    transition: 'background-color 0.15s ease',
                    _focusVisible: {
                      outline: '2px solid',
                      outlineColor: 'accent-default',
                      outlineOffset: '2px',
                    },
                    '&[data-state="checked"]': {
                      bg: 'accent-default',
                    },
                  })}
                >
                  <Switch.Thumb
                    class={css({
                      position: 'relative',
                      insetInlineStart: '0',
                      w: '18px',
                      h: '18px',
                      borderRadius: 'full',
                      bg: 'white',
                      transition: 'inset-inline-start 0.15s ease',
                      '&[data-state="checked"]': {
                        insetInlineStart: '20px',
                      },
                    })}
                  />
                </Switch.Control>
                <Switch.Label
                  class={css({ fontSize: '14px', fontWeight: '500', color: 'fg-default' })}
                >
                  {t(locale, 'Notifications')}
                </Switch.Label>
              </Switch.Root>
            </div>
            <div class={variantCaptionStyles}>
              <span class={css({ fontSize: '13px', fontWeight: '500', color: 'fg-muted' })}>
                {t(locale, 'Minimal')}
              </span>
              <code class={css({ fontFamily: 'mono', fontSize: '12px', color: 'fg-subtle' })}>
                {'<Switch.Root>'}
              </code>
            </div>
          </div>

          {/* Variant 2: Brutalist */}
          <div class={variantCardStyles}>
            <div class={variantPreviewStyles}>
              <Switch.Root
                defaultChecked
                class={css({
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3',
                  cursor: 'pointer',
                })}
              >
                <Switch.Control
                  class={css({
                    w: '52px',
                    h: '26px',
                    borderRadius: 'sm',
                    p: '3px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    bg: 'bg-muted',
                    border: '1px solid {colors.border-default}',
                    transition: 'background-color 0.15s ease',
                    _focusVisible: {
                      outline: '2px solid',
                      outlineColor: 'accent-default',
                      outlineOffset: '2px',
                    },
                    '&[data-state="checked"]': {
                      bg: 'fg-default',
                      borderColor: 'fg-default',
                    },
                  })}
                >
                  <Switch.Thumb
                    class={css({
                      position: 'relative',
                      insetInlineStart: '0',
                      w: '20px',
                      h: '20px',
                      borderRadius: '2px',
                      bg: 'bg-canvas',
                      transition: 'inset-inline-start 0.15s ease',
                      '&[data-state="checked"]': {
                        insetInlineStart: '24px',
                      },
                    })}
                  />
                </Switch.Control>
                <Switch.Label
                  class={css({
                    fontFamily: 'mono',
                    fontSize: '12px',
                    fontWeight: '700',
                    letterSpacing: '1.2px',
                    color: 'fg-default',
                  })}
                >
                  DARK MODE
                </Switch.Label>
              </Switch.Root>
            </div>
            <div class={variantCaptionStyles}>
              <span class={css({ fontSize: '13px', fontWeight: '500', color: 'fg-muted' })}>
                {t(locale, 'Brutalist')}
              </span>
              <code class={css({ fontFamily: 'mono', fontSize: '12px', color: 'fg-subtle' })}>
                {'<Switch.Root>'}
              </code>
            </div>
          </div>

          {/* Variant 3: Segmented */}
          <div class={variantCardStyles}>
            <div class={variantPreviewStyles}>
              <Switch.Root defaultChecked>
                <Switch.Control
                  aria-label={t(locale, 'Segmented toggle')}
                  class={css({
                    display: 'inline-flex',
                    alignItems: 'center',
                    bg: 'secondary-subtle',
                    borderRadius: 'full',
                    p: '1',
                    cursor: 'pointer',
                    _focusVisible: {
                      outline: '2px solid',
                      outlineColor: 'secondary-default',
                      outlineOffset: '2px',
                    },
                    '&[data-state="checked"] [data-part="on"]': {
                      bg: 'secondary-default',
                      color: 'white',
                    },
                    '&[data-state="unchecked"] [data-part="off"]': {
                      bg: 'secondary-default',
                      color: 'white',
                    },
                  })}
                >
                  <span
                    aria-hidden="true"
                    data-part="on"
                    class={css({
                      px: '3.5',
                      py: '1.5',
                      borderRadius: 'full',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: 'secondary-default',
                      transition: 'background-color 0.15s ease, color 0.15s ease',
                    })}
                  >
                    On
                  </span>
                  <span
                    aria-hidden="true"
                    data-part="off"
                    class={css({
                      px: '3.5',
                      py: '1.5',
                      borderRadius: 'full',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: 'secondary-default',
                      transition: 'background-color 0.15s ease, color 0.15s ease',
                    })}
                  >
                    Off
                  </span>
                  <Switch.Thumb class={css({ display: 'none' })} />
                </Switch.Control>
              </Switch.Root>
            </div>
            <div class={variantCaptionStyles}>
              <span class={css({ fontSize: '13px', fontWeight: '500', color: 'fg-muted' })}>
                {t(locale, 'Segmented')}
              </span>
              <code class={css({ fontFamily: 'mono', fontSize: '12px', color: 'fg-subtle' })}>
                {'<Switch.Root>'}
              </code>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
