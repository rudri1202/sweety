import { useState } from 'react';
import { ReadingDialog } from '../components/ReadingDialog.jsx';
import { EmptyState, LoadError, Loading } from '../components/States.jsx';
import { formatDate } from '../lib/dates.js';
import { getSlot, getStatus } from '../lib/readings.js';
import { useApi } from '../lib/useApi.js';

const PAGE_SIZE = 20;

export function HistoryPage() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const { data, error, reload } = useApi(`/readings?page=${page}&limit=${PAGE_SIZE}`);

  const handleDone = (reading) => {
    setEditing(null);
    const wasLastOnPage = !reading && data.readings.length === 1 && page > 1;
    if (wasLastOnPage) setPage(page - 1);
    else reload();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>History</h1>
          <p>{data ? `${data.total} readings, newest first.` : '\u00a0'}</p>
        </div>
      </div>

      {error && <LoadError error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.total === 0 && (
        <EmptyState title="Nothing recorded yet">
          <p>Readings you add on the Day page show up here.</p>
        </EmptyState>
      )}
      {data?.total > 0 && (
        <>
          <ReadingsTable readings={data.readings} onEdit={setEditing} />
          <nav className="pagination" aria-label="Pages">
            <button
              type="button"
              className="button button-quiet"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Newer
            </button>
            <span>
              Page {page} of {data.totalPages}
            </span>
            <button
              type="button"
              className="button button-quiet"
              disabled={page >= data.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Older
            </button>
          </nav>
        </>
      )}

      {editing && (
        <ReadingDialog reading={editing} onDone={handleDone} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function ReadingsTable({ readings, onEdit }) {
  return (
    <div className="panel">
      <table className="history">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Slot</th>
            <th scope="col">mg/dl</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading, index) => {
            const status = getStatus(reading);
            const label = getSlot(reading.slot).label;
            const isNewDay = reading.date !== readings[index - 1]?.date;
            return (
              <tr key={reading.id} className={isNewDay ? 'is-new-day' : undefined}>
                <td>{formatDate(reading.date)}</td>
                <td>{label}</td>
                <td className="history-value">{reading.value}</td>
                <td>
                  <span className={`tag is-${status.key}`}>
                    {status.symbol} <span className="tag-text">{status.label}</span>
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className="link-button"
                    aria-label={`Edit or delete ${label}, ${formatDate(reading.date)}`}
                    onClick={() => onEdit(reading)}
                  >
                    Edit
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
