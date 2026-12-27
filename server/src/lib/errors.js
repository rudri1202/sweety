/** An error whose message is safe to show to the user. `field` ties it to a form input. */
export class ApiError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export const badRequest = (message, field) => new ApiError(400, message, field);
export const notFound = (message) => new ApiError(404, message);
export const conflict = (message, field) => new ApiError(409, message, field);

const UNIQUE_VIOLATION = '23505';
export const isUniqueViolation = (error) => error.code === UNIQUE_VIOLATION;
