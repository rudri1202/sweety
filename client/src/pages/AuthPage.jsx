import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Field } from '../components/Field.jsx';
import { Logo } from '../components/Layout.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';

/** Log in, or sign up when `isNew` is set. */
export function AuthPage({ isNew = false }) {
  const { setUser } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '', role: 'patient' });
  const [errors, setErrors] = useState({});
  const [isSending, setIsSending] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({});
    },
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSending(true);
    try {
      const { user } = await api.post(isNew ? '/auth/register' : '/auth/login', values);
      setUser(user);
    } catch (error) {
      setErrors({ [error.field ?? 'form']: error.message });
      setIsSending(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-intro">
        <Logo />
        <h1>Your glucose diary, four strips a day.</h1>
        <p>Record a reading after waking and after each meal, then see how your day and month went.</p>
        <div className="auth-strips" aria-hidden="true">
          {[38, 62, 48, 70].map((level) => (
            <span key={level} style={{ '--level': `${level}%` }} />
          ))}
        </div>
      </div>

      <form className="form auth-form" onSubmit={handleSubmit} noValidate>
        <h2>{isNew ? 'Create your account' : 'Log in'}</h2>
        {isNew && <Field label="Name" autoComplete="name" {...bind('name')} />}
        <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
        <Field
          label="Password"
          type="password"
          autoComplete={isNew ? 'new-password' : 'current-password'}
          hint={isNew ? 'At least 8 characters' : undefined}
          {...bind('password')}
        />
        {isNew && (
          <Field label="I am a" as="select" {...bind('role')}>
            <option value="patient">Patient, recording my readings</option>
            <option value="doctor">Doctor, viewing my patients’ reports</option>
          </Field>
        )}
        {errors.form && (
          <p className="form-error" role="alert">
            {errors.form}
          </p>
        )}
        <button type="submit" className="button" disabled={isSending}>
          {isNew ? 'Create account' : 'Log in'}
        </button>
        <p>
          {isNew ? 'Already have an account?' : 'New to Sweety?'}{' '}
          <Link to={isNew ? '/login' : '/register'}>{isNew ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </main>
  );
}
