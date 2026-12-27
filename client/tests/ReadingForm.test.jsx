import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { ReadingForm } from '../src/components/ReadingForm.jsx';
import { addDays, getToday } from '../src/lib/dates.js';

const today = getToday();
const onSaved = vi.fn();
const fetchMock = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', fetchMock);
});

const reply = (status, body) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

function renderForm(reading = {}) {
  render(
    <ReadingForm
      reading={{ date: today, slot: 'after_lunch', ...reading }}
      onSaved={onSaved}
      onCancel={() => {}}
    />,
  );
  return userEvent.setup();
}

const save = (user) => user.click(screen.getByRole('button', { name: 'Save reading' }));
const valueInput = () => screen.getByLabelText('Glucose (mg/dl)');

it.each([
  ['', 'Please enter a glucose value.'],
  ['39', 'Value must be between 40 and 600 mg/dl.'],
  ['601', 'Value must be between 40 and 600 mg/dl.'],
  ['99.5', 'Value must be a whole number.'],
  ['abc', 'Value must be a whole number.'],
])('explains why "%s" is not accepted', async (value, message) => {
  const user = renderForm();
  if (value) await user.type(valueInput(), value);
  await save(user);

  expect(screen.getByRole('alert')).toHaveTextContent(message);
  expect(valueInput()).toHaveAccessibleDescription(message);
  expect(fetchMock).not.toHaveBeenCalled();
});

it('rejects a future date and a missing slot', async () => {
  const user = renderForm({ date: addDays(today, 1), slot: undefined, value: 120 });
  await save(user);
  expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
  expect(screen.getByText('Please choose a time slot.')).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

it('adds a reading', async () => {
  const saved = { id: 7, date: today, slot: 'after_lunch', value: 140 };
  reply(201, { reading: saved });
  const user = renderForm();
  await user.type(valueInput(), '140');
  await save(user);

  const [url, options] = fetchMock.mock.calls[0];
  expect([options.method, url]).toEqual(['POST', '/api/readings']);
  expect(JSON.parse(options.body)).toEqual({ date: today, slot: 'after_lunch', value: 140 });
  expect(onSaved).toHaveBeenCalledWith(saved);
});

it('updates an existing reading', async () => {
  reply(200, { reading: {} });
  const user = renderForm({ id: 7, value: 140 });
  expect(valueInput()).toHaveValue('140');
  await user.clear(valueInput());
  await user.type(valueInput(), '150');
  await save(user);

  const [url, options] = fetchMock.mock.calls[0];
  expect([options.method, url]).toEqual(['PUT', '/api/readings/7']);
  expect(JSON.parse(options.body).value).toBe(150);
});

it('shows a server rule next to its field and lets the user try again', async () => {
  const message = 'You already have an After lunch reading for this date.';
  reply(409, { message, field: 'slot' });
  const user = renderForm({ value: 140 });
  await save(user);

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.getByLabelText('Time slot')).toHaveAccessibleDescription(message);
  expect(onSaved).not.toHaveBeenCalled();

  await user.selectOptions(screen.getByLabelText('Time slot'), 'After dinner');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save reading' })).toBeEnabled();
});
