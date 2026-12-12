import type { Meta, StoryObj } from 'storybook-framework-qwik';
import ControlledDemo from './demos/date-picker/controlled';
import controlledSource from './demos/date-picker/controlled?raw';
import controlledCss from './demos/date-picker/controlled.css?raw';
import DefaultDemo from './demos/date-picker/default';
import defaultSource from './demos/date-picker/default?raw';
import defaultCss from './demos/date-picker/default.css?raw';
import DisabledDemo from './demos/date-picker/disabled';
import disabledSource from './demos/date-picker/disabled?raw';
import disabledCss from './demos/date-picker/disabled.css?raw';
import LocaleDemo from './demos/date-picker/locale';
import localeSource from './demos/date-picker/locale?raw';
import localeCss from './demos/date-picker/locale.css?raw';
import MinMaxDemo from './demos/date-picker/min-max';
import minMaxSource from './demos/date-picker/min-max?raw';
import minMaxCss from './demos/date-picker/min-max.css?raw';
import RangeDemo from './demos/date-picker/range';
import rangeSource from './demos/date-picker/range?raw';
import rangeCss from './demos/date-picker/range.css?raw';
import UnavailableDatesDemo from './demos/date-picker/unavailable-dates';
import unavailableDatesSource from './demos/date-picker/unavailable-dates?raw';
import unavailableDatesCss from './demos/date-picker/unavailable-dates.css?raw';
import WithFieldDemo from './demos/date-picker/with-field';
import withFieldSource from './demos/date-picker/with-field?raw';
import withFieldCss from './demos/date-picker/with-field.css?raw';
import WithFooterDemo from './demos/date-picker/with-footer';
import withFooterSource from './demos/date-picker/with-footer?raw';
import withFooterCss from './demos/date-picker/with-footer.css?raw';
import WithFormDemo from './demos/date-picker/with-form';
import withFormSource from './demos/date-picker/with-form?raw';
import withFormCss from './demos/date-picker/with-form.css?raw';
import { demoSource } from './source';

const meta: Meta = {
  title: 'Components/DatePicker',
};

export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <DefaultDemo />,
  parameters: { docs: { source: { code: demoSource(defaultSource, defaultCss, 'default.css') } } },
};

export const Controlled: Story = {
  render: () => <ControlledDemo />,
  parameters: {
    docs: { source: { code: demoSource(controlledSource, controlledCss, 'controlled.css') } },
  },
};

export const Range: Story = {
  render: () => <RangeDemo />,
  parameters: { docs: { source: { code: demoSource(rangeSource, rangeCss, 'range.css') } } },
};

export const MinMax: Story = {
  render: () => <MinMaxDemo />,
  parameters: { docs: { source: { code: demoSource(minMaxSource, minMaxCss, 'min-max.css') } } },
};

export const UnavailableDates: Story = {
  render: () => <UnavailableDatesDemo />,
  parameters: {
    docs: {
      source: {
        code: demoSource(unavailableDatesSource, unavailableDatesCss, 'unavailable-dates.css'),
      },
    },
  },
};

export const Locale: Story = {
  render: () => <LocaleDemo />,
  parameters: { docs: { source: { code: demoSource(localeSource, localeCss, 'locale.css') } } },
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

export const Disabled: Story = {
  render: () => <DisabledDemo />,
  parameters: {
    docs: { source: { code: demoSource(disabledSource, disabledCss, 'disabled.css') } },
  },
};

export const WithFooter: Story = {
  render: () => <WithFooterDemo />,
  parameters: {
    docs: { source: { code: demoSource(withFooterSource, withFooterCss, 'with-footer.css') } },
  },
};
