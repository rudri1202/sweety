import { addDays, getToday } from '../lib/dates.js';

export function DateStepper({ date, onChange }) {
  const today = getToday();

  return (
    <div className="stepper">
      <button type="button" aria-label="Previous day" onClick={() => onChange(addDays(date, -1))}>
        ‹
      </button>
      <input
        type="date"
        aria-label="Selected date"
        value={date}
        max={today}
        required
        onChange={(event) => {
          const { value } = event.target;
          // Empty while a date is half typed.
          if (value && value <= today) onChange(value);
        }}
      />
      <button
        type="button"
        aria-label="Next day"
        disabled={date >= today}
        onClick={() => onChange(addDays(date, 1))}
      >
        ›
      </button>
      {date !== today && (
        <button type="button" className="stepper-today" onClick={() => onChange(today)}>
          Today
        </button>
      )}
    </div>
  );
}
