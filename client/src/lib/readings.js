export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

const TARGET_LOW = 70;

/**
 * `targetHigh` is the upper end of a commonly used target range for adults with
 * diabetes. It is guidance for reading the page, not medical advice.
 */
export const SLOTS = [
  { id: 'fasting', label: 'Morning (fasting)', targetHigh: 130 },
  { id: 'after_breakfast', label: 'After breakfast', targetHigh: 180 },
  { id: 'after_lunch', label: 'After lunch', targetHigh: 180 },
  { id: 'after_dinner', label: 'After dinner', targetHigh: 180 },
];

export const getSlot = (id) => SLOTS.find((slot) => slot.id === id);

export const getTarget = (slotId) => ({
  low: TARGET_LOW,
  high: getSlot(slotId)?.targetHigh ?? 180,
});

const STATUSES = {
  low: { key: 'low', label: 'Below target', symbol: '▼' },
  ok: { key: 'ok', label: 'In target', symbol: '●' },
  high: { key: 'high', label: 'Above target', symbol: '▲' },
};

export function getStatus({ slot, value }) {
  const target = getTarget(slot);
  if (value < target.low) return STATUSES.low;
  if (value > target.high) return STATUSES.high;
  return STATUSES.ok;
}

/** Checks the form before it is sent. The server checks everything again. */
export function validateReading({ date, slot, value }, today) {
  const errors = {};
  const text = value.trim();

  if (!text) errors.value = 'Please enter a glucose value.';
  else if (!/^-?\d+$/.test(text)) errors.value = 'Value must be a whole number.';
  else if (Number(text) < MIN_VALUE || Number(text) > MAX_VALUE) {
    errors.value = `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }

  if (!slot) errors.slot = 'Please choose a time slot.';

  if (!date) errors.date = 'Please enter a valid date.';
  else if (date > today) errors.date = 'Date cannot be in the future.';

  return errors;
}
