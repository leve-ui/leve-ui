import type { Meta, StoryObj } from 'storybook-framework-qwik';
import ControlledDemo from './demos/date-input/controlled';
import controlledSource from './demos/date-input/controlled?raw';
import controlledCss from './demos/date-input/controlled.css?raw';
import DefaultDemo from './demos/date-input/default';
import defaultSource from './demos/date-input/default?raw';
import defaultCss from './demos/date-input/default.css?raw';
import DisabledDemo from './demos/date-input/disabled';
import disabledSource from './demos/date-input/disabled?raw';
import disabledCss from './demos/date-input/disabled.css?raw';
import LocaleDemo from './demos/date-input/locale';
import localeSource from './demos/date-input/locale?raw';
import localeCss from './demos/date-input/locale.css?raw';
import MinMaxDemo from './demos/date-input/min-max';
import minMaxSource from './demos/date-input/min-max?raw';
import minMaxCss from './demos/date-input/min-max.css?raw';
import ReadOnlyDemo from './demos/date-input/read-only';
import readOnlySource from './demos/date-input/read-only?raw';
import readOnlyCss from './demos/date-input/read-only.css?raw';
import WithFieldDemo from './demos/date-input/with-field';
import withFieldSource from './demos/date-input/with-field?raw';
import withFieldCss from './demos/date-input/with-field.css?raw';
import WithFormDemo from './demos/date-input/with-form';
import withFormSource from './demos/date-input/with-form?raw';
import withFormCss from './demos/date-input/with-form.css?raw';
import { demoSource } from './source';

const meta: Meta = {
  title: 'Components/DateInput',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: {
    docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } },
  },
};

export const Controlled: Story = {
  render: () => <ControlledDemo />,
  parameters: {
    docs: { source: { code: demoSource(controlledSource, controlledCss, 'controlled.css') } },
  },
};

export const Locale: Story = {
  render: () => <LocaleDemo />,
  parameters: {
    docs: { source: { code: demoSource(localeSource, localeCss, 'locale.css') } },
  },
};

export const MinMax: Story = {
  render: () => <MinMaxDemo />,
  parameters: {
    docs: { source: { code: demoSource(minMaxSource, minMaxCss, 'min-max.css') } },
  },
};

export const Disabled: Story = {
  render: () => <DisabledDemo />,
  parameters: {
    docs: { source: { code: demoSource(disabledSource, disabledCss, 'disabled.css') } },
  },
};

export const ReadOnly: Story = {
  render: () => <ReadOnlyDemo />,
  parameters: {
    docs: { source: { code: demoSource(readOnlySource, readOnlyCss, 'read-only.css') } },
  },
};

export const WithField: Story = {
  render: () => <WithFieldDemo />,
  parameters: {
    docs: { source: { code: demoSource(withFieldSource, withFieldCss, 'with-field.css') } },
  },
};

export const WithForm: Story = {
  render: () => <WithFormDemo />,
  parameters: {
    docs: { source: { code: demoSource(withFormSource, withFormCss, 'with-form.css') } },
  },
};
