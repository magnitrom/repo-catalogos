import { HttpHeader, MediaType } from '@/common/constants';
import { HttpMethod, HttpStatus } from '@/common/enums';
import { ApiError, NetworkError } from '../domain/api-error';
import type { ApiErrorBody } from '../domain/api-error';

interface HttpClientOptions {
  baseUrl: string;
  refreshPath: string;
  /** Se llama cuando un 401 no se pudo resolver con un refresh: la sesión terminó. */
  onSessionExpired: () => void;
}

interface RequestOptions {
  body?: unknown;
  /** Login, refresh y logout no intentan renovar la sesión ante un 401. */
  skipRefresh?: boolean;
}

/**
 * Único punto del Front que llama a `fetch` (gobernanza 8). Envía las cookies httpOnly de la API
 * (`credentials: 'include'`), traduce el formato de error y, ante un 401, hace **un solo** refresh
 * en vuelo y reintenta una vez la petición original (contrato, sección 2).
 */
export class HttpClient {
  private refreshing: Promise<void> | null = null;

  constructor(private readonly options: HttpClientOptions) {}

  get<T>(path: string): Promise<T> {
    return this.request<T>(HttpMethod.Get, path);
  }

  post<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(HttpMethod.Post, path, options);
  }

  put<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(HttpMethod.Put, path, { body });
  }

  patch<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(HttpMethod.Patch, path, { body });
  }

  delete<T = void>(path: string): Promise<T> {
    return this.request<T>(HttpMethod.Delete, path);
  }

  private async request<T>(
    method: HttpMethod,
    path: string,
    options: RequestOptions = {},
    retried = false,
  ): Promise<T> {
    const response = await this.send(method, path, options.body);
    const unauthorized = response.status === HttpStatus.Unauthorized && !options.skipRefresh;

    // Se reintenta aunque el refresh responda 401: otra pestaña pudo renovar la sesión al mismo
    // tiempo y las cookies ya son las nuevas. Solo un segundo 401 cierra la sesión (contrato, 2).
    if (unauthorized && !retried) {
      await this.refresh();
      return this.request<T>(method, path, options, true);
    }
    if (unauthorized) this.options.onSessionExpired();
    if (!response.ok) throw new ApiError(await readError(response));
    if (response.status === HttpStatus.NoContent) return undefined as T;
    return (await response.json()) as T;
  }

  private async send(method: HttpMethod, path: string, body?: unknown): Promise<Response> {
    // Un `FormData` (subida de archivos) va tal cual: el navegador fija el `Content-Type` con su
    // separador de partes. Cualquier otro cuerpo viaja como JSON.
    const multipart = body instanceof FormData;
    try {
      return await fetch(`${this.options.baseUrl}${path}`, {
        method,
        credentials: 'include',
        headers:
          body === undefined || multipart
            ? undefined
            : { [HttpHeader.ContentType]: MediaType.Json },
        body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      });
    } catch (cause) {
      throw new NetworkError(cause);
    }
  }

  /**
   * Varias peticiones con 401 a la vez comparten el mismo refresh (el token rota en cada uso). El
   * resultado no decide nada: lo decide el reintento de la petición original.
   */
  private refresh(): Promise<void> {
    this.refreshing ??= this.send(HttpMethod.Post, this.options.refreshPath)
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        this.refreshing = null;
      });
    return this.refreshing;
  }
}

async function readError(response: Response): Promise<ApiErrorBody> {
  try {
    return (await response.json()) as ApiErrorBody;
  } catch {
    return {
      statusCode: response.status,
      error: response.statusText,
      message: response.statusText,
      requestId: '',
    };
  }
}
