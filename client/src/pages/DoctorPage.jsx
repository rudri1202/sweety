import { useState } from 'react';
import { ReportView } from '../components/ReportView.jsx';
import { EmptyState, LoadError, Loading } from '../components/States.jsx';
import { useAuth } from '../lib/auth.jsx';
import { formatDate } from '../lib/dates.js';
import { useApi } from '../lib/useApi.js';

export default function DoctorPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApi('/doctor/patients');
  const [selectedId, setSelectedId] = useState(null);

  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const { patients } = data;
  const selected = patients.find((patient) => patient.id === selectedId) ?? patients[0];

  if (!selected) {
    return (
      <EmptyState title="No patients yet">
        <p>
          Ask your patients to open Sharing and enter your email, <strong>{user.email}</strong>.
        </p>
      </EmptyState>
    );
  }

  return (
    <div className="doctor">
      <nav className="patients" aria-label="Patients">
        <h2>Patients</h2>
        {patients.map((patient) => (
          <button
            key={patient.id}
            type="button"
            aria-pressed={patient.id === selected.id}
            onClick={() => setSelectedId(patient.id)}
          >
            <strong>{patient.name}</strong>
            <span>
              {patient.lastReadingDate
                ? `Last reading ${formatDate(patient.lastReadingDate)}`
                : 'No readings yet'}
            </span>
          </button>
        ))}
      </nav>
      <div>
        <div className="page-head">
          <h1>{selected.name}</h1>
        </div>
        <ReportView key={selected.id} basePath={`/doctor/patients/${selected.id}/reports`} />
      </div>
    </div>
  );
}
