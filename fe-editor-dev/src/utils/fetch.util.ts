export class FetchError extends Error {
  data?: any;
  status: number;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.data = data;
    this.status = status;
    this.name = 'FetchError';
  }
}

export const handleFetchResponse = <T>(response: Response): Promise<T> => {
  try {
    const contentType = response.headers.get('Content-Type') || '';

    if (contentType.includes('application/json')) {
      return response.json();
    }

    if (contentType.includes('text/plain')) {
      return response.text() as unknown as Promise<T>;
    }

    if (contentType.includes('application/octet-stream')) {
      return response.arrayBuffer() as unknown as Promise<T>;
    }

    if (contentType.includes('image/') || contentType.includes('application/pdf')) {
      return response.blob() as unknown as Promise<T>;
    }

    throw new FetchError(400, `Unsupported response type: ${contentType}`);
  } catch (error: any) {
    throw new FetchError(response.status, error?.message || 'Failed to fetch data', error);
  }
};

export const fetchRequest = async <T>(
  input: string | URL | globalThis.Request,
  init?: RequestInit,
): Promise<T> => {
  const response = await fetch(input, init);
  const data = await handleFetchResponse<T>(response);

  if (response.ok) {
    return data;
  }

  throw data;
};
