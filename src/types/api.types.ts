// Standard API success response
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ValidationErrorDetail {
  location?: string;
  path: string;
  message: string;
}

export interface ApiErrorDetail {
  code: string;
  details?: ValidationErrorDetail[] | unknown;
}

// Standard API error response matching identity-service
export interface ApiErrorResponse {
  success: false;
  message: string;
  error: ApiErrorDetail;
}
