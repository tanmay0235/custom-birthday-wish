import type {
  ApiEnvelope,
  ApiErrorCode,
  CountdownStatus,
  CreateWishData,
  CreateWishPayload,
  InitSessionData,
  ProgressData,
  PublicRiddle,
  SubmittedAnswer,
  UpdateProgressPayload,
  VerifyAnswersData,
} from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: ApiErrorCode;

  constructor(statusCode: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the sanctuary server. Check that the backend is running.',
    );
  }

  let parsed: ApiEnvelope<T> | null = null;
  try {
    parsed = (await response.json()) as ApiEnvelope<T>;
  } catch {
    parsed = null;
  }

  if (!response.ok || !parsed || !parsed.ok) {
    const code: ApiErrorCode =
      parsed && !parsed.ok ? parsed.error.code : 'INTERNAL_ERROR';
    const message =
      parsed && !parsed.ok
        ? parsed.error.message
        : `Request failed with status ${response.status}`;
    throw new ApiError(response.status, code, message);
  }

  return parsed.data;
}

export async function fetchCountdownStatus(): Promise<CountdownStatus> {
  return requestJson<CountdownStatus>('/api/status', { method: 'GET' });
}

export async function fetchQuestions(): Promise<readonly PublicRiddle[]> {
  const data = await requestJson<{ readonly questions: readonly PublicRiddle[] }>(
    '/api/questions',
    { method: 'GET' },
  );
  return data.questions;
}

export async function createSession(): Promise<InitSessionData> {
  return requestJson<InitSessionData>('/api/session', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function verifyAnswers(
  answers: readonly SubmittedAnswer[],
  sessionToken?: string | null,
): Promise<VerifyAnswersData> {
  return requestJson<VerifyAnswersData>('/api/verify-answers', {
    method: 'POST',
    headers: sessionToken
      ? {
          Authorization: `Bearer ${sessionToken}`,
        }
      : undefined,
    body: JSON.stringify({ answers }),
  });
}

export async function updateProgress(
  sessionToken: string,
  payload: UpdateProgressPayload,
): Promise<ProgressData> {
  return requestJson<ProgressData>('/api/progress', {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify(payload),
  });
}

export async function createWish(
  sessionToken: string,
  payload: CreateWishPayload = {},
): Promise<CreateWishData> {
  return requestJson<CreateWishData>('/api/wishes', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sessionToken}`,
    },
    body: JSON.stringify(payload),
  });
}
