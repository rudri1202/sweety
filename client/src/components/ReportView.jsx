import { useState } from 'react';
import { formatRange, getToday } from '../lib/dates.js';
import { getSlot, getStatus } from '../lib/readings.js';
import { useApi } from '../lib/useApi.js';
import { DateStepper } from './DateStepper.jsx';
import { Logbook } from './Logbook.jsx';
import { MonthChart } from './MonthChart.jsx';
import { EmptyState, LoadError, Loading } from './States.jsx';
import { Stats } from './Stats.jsx';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month to date' },
  { id: 'monthly', label: 'Previous month' },
];

/** The three reports. `basePath` decides whose: the patient's own, or a doctor's patient. */
export function ReportView({ basePath }) {
  const [date, setDate] = useState(getToday);
  const [type, setType] = useState('month-to-date');
  const { data, error, reload } = useApi(`${basePath}/${type}?date=${date}`);

  return (
    <>
      <div className="toolbar">
        <div className="segments" role="group" aria-label="Report">
          {REPORT_TYPES.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={type === id} onClick={() => setType(id)}>
              {label}
            </button>
          ))}
        </div>
        <DateStepper date={date} onChange={setDate} />
      </div>
      {error && <LoadError error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && <Report report={data.report} />}
    </>
  );
}

function Report({ report }) {
  const range = formatRange(report.from, report.to);

  if (report.count === 0) {
    return (
      <EmptyState title={`No readings for ${range}`}>
        <p>The report fills in as soon as a reading is recorded. Try another date to see more.</p>
      </EmptyState>
    );
  }

  return (
    <>
      <p className="range">{range}</p>
      <Stats report={report} />
      {report.type === 'daily' ? (
        <DayReadings readings={report.readings} />
      ) : (
        <>
          <MonthChart report={report} />
          <Logbook report={report} />
        </>
      )}
    </>
  );
}

function DayReadings({ readings }) {
  return (
    <section className="panel" aria-labelledby="day-title">
      <h2 id="day-title">Readings</h2>
      <ul className="day-list">
        {readings.map((reading) => {
          const status = getStatus(reading);
          return (
            <li key={reading.id}>
              <span>{getSlot(reading.slot).label}</span>
              <span className={`tag is-${status.key}`}>
                {status.symbol} {status.label}
              </span>
              <strong>
                {reading.value} <small>mg/dl</small>
              </strong>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
