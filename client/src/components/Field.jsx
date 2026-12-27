import { useId } from 'react';

/** A labelled input (or `as="select"`) with its error message. */
export function Field({ label, error, as: Input = 'input', hint, ...props }) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? messageId : undefined}
        {...props}
      />
      {message && (
        <p id={messageId} className={error ? 'field-error' : 'field-hint'} role={error && 'alert'}>
          {message}
        </p>
      )}
    </div>
  );
}
