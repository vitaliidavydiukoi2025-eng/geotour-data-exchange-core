import Constants from 'expo-constants';
import { Platform } from 'react-native';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  nickname: string | null;
  role: 'tourist' | 'guide' | 'admin' | 'governance_admin';
  privacy_policy_accepted: boolean;
  geolocation_consent: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface DeleteResultResponse {
  status: string;
  message: string;
  deleted_counts: Record<string, number>;
}

export interface PublicTour {
  id: string;
  title: string;
  description: string;
  category: string;
  language: string;
  city: string;
  duration_hours: number;
  max_group_size: number;
  price: number;
  currency: string;
  rating: number;
  reviews_count: number;
  image_url: string | null;
  approx_area_name: string;
  approx_lat: number;
  approx_lon: number;
  distance_km: number | null;
  guide_name: string | null;
  privacy_notice: string;
}

export interface TourSearchResponse {
  meta: {
    total_found: number;
    applied_radius_km: number | null;
    fallback_city: string | null;
    query_execution_time_ms: number;
    nearby_in_25km: number | null;
  };
  tours: PublicTour[];
}

export interface BookingCreated {
  id: string;
  tour_id: string;
  tourist_id: string;
  status: string;
  participants_count: number;
  created_at: string;
}

export interface BookingRestrictedDetails {
  booking_id: string;
  tour_id: string;
  tour_title: string;
  status: string;
  participants_count: number;
  exact_address: string;
  exact_lat: number;
  exact_lon: number;
  guide_name: string;
  guide_phone: string | null;
  instructions: string | null;
}

export interface ConsentTokenResponse {
  consent_token: string;
  consent_type: string;
  policy_version: string;
  is_granted: boolean;
  granted_at: string | null;
  revoked_at: string | null;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, '');
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })
      .manifest2?.extra?.expoClient?.hostUri;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8000`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }
  return 'http://localhost:8000';
}

function extractErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') {
    return fallback;
  }
  const obj = body as { detail?: unknown; message?: unknown };
  if (typeof obj.message === 'string') {
    return obj.message;
  }
  if (typeof obj.detail === 'string') {
    return obj.detail;
  }
  if (Array.isArray(obj.detail) && obj.detail.length > 0) {
    const first = obj.detail[0] as { msg?: string };
    if (first?.msg) {
      return first.msg.replace(/^Value error,\s*/i, '');
    }
  }
  return fallback;
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    body?: Record<string, unknown>;
  } = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      `Не вдалося підключитися до сервера (${baseUrl}). Перевірте, чи запущено бекенд.`,
      0,
    );
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(json, `Помилка сервера (${response.status})`),
      response.status,
    );
  }

  return json as T;
}

// Auth & Profile
export async function registerUser(payload: {
  email: string;
  password: string;
  full_name?: string;
  role?: 'tourist' | 'guide';
  privacy_policy_accepted: boolean;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/api/v1/auth/register', { method: 'POST', body: payload });
}

export async function loginUser(payload: {
  email: string;
  password: string;
  privacy_policy_accepted: boolean;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/api/v1/auth/login', { method: 'POST', body: payload });
}

export async function fetchCurrentUser(token: string): Promise<AuthUser> {
  return request<AuthUser>('/api/v1/auth/me', { method: 'GET', token });
}

export async function updateUserProfile(
  token: string,
  payload: { full_name?: string; nickname?: string; role?: 'tourist' | 'guide' },
): Promise<AuthUser> {
  return request<AuthUser>('/api/v1/auth/me', { method: 'PATCH', token, body: payload });
}

export async function updateUserConsent(
  token: string,
  consent_type: 'GEOLOCATION' | 'MARKETING' | 'DATA_PROCESSING',
  is_granted: boolean,
): Promise<AuthUser> {
  return request<AuthUser>('/api/v1/auth/me/consent', {
    method: 'POST',
    token,
    body: { consent_type, is_granted },
  });
}

export async function deleteAllUserData(token: string): Promise<DeleteResultResponse> {
  return request<DeleteResultResponse>('/api/v1/auth/me/data', { method: 'DELETE', token });
}

export async function deleteUserAccount(token: string): Promise<DeleteResultResponse> {
  return request<DeleteResultResponse>('/api/v1/auth/me', { method: 'DELETE', token });
}

// Consent Tokens & Data Exchange
export async function grantGeoConsent(token?: string | null): Promise<ConsentTokenResponse> {
  return request<ConsentTokenResponse>('/api/v1/consent/grant', {
    method: 'POST',
    token,
    body: { consent_type: 'GEOLOCATION', policy_version: 'v1.0' },
  });
}

export async function revokeGeoConsent(
  consentToken?: string | null,
  token?: string | null,
): Promise<{ status: string; revoked_count: number }> {
  return request<{ status: string; revoked_count: number }>('/api/v1/consent/revoke', {
    method: 'POST',
    token,
    body: { consent_token: consentToken ?? null },
  });
}

export async function searchTours(
  payload: {
    user_location: { latitude: number; longitude: number } | null;
    radius_km?: number;
    consent: { is_granted: boolean; consent_token?: string | null; policy_version?: string };
    fallback_city?: string | null;
    filters?: { category?: string | null; max_price?: number | null };
  },
  token?: string | null,
): Promise<TourSearchResponse> {
  return request<TourSearchResponse>('/api/v1/tours/search', {
    method: 'POST',
    token,
    body: payload as unknown as Record<string, unknown>,
  });
}

export async function fetchTourPublic(tourId: string): Promise<PublicTour> {
  return request<PublicTour>(`/api/v1/tours/${encodeURIComponent(tourId)}`);
}

export async function createTour(
  payload: {
    title: string;
    description: string;
    category: string;
    city: string;
    duration_hours: number;
    max_group_size?: number;
    price: number;
    approx_area_name: string;
    approx_lat: number;
    approx_lon: number;
    exact_address: string;
    exact_lat: number;
    exact_lon: number;
    instructions?: string;
  },
  token: string,
): Promise<PublicTour> {
  return request<PublicTour>('/api/v1/tours', {
    method: 'POST',
    token,
    body: payload as unknown as Record<string, unknown>,
  });
}

export async function createBooking(
  tourId: string,
  participantsCount: number,
  token: string,
): Promise<BookingCreated> {
  return request<BookingCreated>('/api/v1/bookings', {
    method: 'POST',
    token,
    body: { tour_id: tourId, participants_count: participantsCount },
  });
}

export interface MyBookingItem {
  booking_id: string;
  tour_id: string;
  tour_title: string;
  image_url: string | null;
  approx_area_name: string;
  city: string;
  guide_name: string;
  price: number;
  currency: string;
  participants_count: number;
  status: string;
  created_at: string;
}

export interface MyTripsResponse {
  bookings: MyBookingItem[];
  created_tours: PublicTour[];
}

export async function fetchMyTrips(token: string): Promise<MyTripsResponse> {
  return request<MyTripsResponse>('/api/v1/bookings/me', {
    method: 'GET',
    token,
  });
}

export async function fetchBookingDetails(
  bookingId: string,
  token: string,
): Promise<BookingRestrictedDetails> {
  return request<BookingRestrictedDetails>(
    `/api/v1/bookings/${encodeURIComponent(bookingId)}/details`,
    { method: 'GET', token },
  );
}
