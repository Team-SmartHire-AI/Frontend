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

// Standard API error response
export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: {
    code: string;
    details?: ApiValidationDetail[];
  };
  errors?: Record<string, string[]>;
}
