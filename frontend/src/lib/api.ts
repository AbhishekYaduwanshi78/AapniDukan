import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
class ApiClient {
  private client: AxiosInstance;
  private refreshFlight: Promise<unknown> | null = null;
  constructor() {
    this.client = axios.create({baseURL: API_URL + '/api', headers:{'Content-Type':'application/json'}, withCredentials: true});
    this.client.interceptors.response.use(response => response, async (error: AxiosError) => {
      const original = error.config as (InternalAxiosRequestConfig & {_retry?:boolean}) | undefined;
      const noRetry = ['/auth/login','/auth/register','/auth/logout','/auth/refresh','/auth/forgot-password','/auth/verify-otp','/auth/reset-password','/auth/send-otp'];
      if (!original || original._retry || error.response?.status !== 401 || noRetry.some(path=>original.url===path)) return Promise.reject(error);
      original._retry=true;
      if (!this.refreshFlight) {
        this.refreshFlight=axios.post(API_URL+'/api/auth/refresh', {}, {withCredentials:true}).finally(()=>{this.refreshFlight=null;});
      }
      try { await this.refreshFlight; return this.client(original); }
      catch { return Promise.reject(error); }
    });
  }
  get<T=any>(url:string,params?:any){return this.client.get<T>(url,{params});}
  post<T=any>(url:string,data?:any){return this.client.post<T>(url,data);}
  put<T=any>(url:string,data?:any){return this.client.put<T>(url,data);}
  patch<T=any>(url:string,data?:any){return this.client.patch<T>(url,data);}
  delete<T=any>(url:string){return this.client.delete<T>(url);}
}
export const api = new ApiClient();

export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

export const formatDate = (date: string | Date): string => {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
};

export const formatDateTime = (date: string | Date): string => {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
};

export const truncate = (str: string, length: number): string => {
  if (str.length <= length) return str;
  return str.slice(0, length).trim() + '...';
};

export const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};