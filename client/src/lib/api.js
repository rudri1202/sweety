export class ApiError extends Error {
  constructor(message, { status, field } = {}) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        'X-Timezone': timezone,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  // A proxy can answer with HTML when the API is down.
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new ApiError(data?.message ?? 'The server is not responding. Please try again.', {
      status: response.status,
      field: data?.field,
    });
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
};
