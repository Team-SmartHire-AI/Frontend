// Standard API success response
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiValidationDetail {
  location?: string;
  path?: string;
  message: string;
}

export type ValidationErrorDetail = ApiValidationDetail;

export interface ApiErrorDetail {
  code: string;
  details?: ApiValidationDetail[];
}

// Standard API error response matching identity-service
export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: ApiErrorDetail;
  errors?: Record<string, string[]>;
}
