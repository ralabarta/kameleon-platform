import type { HttpMethod } from '@org/types';

import { ApiError } from './api-error';
import type { RetryConfig } from './retry';
import { withRetry } from './retry';

export interface FetchClientConfig {
  baseUrl: string;
  getToken?: () => string | Promise<string>;
  timeout?: number;
  retry?: RetryConfig;
  onUnauthorized?: () => void;
  defaultHeaders?: Record<string, string>;
}

export interface RequestConfig extends Omit<RequestInit, 'body' | 'method'> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  timeout?: number;
}

interface ErrorResponseBody {
  error?: string;
  code?: string;
  details?: unknown;
  requestId?: string;
}

export interface FetchClient {
  get<T>(path: string, config?: RequestConfig): Promise<T>;
  post<T>(path: string, body?: unknown, config?: RequestConfig): Promise<T>;
  put<T>(path: string, body?: unknown, config?: RequestConfig): Promise<T>;
  patch<T>(path: string, body?: unknown, config?: RequestConfig): Promise<T>;
  delete<T>(path: string, config?: RequestConfig): Promise<T>;
  request<T>(method: HttpMethod, path: string, config?: RequestConfig): Promise<T>;
}

/**
 * Crea un cliente HTTP configurado para la plataforma.
 */
export function createFetchClient(config: FetchClientConfig): FetchClient {
  const {
    baseUrl,
    getToken,
    timeout = 30000,
    retry,
    onUnauthorized,
    defaultHeaders = {},
  } = config;

  async function request<T>(
    method: HttpMethod,
    path: string,
    requestConfig: RequestConfig = {}
  ): Promise<T> {
    const { body, params, timeout: reqTimeout, headers: reqHeaders, ...init } = requestConfig;

    // Construir URL con query params
    let url = `${baseUrl}${path}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value != null) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    // Construir headers
    const headers = new Headers({
      'Content-Type': 'application/json',
      ...defaultHeaders,
      ...reqHeaders,
    });

    if (getToken) {
      try {
        const token = await getToken();
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }
      } catch {
        // Si falla obtener el token, continuar sin él
      }
    }

    // Configurar AbortController para timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), reqTimeout ?? timeout);

    const execute = async (): Promise<T> => {
      try {
        const response = await fetch(url, {
          ...init,
          method,
          headers,
          body: body != null ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Manejar errores HTTP
        if (!response.ok) {
          let errorBody: ErrorResponseBody = {};
          try {
            errorBody = (await response.json()) as ErrorResponseBody;
          } catch {
            // Si no hay JSON, usar defaults
          }

          if (response.status === 401 && onUnauthorized) {
            onUnauthorized();
          }

          throw new ApiError(
            response.status as 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500 | 502 | 503,
            errorBody.code ?? 'UNKNOWN_ERROR',
            errorBody.error ?? response.statusText,
            errorBody.details,
            errorBody.requestId
          );
        }

        // Manejar respuesta vacía (204 No Content)
        if (response.status === 204) {
          return undefined as T;
        }

        return (await response.json()) as T;
      } catch (error) {
        clearTimeout(timeoutId);

        if (error instanceof ApiError) {
          throw error;
        }

        if (error instanceof Error) {
          if (error.name === 'AbortError') {
            throw new ApiError(0, 'TIMEOUT', 'Request timeout');
          }
          throw new ApiError(0, 'NETWORK_ERROR', error.message);
        }

        throw new ApiError(0, 'UNKNOWN_ERROR', 'An unknown error occurred');
      }
    };

    // Ejecutar con o sin reintentos
    if (retry) {
      return withRetry(execute, retry);
    }

    return execute();
  }

  return {
    get: <T>(path: string, config?: RequestConfig) => request<T>('GET', path, config),
    post: <T>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>('POST', path, { ...config, body }),
    put: <T>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>('PUT', path, { ...config, body }),
    patch: <T>(path: string, body?: unknown, config?: RequestConfig) =>
      request<T>('PATCH', path, { ...config, body }),
    delete: <T>(path: string, config?: RequestConfig) => request<T>('DELETE', path, config),
    request,
  };
}
