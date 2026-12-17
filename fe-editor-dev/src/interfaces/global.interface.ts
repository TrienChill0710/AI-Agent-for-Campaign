export interface Session {
  id?: number;
  token: string;
  email?: string;
  last_name?: string;
  first_name?: string;
  email_verified_at?: string;
}

export interface IErrorNextPageParams {
  reset: () => void;
  error: Error & { digest?: string };
}

export type AnyFunction<T = any> = (...args: Array<any>) => T;
export type AnyFunctionAsync<T = any> = (...args: Array<any>) => Promise<T>;

export interface GenerateMetadataParams {
  searchParams: { [key: string]: string | string[] | undefined };
}

export type OnInterceptorsRequest = (request: Request) => Promise<Request>;

export type OnInterceptorsResponse = (response: Response, request: Request) => Promise<Response>;

export interface I18nParamsRouter {
  children?: React.ReactNode;
  params: { [key: string]: string };
  searchParams: { [key: string]: string | string[] | undefined };
}
