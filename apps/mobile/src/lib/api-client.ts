import { StreamChunk } from '@talk-to-krisna/shared';
import { SseJsonDecoder } from './sse-decoder';

let activeBaseUrl: string | null = null;

const IS_DEV = typeof __DEV__ !== 'undefined' && __DEV__;

export function getApiBaseUrl(): string {
  if (IS_DEV && activeBaseUrl) return activeBaseUrl;
  if (IS_DEV && typeof window !== 'undefined' && window.localStorage) {
    const customUrl = window.localStorage.getItem('TALK_TO_KRISHNA_API_URL');
    if (customUrl) return customUrl.replace(/\/+$/, '');
  }
  return (process.env.EXPO_PUBLIC_API_URL || 'https://talk-to-krishna-w4tb.onrender.com/api/v1').replace(/\/+$/, '');
}

export function setCustomApiUrl(url: string): void {
  if (!IS_DEV) return;
  const sanitized = url.trim().replace(/\/+$/, '');
  activeBaseUrl = sanitized || null;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (sanitized) {
      window.localStorage.setItem('TALK_TO_KRISHNA_API_URL', sanitized);
    } else {
      window.localStorage.removeItem('TALK_TO_KRISHNA_API_URL');
    }
  }
}

export async function checkBackendHealth(testUrl?: string): Promise<{
  healthy: boolean;
  database: 'connected' | 'disconnected' | 'unknown';
  error?: string;
}> {
  // In local development, probe fast local USB bridge (127.0.0.1:4000)
  if (__DEV__ && !testUrl && !activeBaseUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 600);
      const localRes = await fetch('http://127.0.0.1:4000/api/v1/health', {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (localRes.ok) {
        const localData = await localRes.json();
        if (localData.status === 'healthy') {
          activeBaseUrl = 'http://127.0.0.1:4000/api/v1';
          console.log('[ApiClient] Fast local development server connected via USB reverse (127.0.0.1:4000)');
          return {
            healthy: true,
            database: localData.database || 'connected',
          };
        }
      }
    } catch {
      // Local server not available, fall back to production cloud URL seamlessly
    }
  }

  const base = (testUrl || getApiBaseUrl()).replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/health`, { method: 'GET' });
    const data = await res.json();
    return {
      healthy: res.ok && data.status === 'healthy',
      database: data.database || (res.ok ? 'connected' : 'disconnected'),
      error: data.error,
    };
  } catch (err: any) {
    return {
      healthy: false,
      database: 'disconnected',
      error: err.message || 'Cannot reach server',
    };
  }
}

let authToken: string | null = null;
let authTokenGetter: (() => string | null) | null = null;

export function setApiAuthToken(token: string | null) {
  authToken = token;
}

export function setApiAuthTokenGetter(getter: () => string | null) {
  authTokenGetter = getter;
}

export function getApiAuthToken(): string | null {
  return authToken || (authTokenGetter ? authTokenGetter() : null);
}

export type SanctuaryErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'RETRIEVAL_TIMEOUT'
  | 'RETRIEVAL_ERROR'
  | 'MODEL_ERROR'
  | 'RATE_LIMIT'
  | 'AUTH_ERROR'
  | 'SERVER_ERROR'
  | 'EMPTY_RESPONSE'
  | 'INSUFFICIENT_CREDITS'
  | 'GUEST_CREDITS_EXHAUSTED'
  | 'GUEST_ACCOUNT_LIMIT_REACHED';

export class SanctuaryError extends Error {
  constructor(
    public readonly code: SanctuaryErrorCode,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'SanctuaryError';
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const token = getApiAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (err: any) {
    throw new SanctuaryError('NETWORK_ERROR', 'Network connection failed. Please check your internet connection.');
  }

  if (!response.ok) {
    let errorCode: SanctuaryErrorCode = 'SERVER_ERROR';
    let errorMessage = `Request failed with status ${response.status}`;

    if (response.status === 402) errorCode = 'INSUFFICIENT_CREDITS';

    if (response.status === 504) {
      errorCode = 'TIMEOUT';
      errorMessage = 'The Sanctuary took too long to complete the reflection. Please try again.';
    } else if (response.status === 502 || response.status === 503) {
      errorCode = 'SERVER_ERROR';
      errorMessage = 'The Sanctuary server is momentarily unavailable. Please try again in a few moments.';
    } else if (response.status === 429) {
      errorCode = 'RATE_LIMIT';
      errorMessage = 'Too many reflections requested. Please pause a moment before speaking again.';
    } else if (response.status === 401 || response.status === 403) {
      errorCode = 'AUTH_ERROR';
      errorMessage = 'Authentication expired. Please sign in again.';
    }

    let errorDetails: Record<string, unknown> | undefined;
    try {
      const errorJson = await response.json();
      if (errorJson?.error?.message) {
        errorMessage = errorJson.error.message;
      }
      if (errorJson?.error?.code) {
        errorCode = errorJson.error.code as SanctuaryErrorCode;
      }
      if (errorJson?.error) errorDetails = errorJson.error;
    } catch {
      // Ignored if response is not json
    }
    throw new SanctuaryError(errorCode, errorMessage, errorDetails);
  }

  const json = await response.json();
  return json.data ?? json;
}

export async function streamChatMessage(
  conversationId: string,
  content: string,
  preferredName: string | undefined,
  onChunk: (chunk: StreamChunk) => void,
  onError: (error: SanctuaryError | Error) => void,
  onDone: () => void
): Promise<() => void> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/conversations/${conversationId}/messages`;

  const xhr = new XMLHttpRequest();
  xhr.open('POST', url, true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  xhr.setRequestHeader('Accept', 'text/event-stream, application/json');
  const streamToken = getApiAuthToken();
  if (streamToken) {
    xhr.setRequestHeader('Authorization', `Bearer ${streamToken}`);
  }

  // Allow cold starts and long model generations to complete.
  xhr.timeout = 120000;

  let seenBytes = 0;
  const decoder = new SseJsonDecoder();

  const dispatchChunks = (chunks: StreamChunk[]) => {
    for (const chunk of chunks) {
      if (chunk.type === 'error') {
        const code = (chunk.errorCode as SanctuaryErrorCode) || 'MODEL_ERROR';
        onError(new SanctuaryError(code, chunk.error || 'Krishna’s reflection could not be generated.', {
          requiredCredits: chunk.requiredCredits,
          remainingCredits: chunk.remainingCredits,
        }));
        return false;
      }
      onChunk(chunk);
    }
    return true;
  };

  const processIncomingText = () => {
    try {
      const responseText = xhr.responseText;
      if (!responseText || responseText.length <= seenBytes) return;

      const newText = responseText.substring(seenBytes);
      seenBytes = responseText.length;
      dispatchChunks(decoder.push(newText));
    } catch {
      // In some native runtimes, accessing responseText during early LOADING throws
    }
  };

  xhr.onprogress = () => {
    processIncomingText();
  };

  xhr.onreadystatechange = () => {
    // Read incrementally at state 3 (LOADING) and state 4 (DONE)
    if (xhr.readyState === 3 || xhr.readyState === 4) {
      processIncomingText();
    }
  };

  xhr.onload = () => {
    // Ensure all remaining bytes are processed
    processIncomingText();

    if (!dispatchChunks(decoder.finish())) return;

    if (xhr.status >= 200 && xhr.status < 300) {
      onDone();
    } else {
      let code: SanctuaryErrorCode = 'SERVER_ERROR';
      let msg = `Server error ${xhr.status}`;

      if (xhr.status === 504) {
        code = 'TIMEOUT';
        msg = 'The reflection timed out on the server. Please try sending your message again.';
      } else if (xhr.status === 502 || xhr.status === 503) {
        code = 'SERVER_ERROR';
        msg = 'The Sanctuary is currently processing requests. Please retry in a moment.';
      } else if (xhr.status === 429) {
        code = 'RATE_LIMIT';
        msg = 'Too many requests at this moment. Please pause a moment.';
      } else if (xhr.status === 401) {
        code = 'AUTH_ERROR';
        msg = 'Your session has expired. Please sign in again.';
      }

      try {
        const errData = JSON.parse(xhr.responseText);
        if (errData?.error?.message) msg = errData.error.message;
        if (errData?.error?.code) code = errData.error.code as SanctuaryErrorCode;
      } catch {}

      onError(new SanctuaryError(code, msg));
    }
  };

  xhr.ontimeout = () => {
    onError(new SanctuaryError('TIMEOUT', 'The server took too long to respond. Please try again.'));
  };

  xhr.onerror = () => {
    onError(new SanctuaryError('NETWORK_ERROR', 'Network connection interrupted. The Sanctuary is currently reconnecting...'));
  };

  xhr.send(JSON.stringify({ content, preferredName }));

  return () => {
    try {
      xhr.abort();
    } catch {}
  };
}
