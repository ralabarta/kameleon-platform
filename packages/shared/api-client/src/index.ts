// Stub for @org/api-client
export interface ApiClientConfig {
  baseUrl?: string;
  headers?: Record<string, string>;
  interceptors?: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    request?: (config: any) => any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    response?: (response: any) => any;
  };
}

export class ApiClient {
  constructor(_config?: ApiClientConfig) {}
  async get<T>(_url: string): Promise<T> { throw new Error('Not implemented'); }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async post<T>(_url: string, _data?: any): Promise<T> { throw new Error('Not implemented'); }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async patch<T>(_url: string, _data?: any): Promise<T> { throw new Error('Not implemented'); }
  async delete<T>(_url: string): Promise<T> { throw new Error('Not implemented'); }
}
