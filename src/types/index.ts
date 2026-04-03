// 用户类型
export interface User {
  userId: string;
  tenantId: string;
  name?: string;
  email?: string;
  codes: string[];
  roles?: string[];
  createdAt?: number;
  updatedAt?: number;
}

// 租户类型
export interface Tenant {
  tenantId: string;
  name: string;
  description?: string;
  userCount?: number;
  createdAt?: number;
}

// Policy 类型
export interface Policy {
  policyId: string;
  name: string;
  description?: string;
  effect: 'allow' | 'deny';
  statements: PolicyStatement[];
  tenantId?: string;
  version?: number;
  enabled?: boolean;
  published?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface PolicyStatement {
  sid?: string;
  effect: 'allow' | 'deny';
  actions: string[];
  resources: string[];
  condition?: PolicyCondition;
}

export interface PolicyCondition {
  type: 'and' | 'or';
  conditions: Record<string, string>;
}

// Code 类型
export interface Code {
  codeId: string;
  name: string;
  description?: string;
  tenantId?: string;
  policyIds: string[];
  createdAt?: number;
}

// API 类型
export interface Api {
  apiId: string;
  serviceName: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description?: string;
  policyIds?: string[];
}

// 审计日志类型
export interface AuditLog {
  id: string;
  userId: string;
  tenantId: string;
  path: string;
  method: string;
  result: 'allow' | 'deny';
  matchedPolicy?: string;
  reason?: string;
  ip?: string;
  timestamp: number;
}

// 权限请求/响应
export interface AuthRequest {
  userId: string;
  tenantId: string;
  action: string;
  resource: string;
  codes?: string[];
  context?: Record<string, any>;
}

export interface AuthResponse {
  allowed: boolean;
  message: string;
  matchedPolicy?: string;
  evaluatedAt?: number;
}

// 调试结果
export interface DebugResult {
  request: AuthRequest;
  matchedPolicies: Policy[];
  evaluationSteps: EvaluationStep[];
  finalResult: 'allow' | 'deny';
  reason: string;
}

export interface EvaluationStep {
  step: number;
  policyId: string;
  statementId?: string;
  actionMatched: boolean;
  resourceMatched: boolean;
  conditionMatched?: boolean;
  effect: 'allow' | 'deny';
}

// Dashboard 统计
export interface DashboardStats {
  userCount: number;
  policyCount: number;
  apiCount: number;
  qps: number;
  deniedCount: number;
  allowedCount: number;
}

export interface TrendData {
  time: string;
  allowed: number;
  denied: number;
  total: number;
}

// 分页参数
export interface PaginationParams {
  page: number;
  pageSize: number;
  total?: number;
}

// API 响应结构
export interface ApiResponse<T> {
  code: number;
  data: T;
  message?: string;
}

// 服务监控类型
export interface ServiceInfo {
  serviceName: string;
  endpoints: number;
  registeredAt: number;
}

export interface ServiceHeartbeat {
  serviceName: string;
  timestamp: number;
  status: string;
  host: string;
  hostname: string;
  additional?: Record<string, any>;
}

export interface ServiceMetrics {
  totalRequests: number;
  totalErrors: number;
  timestamp: number;
}

export interface ServiceEndpoint {
  method: string;
  path: string;
  controller: string;
  operation: string;
}
