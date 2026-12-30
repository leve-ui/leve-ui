import type { Meta, StoryObj } from 'storybook-framework-qwik';
import DefaultDemo from './demos/drawer/default';
import defaultSource from './demos/drawer/default?raw';
import defaultCss from './demos/drawer/default.css?raw';
import DragHandleDemo from './demos/drawer/drag-handle';
import dragHandleSource from './demos/drawer/drag-handle?raw';
import dragHandleCss from './demos/drawer/drag-handle.css?raw';
import DragSidesDemo from './demos/drawer/drag-sides';
import dragSidesSource from './demos/drawer/drag-sides?raw';
import dragSidesCss from './demos/drawer/drag-sides.css?raw';
import ModalDemo from './demos/drawer/modal';
import modalSource from './demos/drawer/modal?raw';
import modalCss from './demos/drawer/modal.css?raw';
import NoFocusablesDemo from './demos/drawer/no-focusables';
import noFocusablesSource from './demos/drawer/no-focusables?raw';
import noFocusablesCss from './demos/drawer/no-focusables.css?raw';
import UnmountDemo from './demos/drawer/unmount';
import unmountSource from './demos/drawer/unmount?raw';
import unmountCss from './demos/drawer/unmount.css?raw';
import { demoSource } from './source';

// 各ストーリーは demos/drawer/ の component$ を描画し、そのソースを Docs の「Show code」に表示する
const meta: Meta = {
  title: 'Components/Drawer',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: { docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } } },
};

export const Modal: Story = {
  render: () => <ModalDemo />,
  parameters: { docs: { source: { code: demoSource(modalSource, modalCss, 'modal.css') } } },
};

export const DragHandle: Story = {
  render: () => <DragHandleDemo />,
  parameters: {
    docs: { source: { code: demoSource(dragHandleSource, dragHandleCss, 'drag-handle.css') } },
  },
};

export const DragSides: Story = {
  render: () => <DragSidesDemo />,
  parameters: {
    docs: { source: { code: demoSource(dragSidesSource, dragSidesCss, 'drag-sides.css') } },
  },
};

export const NoFocusables: Story = {
  render: () => <NoFocusablesDemo />,
  parameters: {
    docs: {
      source: { code: demoSource(noFocusablesSource, noFocusablesCss, 'no-focusables.css') },
    },
  },
};

export const Unmount: Story = {
  render: () => <UnmountDemo />,
  parameters: {
    docs: { source: { code: demoSource(unmountSource, unmountCss, 'unmount.css') } },
  },
};
