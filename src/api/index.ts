import { request } from './axios';
import type { User, Policy, Code, Api, AuditLog, AuthRequest, AuthResponse, DebugResult, DashboardStats, TrendData, ServiceInfo, ServiceHeartbeat, ServiceMetrics } from '../types';

// Read from environment variable, default to mock mode
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

interface ListResponse<T> {
  list: T[];
  total: number;
}

type ApiResult<T> = { code: number; data: T };

// ============ Mock 数据 ============
export const mockUsers: User[] = [
  { userId: 'user001', tenantId: 'tenant001', name: '张三', email: 'zhangsan@starbucks.com', codes: ['admin', 'order:read', 'order:write'], createdAt: Date.now() - 86400000 * 30 },
  { userId: 'user002', tenantId: 'tenant001', name: '李四', email: 'lisi@starbucks.com', codes: ['order:read', 'order:export'], createdAt: Date.now() - 86400000 * 20 },
  { userId: 'user003', tenantId: 'tenant001', name: '王五', email: 'wangwu@starbucks.com', codes: ['warehouse:write'], createdAt: Date.now() - 86400000 * 15 },
  { userId: 'user004', tenantId: 'tenant001', name: '赵六', email: 'zhaoliu@starbucks.com', codes: ['finance:read'], createdAt: Date.now() - 86400000 * 10 },
  { userId: 'user005', tenantId: 'tenant002', name: '钱七', email: 'qianqi@company.com', codes: ['admin'], createdAt: Date.now() - 86400000 * 5 },
];

export const mockPolicies: Policy[] = [
  {
    policyId: 'policy001',
    name: '管理员全权策略',
    effect: 'allow',
    statements: [
      { sid: 'admin-full', effect: 'allow', actions: ['*'], resources: ['/api/**'] }
    ],
    tenantId: 'tenant001',
    published: true,
    enabled: true,
    createdAt: Date.now() - 86400000 * 60,
  },
  {
    policyId: 'policy002',
    name: '运营订单只读',
    effect: 'allow',
    statements: [
      { sid: 'ops-read', effect: 'allow', actions: ['GET'], resources: ['/api/order/**'] }
    ],
    tenantId: 'tenant001',
    published: true,
    enabled: true,
    createdAt: Date.now() - 86400000 * 50,
  },
  {
    policyId: 'policy003',
    name: '禁止删除财务订单',
    effect: 'deny',
    statements: [
      { sid: 'deny-finance-delete', effect: 'deny', actions: ['DELETE'], resources: ['/api/order/financial/**'] }
    ],
    tenantId: 'tenant001',
    published: true,
    enabled: true,
    createdAt: Date.now() - 86400000 * 40,
  },
  {
    policyId: 'policy004',
    name: '仓库更新状态',
    effect: 'allow',
    statements: [
      { sid: 'warehouse-update', effect: 'allow', actions: ['PUT', 'PATCH'], resources: ['/api/order/*/status'] }
    ],
    tenantId: 'tenant001',
    published: true,
    enabled: true,
    createdAt: Date.now() - 86400000 * 30,
  },
  {
    policyId: 'policy005',
    name: '订单导出',
    effect: 'allow',
    statements: [
      { sid: 'order-export', effect: 'allow', actions: ['POST'], resources: ['/api/order/export'] }
    ],
    tenantId: 'tenant001',
    published: true,
    enabled: true,
    createdAt: Date.now() - 86400000 * 20,
  },
];

const mockCodes: Code[] = [
  { codeId: 'admin', name: '管理员', description: '系统管理员权限', policyIds: ['policy001'], createdAt: Date.now() - 86400000 * 90 },
  { codeId: 'order:read', name: '订单读取', description: '查看订单', policyIds: ['policy002'], createdAt: Date.now() - 86400000 * 80 },
  { codeId: 'order:write', name: '订单写入', description: '创建和修改订单', policyIds: ['policy002', 'policy004'], createdAt: Date.now() - 86400000 * 70 },
  { codeId: 'order:export', name: '订单导出', description: '导出订单数据', policyIds: ['policy005'], createdAt: Date.now() - 86400000 * 60 },
  { codeId: 'warehouse:write', name: '仓库写入', description: '仓库管理权限', policyIds: ['policy004'], createdAt: Date.now() - 86400000 * 50 },
  { codeId: 'finance:read', name: '财务读取', description: '财务数据查看', policyIds: ['policy002'], createdAt: Date.now() - 86400000 * 40 },
];

const mockApis: Api[] = [
  { apiId: 'api001', serviceName: 'order-service', method: 'GET', path: '/api/order/list', description: '订单列表', policyIds: ['policy002'] },
  { apiId: 'api002', serviceName: 'order-service', method: 'GET', path: '/api/order/:id', description: '订单详情', policyIds: ['policy002'] },
  { apiId: 'api003', serviceName: 'order-service', method: 'POST', path: '/api/order', description: '创建订单', policyIds: ['policy002', 'policy004'] },
  { apiId: 'api004', serviceName: 'order-service', method: 'DELETE', path: '/api/order/:id', description: '删除订单', policyIds: ['policy001'] },
  { apiId: 'api005', serviceName: 'order-service', method: 'DELETE', path: '/api/order/financial/:id', description: '删除财务订单', policyIds: ['policy003'] },
  { apiId: 'api006', serviceName: 'order-service', method: 'PUT', path: '/api/order/:id/status', description: '更新订单状态', policyIds: ['policy004'] },
  { apiId: 'api007', serviceName: 'order-service', method: 'POST', path: '/api/order/export', description: '导出订单', policyIds: ['policy005'] },
];

const mockAuditLogs: AuditLog[] = Array.from({ length: 50 }, (_, i) => ({
  id: `log${i + 1}`,
  userId: mockUsers[i % 5].userId,
  tenantId: 'tenant001',
  path: mockApis[i % 7].path,
  method: mockApis[i % 7].method,
  result: Math.random() > 0.15 ? 'allow' : 'deny',
  matchedPolicy: Math.random() > 0.15 ? mockPolicies[i % 5].policyId : undefined,
  reason: Math.random() > 0.15 ? 'Matched policy' : 'No matching policy',
  ip: `192.168.1.${100 + i % 50}`,
  timestamp: Date.now() - i * 60000,
}));

// ============ API 函数 ============

// 用户管理
export const userApi = {
  list: async (params?: { page?: number; pageSize?: number; keyword?: string }) => {
    if (USE_MOCK) {
      const { page = 1, pageSize = 10, keyword = '' } = params || {};
      let filtered = mockUsers;
      if (keyword) {
        filtered = mockUsers.filter(u => 
          u.userId.includes(keyword) || u.name?.includes(keyword) || u.email?.includes(keyword)
        );
      }
      return {
        code: 0,
        data: {
          list: filtered.slice((page - 1) * pageSize, page * pageSize),
          total: filtered.length,
        },
      };
    }
    return request.get('/api/users', { params });
  },
  
  getById: async (userId: string) => {
    if (USE_MOCK) {
      const user = mockUsers.find(u => u.userId === userId);
      return { code: 0, data: user };
    }
    return request.get(`/api/users/${userId}`);
  },
};

// Policy 管理
export const policyApi = {
  list: async (params?: { page?: number; pageSize?: number; keyword?: string; tenantId?: string }) => {
    if (USE_MOCK) {
      const { page = 1, pageSize = 10, keyword = '', tenantId = '' } = params || {};
      let filtered = mockPolicies;
      if (tenantId) {
        filtered = filtered.filter(p => p.tenantId === tenantId);
      }
      if (keyword) {
        filtered = filtered.filter(p => 
          p.name.includes(keyword) || p.policyId.includes(keyword)
        );
      }
      return {
        code: 0,
        data: {
          list: filtered.slice((page - 1) * pageSize, page * pageSize),
          total: filtered.length,
        },
      };
    }
    return request.get('/api/policies', { params });
  },
  
  getById: async (policyId: string) => {
    if (USE_MOCK) {
      const policy = mockPolicies.find(p => p.policyId === policyId);
      return { code: 0, data: policy };
    }
    return request.get(`/api/policies/${policyId}`);
  },
  
  create: async (policy: Partial<Policy>) => {
    if (USE_MOCK) {
      const newPolicy: Policy = {
        ...policy,
        policyId: `policy${Date.now()}`,
        createdAt: Date.now(),
        published: false,
        enabled: true,
      } as Policy;
      mockPolicies.push(newPolicy);
      return { code: 0, data: newPolicy };
    }
    return request.post('/api/policies', policy);
  },
  
  update: async (policyId: string, policy: Partial<Policy>) => {
    if (USE_MOCK) {
      const index = mockPolicies.findIndex(p => p.policyId === policyId);
      if (index !== -1) {
        mockPolicies[index] = { ...mockPolicies[index], ...policy, updatedAt: Date.now() };
        return { code: 0, data: mockPolicies[index] };
      }
      return { code: 404, message: 'Policy not found' };
    }
    return request.put(`/api/policies/${policyId}`, policy);
  },
  
  delete: async (policyId: string) => {
    if (USE_MOCK) {
      const index = mockPolicies.findIndex(p => p.policyId === policyId);
      if (index !== -1) {
        mockPolicies.splice(index, 1);
        return { code: 0, data: true };
      }
      return { code: 404, message: 'Policy not found' };
    }
    return request.delete(`/api/policies/${policyId}`);
  },
  
  publish: async (policyId: string) => {
    if (USE_MOCK) {
      const policy = mockPolicies.find(p => p.policyId === policyId);
      if (policy) {
        policy.published = true;
        policy.updatedAt = Date.now();
        return { code: 0, data: policy };
      }
      return { code: 404, message: 'Policy not found' };
    }
    return request.post(`/api/policies/${policyId}/publish`);
  },
};

// Code 管理
export const codeApi = {
  list: async (params?: { page?: number; pageSize?: number; keyword?: string }) => {
    if (USE_MOCK) {
      const { page = 1, pageSize = 10, keyword = '' } = params || {};
      let filtered = mockCodes;
      if (keyword) {
        filtered = mockCodes.filter(c => 
          c.codeId.includes(keyword) || c.name.includes(keyword)
        );
      }
      return {
        code: 0,
        data: {
          list: filtered.slice((page - 1) * pageSize, page * pageSize),
          total: filtered.length,
        },
      };
    }
    return request.get('/api/codes', { params });
  },
  
  create: async (code: Partial<Code>) => {
    if (USE_MOCK) {
      const newCode: Code = {
        ...code,
        codeId: code.codeId || `code${Date.now()}`,
        policyIds: code.policyIds || [],
        createdAt: Date.now(),
      } as Code;
      mockCodes.push(newCode);
      return { code: 0, data: newCode };
    }
    return request.post('/api/codes', code);
  },
  
  update: async (codeId: string, code: Partial<Code>) => {
    if (USE_MOCK) {
      const index = mockCodes.findIndex(c => c.codeId === codeId);
      if (index !== -1) {
        mockCodes[index] = { ...mockCodes[index], ...code };
        return { code: 0, data: mockCodes[index] };
      }
      return { code: 404, message: 'Code not found' };
    }
    return request.put(`/api/codes/${codeId}`, code);
  },
  
  delete: async (codeId: string) => {
    if (USE_MOCK) {
      const index = mockCodes.findIndex(c => c.codeId === codeId);
      if (index !== -1) {
        mockCodes.splice(index, 1);
        return { code: 0, data: true };
      }
      return { code: 404, message: 'Code not found' };
    }
    return request.delete(`/api/codes/${codeId}`);
  },
};

// API 管理
export const apiManageApi = {
  list: async (params?: { page?: number; pageSize?: number; keyword?: string }) => {
    if (USE_MOCK) {
      const { page = 1, pageSize = 10, keyword = '' } = params || {};
      let filtered = mockApis;
      if (keyword) {
        filtered = mockApis.filter(a => 
          a.path.includes(keyword) || a.serviceName.includes(keyword)
        );
      }
      return {
        code: 0,
        data: {
          list: filtered.slice((page - 1) * pageSize, page * pageSize),
          total: filtered.length,
        },
      };
    }
    return request.get('/api/apis', { params });
  },
};

// 审计日志
export const auditApi = {
  list: async (params?: { page?: number; pageSize?: number; userId?: string; result?: string; startTime?: number; endTime?: number }) => {
    if (USE_MOCK) {
      const { page = 1, pageSize = 10, userId, result, startTime, endTime } = params || {};
      let filtered = [...mockAuditLogs].sort((a, b) => b.timestamp - a.timestamp);
      if (userId) {
        filtered = filtered.filter(l => l.userId.includes(userId));
      }
      if (result) {
        filtered = filtered.filter(l => l.result === result);
      }
      if (startTime) {
        filtered = filtered.filter(l => l.timestamp >= startTime);
      }
      if (endTime) {
        filtered = filtered.filter(l => l.timestamp <= endTime);
      }
      return {
        code: 0,
        data: {
          list: filtered.slice((page - 1) * pageSize, page * pageSize),
          total: filtered.length,
        },
      };
    }
    return request.get('/api/audit/logs', { params });
  },
};

// Dashboard
export const dashboardApi = {
  stats: async () => {
    if (USE_MOCK) {
      return {
        code: 0,
        data: {
          userCount: mockUsers.length,
          policyCount: mockPolicies.filter(p => p.published).length,
          apiCount: mockApis.length,
          qps: Math.floor(Math.random() * 500 + 100),
          deniedCount: mockAuditLogs.filter(l => l.result === 'deny').length,
          allowedCount: mockAuditLogs.filter(l => l.result === 'allow').length,
        },
      };
    }
    return request.get('/api/dashboard/stats');
  },
  
  trend: async (params?: { days?: number }) => {
    if (USE_MOCK) {
      const days = params?.days || 7;
      const data: TrendData[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        data.push({
          time: date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }),
          allowed: Math.floor(Math.random() * 500 + 200),
          denied: Math.floor(Math.random() * 50 + 10),
          total: 0,
        });
        data[data.length - 1].total = data[data.length - 1].allowed + data[data.length - 1].denied;
      }
      return { code: 0, data };
    }
    return request.get('/api/dashboard/trend', { params });
  },
};

// 权限调试
export const debugApi = {
  authorize: async (req: AuthRequest) => {
    if (USE_MOCK) {
      // 简单模拟匹配逻辑
      const matchedPolicies = mockPolicies.filter(p => {
        if (!p.published || !p.enabled) return false;
        return p.statements.some(stmt => {
          const actionMatch = stmt.actions.includes('*') || stmt.actions.includes(req.action);
          const resourceMatch = stmt.resources.some(r => {
            if (r === '/api/**') return true;
            if (r.endsWith('/**')) {
              const prefix = r.slice(0, -3);
              return req.resource.startsWith(prefix);
            }
            return req.resource.startsWith(r) || req.resource === r;
          });
          return actionMatch && resourceMatch;
        });
      });
      
      const denyPolicy = matchedPolicies.find(p => p.effect === 'deny');
      if (denyPolicy) {
        return {
          code: 0,
          data: {
            allowed: false,
            message: `Matched deny policy: ${denyPolicy.name}`,
            matchedPolicy: denyPolicy.policyId,
          },
        };
      }
      
      const allowPolicy = matchedPolicies.find(p => p.effect === 'allow');
      if (allowPolicy) {
        return {
          code: 0,
          data: {
            allowed: true,
            message: `Matched allow policy: ${allowPolicy.name}`,
            matchedPolicy: allowPolicy.policyId,
          },
        };
      }
      
      return {
        code: 0,
        data: {
          allowed: false,
          message: 'No matching policy found',
        },
      };
    }
    return request.post('/api/auth/authorize', req);
  },
  
  debug: async (req: AuthRequest) => {
    const authResult = await debugApi.authorize(req) as { data: { allowed: boolean; message: string; matchedPolicy?: string } };
    const matchedPolicies = mockPolicies.filter(p => {
      if (!p.published || !p.enabled) return false;
      return p.statements.some(stmt => {
        const actionMatch = stmt.actions.includes('*') || stmt.actions.includes(req.action);
        const resourceMatch = stmt.resources.some(r => {
          if (r === '/api/**') return true;
          if (r.endsWith('/**')) {
            const prefix = r.slice(0, -3);
            return req.resource.startsWith(prefix);
          }
          return req.resource.startsWith(r) || req.resource === r;
        });
        return actionMatch && resourceMatch;
      });
    });
    
    const evaluationSteps = matchedPolicies.map((p, index) => ({
      step: index + 1,
      policyId: p.policyId,
      statementId: p.statements[0]?.sid,
      actionMatched: true,
      resourceMatched: true,
      conditionMatched: true,
      effect: p.effect,
    }));
    
    return {
      code: 0,
      data: {
        request: req,
        matchedPolicies,
        evaluationSteps,
        finalResult: authResult.data.allowed ? 'allow' : 'deny',
        reason: authResult.data.message,
      },
    };
  },
};

// ============ 权限端点 API (自动发现) ============

export const permissionsApi = {
  listApis: async () => {
    if (USE_MOCK) {
      const mockApis = [
        { endpointId: 'GET:/api/users', method: 'GET', path: '/api/users', service: 'user-service', controller: 'UserController', description: '获取用户列表', authRequired: true },
        { endpointId: 'POST:/api/users', method: 'POST', path: '/api/users', service: 'user-service', controller: 'UserController', description: '创建用户', authRequired: true },
        { endpointId: 'GET:/api/users/:id', method: 'GET', path: '/api/users/:id', service: 'user-service', controller: 'UserController', description: '获取用户详情', authRequired: true },
        { endpointId: 'PUT:/api/users/:id', method: 'PUT', path: '/api/users/:id', service: 'user-service', controller: 'UserController', description: '更新用户', authRequired: true },
        { endpointId: 'DELETE:/api/users/:id', method: 'DELETE', path: '/api/users/:id', service: 'user-service', controller: 'UserController', description: '删除用户', authRequired: true },
        { endpointId: 'GET:/api/policies', method: 'GET', path: '/api/policies', service: 'policy-service', controller: 'PolicyController', description: '获取策略列表', authRequired: true },
        { endpointId: 'POST:/api/policies', method: 'POST', path: '/api/policies', service: 'policy-service', controller: 'PolicyController', description: '创建策略', authRequired: true },
        { endpointId: 'GET:/api/policies/:id', method: 'GET', path: '/api/policies/:id', service: 'policy-service', controller: 'PolicyController', description: '获取策略详情', authRequired: true },
        { endpointId: 'POST:/api/policies/:id/publish', method: 'POST', path: '/api/policies/:id/publish', service: 'policy-service', controller: 'PolicyController', description: '发布策略', authRequired: true },
        { endpointId: 'POST:/api/auth/authorize', method: 'POST', path: '/api/auth/authorize', service: 'auth-service', controller: 'AuthController', description: '权限验证', authRequired: false },
        { endpointId: 'POST:/api/auth/login', method: 'POST', path: '/api/auth/login', service: 'auth-service', controller: 'AuthController', description: '用户登录', authRequired: false },
        { endpointId: 'GET:/api/orders', method: 'GET', path: '/api/orders', service: 'order-service', controller: 'OrderController', description: '获取订单列表', authRequired: true },
        { endpointId: 'POST:/api/orders', method: 'POST', path: '/api/orders', service: 'order-service', controller: 'OrderController', description: '创建订单', authRequired: true },
        { endpointId: 'GET:/api/orders/:id', method: 'GET', path: '/api/orders/:id', service: 'order-service', controller: 'OrderController', description: '获取订单详情', authRequired: true },
        { endpointId: 'DELETE:/api/orders/:id', method: 'DELETE', path: '/api/orders/:id', service: 'order-service', controller: 'OrderController', description: '删除订单', authRequired: true },
        { endpointId: 'GET:/api/orders/export', method: 'GET', path: '/api/orders/export', service: 'order-service', controller: 'OrderController', description: '导出订单', authRequired: true },
      ];
      return { code: 0, data: mockApis, total: mockApis.length };
    }
    return request.get('/api/apis');
  },

  refresh: async () => {
    return request.post('/api/apis/refresh');
  },
  
  // 获取所有权限标识 (METHOD:PATH格式)
  listPermissions: async () => {
    if (USE_MOCK) {
      return {
        code: 0,
        data: [
          'GET:/api/users',
          'POST:/api/users',
          'GET:/api/users/:id',
          'PUT:/api/users/:id',
          'DELETE:/api/users/:id',
          'GET:/api/policies',
          'POST:/api/policies',
          'GET:/api/policies/:id',
          'POST:/api/policies/:id/publish',
          'POST:/api/auth/authorize',
          'POST:/api/auth/login',
          'GET:/api/orders',
          'POST:/api/orders',
          'GET:/api/orders/:id',
          'DELETE:/api/orders/:id',
          'GET:/api/orders/export',
        ],
        total: 16,
      };
    }
    return request.get('/api/apis/permissions');
  },
  
  // 获取所有路径
  listPaths: async () => {
    if (USE_MOCK) {
      return {
        code: 0,
        data: [
          '/api/users',
          '/api/users/:id',
          '/api/policies',
          '/api/policies/:id',
          '/api/policies/:id/publish',
          '/api/auth/authorize',
          '/api/auth/login',
          '/api/orders',
          '/api/orders/:id',
          '/api/orders/export',
        ],
        total: 10,
      };
    }
    return request.get('/api/apis/paths');
  },
  
  // 获取所有服务
  listServices: async () => {
    if (USE_MOCK) {
      return {
        code: 0,
        data: ['user-service', 'policy-service', 'auth-service', 'order-service'],
        total: 4,
      };
    }
    return request.get('/api/apis/services');
  },
};

export const serviceApi = {
  listServices: async () => {
    if (USE_MOCK) {
      return {
        code: 0,
        data: [
          { serviceName: 'user-service', endpoints: 12, registeredAt: Date.now() - 86400000 },
          { serviceName: 'policy-service', endpoints: 8, registeredAt: Date.now() - 86400000 },
          { serviceName: 'auth-service', endpoints: 6, registeredAt: Date.now() - 86400000 },
          { serviceName: 'order-service', endpoints: 15, registeredAt: Date.now() - 86400000 },
        ],
        total: 4,
      };
    }
    return request.get('/api/services');
  },

  getHeartbeat: async (serviceName: string) => {
    if (USE_MOCK) {
      const now = Date.now();
      return {
        code: 0,
        data: {
          serviceName,
          timestamp: now - Math.random() * 30000,
          status: 'UP',
          host: '192.168.1.' + Math.floor(Math.random() * 100),
          hostname: serviceName + '-host',
        },
      };
    }
    return request.get(`/api/services/${serviceName}/heartbeat`);
  },

  getMetrics: async (serviceName: string) => {
    if (USE_MOCK) {
      return {
        code: 0,
        data: {
          totalRequests: Math.floor(Math.random() * 10000),
          totalErrors: Math.floor(Math.random() * 100),
          timestamp: Date.now(),
        },
      };
    }
    return request.get(`/api/services/${serviceName}/metrics`);
  },

  getEndpoints: async (serviceName: string) => {
    if (USE_MOCK) {
      const mockEndpoints = {
        'user-service': [
          { method: 'GET', path: '/api/users', controller: 'UserController', operation: 'User:list' },
          { method: 'POST', path: '/api/users', controller: 'UserController', operation: 'User:create' },
          { method: 'GET', path: '/api/users/:id', controller: 'UserController', operation: 'User:get' },
        ],
        'policy-service': [
          { method: 'GET', path: '/api/policies', controller: 'PolicyController', operation: 'Policy:list' },
          { method: 'POST', path: '/api/policies', controller: 'PolicyController', operation: 'Policy:create' },
        ],
        'auth-service': [
          { method: 'POST', path: '/api/auth/authorize', controller: 'AuthController', operation: 'Auth:authorize' },
          { method: 'POST', path: '/api/auth/login', controller: 'AuthController', operation: 'Auth:login' },
        ],
        'order-service': [
          { method: 'GET', path: '/api/orders', controller: 'OrderController', operation: 'Order:list' },
          { method: 'POST', path: '/api/orders', controller: 'OrderController', operation: 'Order:create' },
        ],
      };
      return {
        code: 0,
        data: mockEndpoints[serviceName as keyof typeof mockEndpoints] || [],
      };
    }
    return request.get(`/api/services/${serviceName}/endpoints`);
  },
};
