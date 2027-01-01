import type { LoginResponseData } from '../../features/auth/types/auth.types';
import axios from 'axios';
import { AXIOS_CONFIG, HTTP_HEADERS } from './constants/axios.constants';
import {
    requestErrorInterceptor,
    requestInterceptor,
} from './interceptors/request.interceptor';
import { setupResponseInterceptor } from './interceptors/response.interceptor';

let authFailureHandler: (() => void) | null = null;
let tokenRefreshedHandler: ((session: LoginResponseData) => void) | null = null;

export function registerAuthFailureHandler(handler: () => void): void {
    authFailureHandler = handler;
}

export function registerTokenRefreshedHandler(
    handler: (session: LoginResponseData) => void,
): void {
    tokenRefreshedHandler = handler;
}

export function notifyAuthFailure(): void {
    authFailureHandler?.();
}

export function notifyTokenRefreshed(session: LoginResponseData): void {
    tokenRefreshedHandler?.(session);
}

const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,

    timeout: AXIOS_CONFIG.TIMEOUT_MS,

    headers: {
        [HTTP_HEADERS.CONTENT_TYPE_KEY]: HTTP_HEADERS.APPLICATION_JSON,
        [HTTP_HEADERS.ACCEPT_KEY]: HTTP_HEADERS.APPLICATION_JSON,
    },

    withCredentials: true,
});

axiosInstance.interceptors.request.use(requestInterceptor, requestErrorInterceptor);
setupResponseInterceptor(axiosInstance, {
    onAuthFailure: () => {
        authFailureHandler?.();
    },
    onTokenRefreshed: (session) => {
        tokenRefreshedHandler?.(session);
    },
});

export default axiosInstance;
