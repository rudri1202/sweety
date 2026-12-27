import { ApiError } from '../lib/errors.js';

export function handleNotFound(req, res) {
  res.status(404).json({ message: 'Not found.' });
}

// Express recognises an error handler by its four parameters.
export function handleError(error, req, res, _next) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({ message: error.message, field: error.field });
  }
  // Malformed JSON and oversized bodies, reported by express.json().
  if (error.type?.startsWith('entity.')) {
    return res.status(error.status).json({ message: 'The request body could not be read.' });
  }
  console.error(error);
  res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
}
