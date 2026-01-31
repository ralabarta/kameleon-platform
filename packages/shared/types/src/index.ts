// ============================================
// @org/types - Tipos compartidos
// ============================================

// === Identificadores ===
export type UserId = string;
export type EntityId = string;
export type TenantId = string;

// === Usuario ===
export interface UserSummary {
  id: UserId;
  email: string;
  name?: string;
  avatarUrl?: string;
}

export interface AuthClaims {
  sub: UserId;
  email: string;
  roles: string[];
  orgId?: TenantId;
  permissions?: string[];
  exp?: number;
  iat?: number;
}

// === Request Context ===
export interface RequestContext {
  requestId: string;
  userId?: UserId;
  tenantId?: TenantId;
  roles?: string[];
}

// === Error Response ===
export interface ErrorResponse {
  error: string;
  code: string;
  details?: unknown;
  requestId?: string;
  timestamp?: string;
}

export interface ValidationErrorDetail {
  path: string;
  message: string;
  code?: string;
}

export interface ValidationErrorResponse extends ErrorResponse {
  code: 'VALIDATION_ERROR';
  details: ValidationErrorDetail[];
}

// === Paginación ===
export interface PaginationParams {
  page?: number;
  pageSize?: number;
  cursor?: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  nextCursor?: string;
  prevCursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

// === Timestamps ===
export interface Timestamps {
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface SoftDelete {
  deletedAt?: Date | string | null;
}

export interface Auditable extends Timestamps {
  createdById?: UserId;
  updatedById?: UserId;
}

// === Sorting ===
export type SortOrder = 'asc' | 'desc';

export interface SortParams {
  sortBy?: string;
  sortOrder?: SortOrder;
}

// === Filtros base ===
export interface BaseFilters extends PaginationParams, SortParams {
  search?: string;
}

// === Result Pattern ===
export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

// === Utility Types ===
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// === HTTP ===
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type HttpStatusCode =
  | 200
  | 201
  | 204
  | 400
  | 401
  | 403
  | 404
  | 409
  | 422
  | 429
  | 500
  | 502
  | 503;
