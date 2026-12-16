import axios from 'axios';
import {
    requestErrorInterceptor,
    requestInterceptor,
} from './interceptors/request.interceptor';
import { setupResponseInterceptor } from './interceptors/response.interceptor';

const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,

    timeout: 15000,

    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },

    withCredentials: true,
});

axiosInstance.interceptors.request.use(requestInterceptor, requestErrorInterceptor);
setupResponseInterceptor(axiosInstance, {
    //   onAuthFailure: () => {
    // e.g. store.dispatch(clearAuth()) or redirect to /login
    //   },
});
export default axiosInstance;