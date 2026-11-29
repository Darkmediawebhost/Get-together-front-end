export type Role = 'superadmin' | 'admin' | 'scanner';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';
export type BadgeLayout = 'native' | 'a4-1' | 'a4-4' | 'a4-6';

export interface FieldError {
  field: string;
  message: string;
}

export interface EventInfo {
  eventName: string;
  eventDate: string;
  capacity: number;
  registrationOpen: boolean;
  registeredCount: number;
  remainingCapacity: number;
  badgeConfig: {
    showMobile: boolean;
    showCompany: boolean;
    showLocation: boolean;
  };
}

export interface Pass {
  fullName: string;
  registrationId: string;
  qrCodeDataUrl: string;
  accessKey?: string;
}

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string | null;
}

export interface Stats {
  total: number;
  today: number;
  approved: number;
  pending: number;
  rejected: number;
  checkedIn: number;
  printed: number;
  notPrinted: number;
  capacity: number;
  registeredCount: number;
  remainingCapacity: number;
  registrationOpen: boolean;
}

export interface Participant {
  id: string;
  registrationId: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  company: string;
  location: string;
  photoUrl: string;
  registrationStatus: RegistrationStatus;
  badgeGenerated: boolean;
  checkedIn: boolean;
  checkInDate: string | null;
  checkedInBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ParticipantPage {
  items: Participant[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CheckInPerson {
  id: string;
  registrationId: string;
  fullName: string;
  company: string;
  location: string;
  mobileNumber: string;
  photoUrl: string;
  registrationStatus: string;
  checkedIn: boolean;
  checkInDate: string | null;
}

export interface BadgeJob {
  id: string;
  status: string;
  mode: string;
  layout: string;
  total: number;
  processed: number;
  progress: number;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details: FieldError[];

  constructor(status: number, code: string, message: string, details: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = Array.isArray(details)
      ? details.flatMap((item) => {
          if (!item || typeof item !== 'object') return [];
          const field = 'field' in item ? String(item.field) : '';
          const text = 'message' in item ? String(item.message) : '';
          return text ? [{ field, message: text }] : [];
        })
      : [];
  }
}

const apiBase = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

function apiPath(path: string): string {
  if (!apiBase || /^https?:\/\//i.test(path)) return path;
  return `${apiBase}${path.startsWith('/') ? path : `/${path}`}`;
}

async function parseBody(response: Response): Promise<{ success?: boolean; data?: unknown; error?: { code?: string; message?: string; details?: unknown } } | null> {
  const type = response.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) return null;
  return response.json();
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiPath(path), { credentials: 'include', ...init });
  const body = await parseBody(response);
  if (!response.ok || body?.success === false) {
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'REQUEST_FAILED',
      body?.error?.message ?? 'Something went wrong.',
      body?.error?.details,
    );
  }
  return body?.data as T;
}

export function jsonRequest(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export async function fetchFile(path: string): Promise<Blob> {
  const response = await fetch(apiPath(path), { credentials: 'include' });
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || type.includes('application/json')) {
    const body = await parseBody(response);
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'REQUEST_FAILED',
      body?.error?.message ?? 'The file could not be downloaded.',
      body?.error?.details,
    );
  }
  return response.blob();
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function printBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const frame = document.createElement('iframe');
  frame.title = 'Badge print';
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  frame.src = url;
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  };
  document.body.appendChild(frame);
  window.setTimeout(() => {
    frame.remove();
    URL.revokeObjectURL(url);
  }, 60_000);
}

export async function downloadFile(path: string, filename: string): Promise<void> {
  saveBlob(await fetchFile(path), filename);
}

export function formatWhen(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
}

export function formatDay(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
}

export function fieldMessage(error: unknown, field: string): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  return error.details.find((item) => item.field === field)?.message;
}

export function errorText(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
