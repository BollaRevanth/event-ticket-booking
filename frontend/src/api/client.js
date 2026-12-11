const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest(path, { body, headers, ...options } = {}) {
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(apiBase + path, {
      ...options,
      credentials: 'include',
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the server. Please try again.');
  }

  if (response.status === 204) return null;

  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    if (response.ok) {
      throw new ApiError('The server returned an unexpected response.', response.status);
    }
  }

  if (!response.ok) {
    const message = typeof data?.error === 'string' && data.error.trim();
    throw new ApiError(message || 'The request failed. Please try again.', response.status);
  }
  return data;
}
