import type { Meta, StoryObj } from 'storybook-framework-qwik';
import AlwaysVisibleDemo from './demos/scroll-area/always-visible';
import alwaysVisibleSource from './demos/scroll-area/always-visible?raw';
import alwaysVisibleCss from './demos/scroll-area/always-visible.css?raw';
import BothAxesDemo from './demos/scroll-area/both-axes';
import bothAxesSource from './demos/scroll-area/both-axes?raw';
import bothAxesCss from './demos/scroll-area/both-axes.css?raw';
import DefaultDemo from './demos/scroll-area/default';
import defaultSource from './demos/scroll-area/default?raw';
import defaultCss from './demos/scroll-area/default.css?raw';
import DynamicContentDemo from './demos/scroll-area/dynamic-content';
import dynamicContentSource from './demos/scroll-area/dynamic-content?raw';
import dynamicContentCss from './demos/scroll-area/dynamic-content.css?raw';
import HorizontalDemo from './demos/scroll-area/horizontal';
import horizontalSource from './demos/scroll-area/horizontal?raw';
import horizontalCss from './demos/scroll-area/horizontal.css?raw';
import NestedDemo from './demos/scroll-area/nested';
import nestedSource from './demos/scroll-area/nested?raw';
import nestedCss from './demos/scroll-area/nested.css?raw';
import ReachEdgeDemo from './demos/scroll-area/reach-edge';
import reachEdgeSource from './demos/scroll-area/reach-edge?raw';
import reachEdgeCss from './demos/scroll-area/reach-edge.css?raw';
import RtlDemo from './demos/scroll-area/rtl';
import rtlSource from './demos/scroll-area/rtl?raw';
import rtlCss from './demos/scroll-area/rtl.css?raw';
import ScrollTypeDemo from './demos/scroll-area/scroll-type';
import scrollTypeSource from './demos/scroll-area/scroll-type?raw';
import scrollTypeCss from './demos/scroll-area/scroll-type.css?raw';
import { demoSource } from './source';

// Each story renders a component$ from demos/scroll-area/ and passes its source to Docs "Show code"
const meta: Meta = {
  title: 'Components/ScrollArea',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: {
    docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } },
  },
};

export const Horizontal: Story = {
  render: () => <HorizontalDemo />,
  parameters: {
    docs: { source: { code: demoSource(horizontalSource, horizontalCss, 'horizontal.css') } },
  },
};

export const BothAxes: Story = {
  render: () => <BothAxesDemo />,
  parameters: {
    docs: { source: { code: demoSource(bothAxesSource, bothAxesCss, 'both-axes.css') } },
  },
};

export const ScrollType: Story = {
  render: () => <ScrollTypeDemo />,
  parameters: {
    docs: { source: { code: demoSource(scrollTypeSource, scrollTypeCss, 'scroll-type.css') } },
  },
};

export const AlwaysVisible: Story = {
  render: () => <AlwaysVisibleDemo />,
  parameters: {
    docs: {
      source: {
        code: demoSource(alwaysVisibleSource, alwaysVisibleCss, 'always-visible.css'),
      },
    },
  },
};

export const DynamicContent: Story = {
  render: () => <DynamicContentDemo />,
  parameters: {
    docs: {
      source: {
        code: demoSource(dynamicContentSource, dynamicContentCss, 'dynamic-content.css'),
      },
    },
  },
};

export const Rtl: Story = {
  render: () => <RtlDemo />,
  parameters: {
    docs: { source: { code: demoSource(rtlSource, rtlCss, 'rtl.css') } },
  },
};

export const Nested: Story = {
  render: () => <NestedDemo />,
  parameters: {
    docs: { source: { code: demoSource(nestedSource, nestedCss, 'nested.css') } },
  },
};

export const ReachEdge: Story = {
  render: () => <ReachEdgeDemo />,
  parameters: {
    docs: { source: { code: demoSource(reachEdgeSource, reachEdgeCss, 'reach-edge.css') } },
  },
};
