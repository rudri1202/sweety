import { useState } from 'react';
import { Field } from '../components/Field.jsx';
import { LoadError, Loading } from '../components/States.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { formatDate } from '../lib/dates.js';
import { useApi } from '../lib/useApi.js';

export function SharingPage() {
  const { user } = useAuth();
  return (
    <>
      <div className="page-head">
        <h1>Sharing</h1>
      </div>
      <div className="columns">
        <section className="panel">
          <h2>My doctor</h2>
          {user.doctor ? <CurrentDoctor doctor={user.doctor} /> : <ChooseDoctor />}
        </section>
        <section className="panel">
          <h2>Reminders</h2>
          <Reminders />
        </section>
      </div>
    </>
  );
}

function CurrentDoctor({ doctor }) {
  const { setUser } = useAuth();
  const [error, setError] = useState(null);

  const handleStop = async () => {
    try {
      const { user } = await api.delete('/my-doctor');
      setUser(user);
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <>
      <p>
        <strong>{doctor.name}</strong> ({doctor.email}) can see your reports. They cannot change your
        readings.
      </p>
      <button type="button" className="button button-quiet" onClick={handleStop}>
        Stop sharing
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

function ChooseDoctor() {
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const { user } = await api.put('/my-doctor', { email });
      setUser(user);
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <p>Your readings are private. Add your doctor’s Sweety email to let them see your reports.</p>
      <Field
        label="Doctor’s email"
        type="email"
        value={email}
        error={error}
        onChange={(event) => {
          setEmail(event.target.value);
          setError(null);
        }}
      />
      <button type="submit" className="button">
        Share my reports
      </button>
    </form>
  );
}

function Reminders() {
  const { data, error, reload } = useApi('/reminders');
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (data.reminders.length === 0) {
    return <p>No reminders. One is logged each evening when a day has fewer than 4 readings.</p>;
  }
  return (
    <ul className="day-list">
      {data.reminders.map((reminder) => (
        <li key={reminder.id}>
          <span>{formatDate(reminder.date)}</span>
          <span>{reminder.readingsCount} of 4 readings recorded</span>
        </li>
      ))}
    </ul>
  );
}
