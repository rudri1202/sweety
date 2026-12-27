import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { ReadingForm } from './ReadingForm.jsx';

/** `onDone` runs after a save or delete with the reading that is left, if any. */
export function ReadingDialog({ reading, onDone, onClose }) {
  const dialogRef = useRef(null);

  // showModal() traps focus and closes on Escape for us.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={dialogRef} className="dialog" aria-labelledby="dialog-title" onCancel={onClose}>
      <h2 id="dialog-title">{reading.id ? 'Edit reading' : 'Add reading'}</h2>
      <ReadingForm reading={reading} onSaved={onDone} onCancel={onClose} />
      {reading.id && <DeleteReading id={reading.id} onDeleted={() => onDone(null)} />}
    </dialog>
  );
}

function DeleteReading({ id, onDeleted }) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState(null);

  const handleDelete = async () => {
    try {
      await api.delete(`/readings/${id}`);
      onDeleted();
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <div className="dialog-delete">
      {isConfirming ? (
        <>
          <span>Delete this reading for good?</span>
          <button type="button" className="button button-danger" onClick={handleDelete} autoFocus>
            Delete
          </button>
          <button type="button" className="button button-quiet" onClick={() => setIsConfirming(false)}>
            Keep it
          </button>
        </>
      ) : (
        <button type="button" className="link-button" onClick={() => setIsConfirming(true)}>
          Delete reading
        </button>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
