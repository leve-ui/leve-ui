import { component$, type PropsOf, Slot } from '@builder.io/qwik';
import { localizeHref } from '../../i18n/locales';
import { useLocale } from '../../i18n/use-locale';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

function sanitizeHref(href: string): string | undefined {
  // Strip ASCII control characters and surrounding whitespace before checking scheme
  let trimmed = '';
  for (const ch of href) {
    const code = ch.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f) continue;
    trimmed += ch;
  }
  trimmed = trimmed.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('#')) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

/** MDX links: validates URL scheme and keeps site-relative links in the current locale. */
export const A = component$<PropsOf<'a'>>(({ href, ...props }) => {
  const locale = useLocale();
  const safeHref = typeof href === 'string' ? sanitizeHref(href) : undefined;

  return (
    <a {...props} href={safeHref ? localizeHref(safeHref, locale) : undefined}>
      <Slot />
    </a>
  );
});
