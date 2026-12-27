import { formatDate, listDays } from '../lib/dates.js';
import { getStatus, SLOTS } from '../lib/readings.js';

/** Every reading of a period, laid out like a paper glucose logbook. */
export function Logbook({ report }) {
  const days = listDays(report.from, report.to);
  const readings = new Map(report.readings.map((reading) => [reading.date + reading.slot, reading]));

  return (
    <section className="panel" aria-labelledby="logbook-title">
      <div className="panel-head">
        <h2 id="logbook-title">Logbook</h2>
        <p className="legend">
          <span className="is-low">▼ Below target</span>
          <span className="is-ok">In target</span>
          <span className="is-high">▲ Above target</span>
        </p>
      </div>
      <div className="logbook-scroll" tabIndex={0} role="region" aria-labelledby="logbook-title">
        <table className="logbook">
          <thead>
            <tr>
              <th scope="col">Day</th>
              {days.map((day) => (
                <th key={day} scope="col" aria-label={formatDate(day)}>
                  {Number(day.slice(8))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SLOTS.map((slot) => (
              <tr key={slot.id}>
                <th scope="row">{slot.label}</th>
                {days.map((day) => (
                  <LogbookCell key={day} reading={readings.get(day + slot.id)} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function LogbookCell({ reading }) {
  if (!reading) return <td className="is-missing" />;
  const status = getStatus(reading);
  return (
    <td className={`is-${status.key}`} title={status.label}>
      {reading.value}
      <span aria-hidden="true">{status.key === 'ok' ? '' : status.symbol}</span>
    </td>
  );
}
