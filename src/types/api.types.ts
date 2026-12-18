// Standard API success response
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// Standard API error response
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}