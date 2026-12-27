import { useState } from 'react';
import { DateStepper } from '../components/DateStepper.jsx';
import { ReadingDialog } from '../components/ReadingDialog.jsx';
import { LoadError, Loading } from '../components/States.jsx';
import { Stats } from '../components/Stats.jsx';
import { TestStrip } from '../components/TestStrip.jsx';
import { formatDay, getToday } from '../lib/dates.js';
import { SLOTS } from '../lib/readings.js';
import { useApi } from '../lib/useApi.js';

function describeProgress(count) {
  if (count === 0) return 'No readings yet. Tap a strip to add the first one.';
  if (count === SLOTS.length) return 'All four readings are in.';
  return `${count} of ${SLOTS.length} readings recorded.`;
}

export function DayPage() {
  const [date, setDate] = useState(getToday);
  const [editing, setEditing] = useState(null);
  const { data, error, reload } = useApi(`/reports/daily?date=${date}`);
  const report = data?.report;

  const findReading = (slotId) => report.readings.find((reading) => reading.slot === slotId);

  const handleDone = (reading) => {
    setEditing(null);
    // Follow the reading if it was saved on another day.
    if (reading) setDate(reading.date);
    reload();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{date === getToday() ? 'Today' : formatDay(date)}</h1>
          <p>{report ? describeProgress(report.count) : '\u00a0'}</p>
        </div>
        <div className="page-actions">
          <DateStepper date={date} onChange={setDate} />
          <button type="button" className="button" onClick={() => setEditing({ date })}>
            Add reading
          </button>
        </div>
      </div>

      {error && <LoadError error={error} onRetry={reload} />}
      {!report && !error && <Loading />}
      {report && (
        <>
          <div className="strips">
            {SLOTS.map((slot) => {
              const reading = findReading(slot.id);
              return (
                <TestStrip
                  key={slot.id}
                  slot={slot}
                  reading={reading}
                  onSelect={() => setEditing(reading ?? { date, slot: slot.id })}
                />
              );
            })}
          </div>
          <p className="strips-note">
            The brackets mark a common target range. Your doctor may set a different one for you.
          </p>
          {report.count > 0 && <Stats report={report} />}
        </>
      )}

      {editing && (
        <ReadingDialog reading={editing} onDone={handleDone} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
