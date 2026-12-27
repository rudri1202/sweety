import { getStatus, getTarget, MIN_VALUE } from '../lib/readings.js';

// Most readings are far below 600, so the strip is full at 300 to use its height well.
const FULL_AT = 300;
const toPercent = (value) =>
  Math.min(100, Math.max(0, ((value - MIN_VALUE) / (FULL_AT - MIN_VALUE)) * 100));

/** One time slot, drawn as a glucose test strip that fills up to the reading. */
export function TestStrip({ slot, reading, onSelect }) {
  const target = getTarget(slot.id);
  const status = reading && getStatus(reading);
  const action = reading
    ? `Edit ${slot.label}: ${reading.value} mg/dl, ${status.label.toLowerCase()}`
    : `Add ${slot.label}`;

  return (
    <button
      type="button"
      className={`strip ${status ? `is-${status.key}` : 'is-empty'}`}
      style={{
        '--level': `${reading ? Math.max(4, toPercent(reading.value)) : 0}%`,
        '--target-low': `${toPercent(target.low)}%`,
        '--target-high': `${toPercent(target.high)}%`,
      }}
      aria-label={action}
      onClick={onSelect}
    >
      <span className="strip-head">
        {reading ? (
          <>
            <span className="strip-value">{reading.value}</span>
            <span className="strip-unit">mg/dl</span>
          </>
        ) : (
          <span className="strip-add">
            <span aria-hidden="true">+</span> Add
          </span>
        )}
      </span>
      <span className="strip-channel">
        <span className="strip-fill" />
        <span className="strip-target" />
      </span>
      <span className="strip-label">{slot.label}</span>
      <span className="strip-status">
        {status ? `${status.symbol} ${status.label}` : 'Not recorded'}
      </span>
    </button>
  );
}
