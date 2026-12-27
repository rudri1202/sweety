import { useState } from 'react';
import { api } from '../lib/api.js';
import { getToday } from '../lib/dates.js';
import { SLOTS, validateReading } from '../lib/readings.js';
import { Field } from './Field.jsx';

/** Adds a reading, or edits it when `reading` has an id. */
export function ReadingForm({ reading, onSaved, onCancel }) {
  const [values, setValues] = useState({
    date: reading.date,
    slot: reading.slot ?? '',
    value: String(reading.value ?? ''),
  });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const isEditing = Boolean(reading.id);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    // "Slot taken" and "day is full" depend on date and slot together, so clear everything.
    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validateReading(values, getToday());
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setIsSaving(true);
    try {
      const body = { ...values, value: Number(values.value) };
      const data = isEditing
        ? await api.put(`/readings/${reading.id}`, body)
        : await api.post('/readings', body);
      onSaved(data.reading);
    } catch (error) {
      setErrors({ [error.field ?? 'form']: error.message });
      setIsSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <Field
        label="Glucose (mg/dl)"
        name="value"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        className="input-reading"
        value={values.value}
        onChange={handleChange}
        error={errors.value}
        hint="A whole number from 40 to 600"
      />
      <div className="form-row">
        <Field
          label="Time slot"
          name="slot"
          as="select"
          value={values.slot}
          onChange={handleChange}
          error={errors.slot}
        >
          <option value="">Choose a slot</option>
          {SLOTS.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {slot.label}
            </option>
          ))}
        </Field>
        <Field
          label="Date"
          name="date"
          type="date"
          max={getToday()}
          value={values.date}
          onChange={handleChange}
          error={errors.date}
        />
      </div>
      {errors.form && (
        <p className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save reading'}
        </button>
        <button type="button" className="button button-quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
