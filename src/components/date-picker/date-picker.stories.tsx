import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Calendar } from '../calendar/calendar';
import { Dialog } from '../dialog/dialog';
import type { DatePickerRootProps } from './date-picker';
import { DatePicker } from './date-picker';

function ExamplePicker({
  label = 'Date of departure',
  ...rootProps
}: Omit<DatePickerRootProps, 'children'> & { label?: string }) {
  return (
    <DatePicker.Root {...rootProps}>
      <DatePicker.Label>{label}</DatePicker.Label>
      <DatePicker.Input />
      <DatePicker.Trigger />
      <DatePicker.Content />
    </DatePicker.Root>
  );
}

const meta = {
  title: 'Components/Date picker',
  component: DatePicker.Root,
  argTypes: {
    locale: { control: 'text' },
    min: { control: 'text' },
    max: { control: 'text' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    onValueChange: { action: 'valueChange' },
    onOpenChange: { action: 'openChange' },
  },
  render: (args) => <ExamplePicker {...args} />,
} satisfies Meta<typeof DatePicker.Root>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Basic: Story = {
  args: { locale: 'en-GB', defaultValue: '2026-11-24' },
};

const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00Z`).getUTCDay());

export const Limits: Story = {
  name: 'Limits and unavailable days',
  args: {
    locale: 'en-GB',
    min: '2026-11-09',
    max: '2027-01-15',
    isDateUnavailable: isWeekend,
  },
  render: (args) => <ExamplePicker {...args} label="Delivery date (weekdays)" />,
};

export const Locales: Story = {
  name: 'Locales',
  render: () => (
    <div className="kl-example-stack">
      <ExamplePicker locale="en-US" defaultValue="2026-11-24" label="en-US" />
      <ExamplePicker locale="de" defaultValue="2026-11-24" label="de" />
    </div>
  ),
};

function ControlledExample() {
  const [value, setValue] = useState('2026-11-24');
  return (
    <div className="kl-example-stack">
      <ExamplePicker locale="en-GB" value={value} onValueChange={setValue} />
      <div className="kl-example-row">
        <button
          type="button"
          onClick={() => {
            setValue('2027-03-01');
          }}
        >
          Set 1 March 2027
        </button>
        <button
          type="button"
          onClick={() => {
            setValue('');
          }}
        >
          Clear
        </button>
      </div>
      <p className="kl-example-output">value: {JSON.stringify(value)}</p>
    </div>
  );
}

export const Controlled: Story = {
  render: () => <ControlledExample />,
};

export const Disabled: Story = {
  args: { locale: 'en-GB', defaultValue: '2026-11-24', disabled: true },
};

export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => (
    <div dir="rtl" lang="ar">
      <DatePicker.Root
        defaultValue="2026-11-24"
        formatHint={(pattern) =>
          `الصيغة: ${pattern.replace('DD', 'يي').replace('MM', 'شش').replace('YYYY', 'سنة')}`
        }
        errorMessage={() => 'أدخل تاريخًا صحيحًا.'}
      >
        <DatePicker.Label>تاريخ المغادرة</DatePicker.Label>
        <DatePicker.Input />
        <DatePicker.Trigger
          chooseLabel="اختر التاريخ"
          changeLabel={(date) => `غيّر التاريخ، ${date}`}
        />
        <DatePicker.Content aria-label="اختر التاريخ">
          <Calendar.Header>
            <Calendar.PrevButton aria-label="الشهر السابق" />
            <Calendar.Heading />
            <Calendar.NextButton aria-label="الشهر التالي" />
          </Calendar.Header>
          <Calendar.Grid />
        </DatePicker.Content>
      </DatePicker.Root>
    </div>
  ),
};

function InDialogExample() {
  const [value, setValue] = useState('');
  return (
    <Dialog.Root>
      <Dialog.Trigger>Book a trip</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>Book a trip</Dialog.Title>
        <Dialog.Description>
          The calendar opens in the top layer above the dialog; Esc closes the calendar first.
        </Dialog.Description>
        <div className="kl-example-stack">
          <ExamplePicker locale="en-GB" value={value} onValueChange={setValue} />
          <p className="kl-example-output">value: {JSON.stringify(value)}</p>
          <Dialog.Close>Done</Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: () => <InDialogExample />,
};

function FixtureExample() {
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState('nothing yet');
  return (
    <form
      className="kl-example-form"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
      }}
    >
      <button type="button">Before</button>
      <ExamplePicker
        locale="en-GB"
        name="departure"
        value={value}
        onValueChange={setValue}
        min="2026-01-01"
        max="2027-12-31"
        isDateUnavailable={(date) => date === '2026-12-25'}
      />
      <button type="submit">Submit</button>
      <p className="kl-example-output">
        value: {JSON.stringify(value)} · submitted: {submitted}
      </p>
    </form>
  );
}

export const KeyboardFixture: Story = {
  name: 'Keyboard test fixture',
  render: () => <FixtureExample />,
};
