import { component$ } from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import corePkg from '../../../../../packages/core/package.json';
import { ComponentsSection } from '../../components/home/components-section';
import { HeroSection } from '../../components/home/hero-section';
import { PrinciplesSection } from '../../components/home/principles-section';
import { ShowcaseSection } from '../../components/home/showcase-section';
import { getLocale } from '../../i18n/locales';
import { t } from '../../i18n/translate';

const CORE_VERSION = corePkg.version;
const COMPONENT_COUNT = Object.keys(corePkg.devDependencies).filter(
  (name) =>
    name.startsWith('@leve-ui/') && name !== '@leve-ui/tsconfig' && name !== '@leve-ui/vite-config',
).length;

export default component$(() => {
  return (
    <div>
      <HeroSection version={CORE_VERSION} componentCount={COMPONENT_COUNT} />
      <PrinciplesSection />
      <ShowcaseSection />
      <ComponentsSection componentCount={COMPONENT_COUNT} />
    </div>
  );
});

export const head: DocumentHead = ({ url }) => {
  const locale = getLocale(url.pathname);
  return {
    title: t(locale, 'leve-ui — Headless UI for Qwik'),
    meta: [
      {
        name: 'description',
        content: t(
          locale,
          'leve-ui is a library of accessible, unstyled UI components for Qwik that follow the WAI-ARIA Authoring Practices. Bring your own styles.',
        ),
      },
    ],
  };
};
