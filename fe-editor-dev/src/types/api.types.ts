export interface ApiErrorDetail {
  property?: string;
  code: string;
  message: string;
}

export interface ApiError {
  timestamp: string;
  statusCode: number;
  error: string;
  errorCode?: string;
  message: string;
  details?: ApiErrorDetail[];
}

export interface OffsetPagination {
  limit: number;
  currentPage: number;
  nextPage?: number;
  previousPage?: number;
  totalRecords: number;
  totalPages: number;
}
