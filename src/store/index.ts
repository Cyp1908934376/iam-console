import { create } from 'zustand';
import type { User, Policy, Code } from '../types';

interface AppState {
  // 用户信息
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  
  // 租户信息
  currentTenant: string;
  setCurrentTenant: (tenantId: string) => void;
  
  // 侧边栏折叠状态
  collapsed: boolean;
  toggleCollapsed: () => void;
  
  // 全局加载状态
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: {
    userId: 'admin',
    tenantId: 'tenant001',
    name: '系统管理员',
    email: 'admin@iam.com',
    codes: ['admin'],
  },
  setCurrentUser: (user) => set({ currentUser: user }),
  
  currentTenant: 'tenant001',
  setCurrentTenant: (tenantId) => set({ currentTenant: tenantId }),
  
  collapsed: false,
  toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
  
  loading: false,
  setLoading: (loading) => set({ loading }),
}));

// Policy Store
interface PolicyState {
  policies: Policy[];
  setPolicies: (policies: Policy[]) => void;
  addPolicy: (policy: Policy) => void;
  updatePolicy: (policyId: string, policy: Policy) => void;
  deletePolicy: (policyId: string) => void;
}

export const usePolicyStore = create<PolicyState>((set) => ({
  policies: [],
  setPolicies: (policies) => set({ policies }),
  addPolicy: (policy) => set((state) => ({ policies: [...state.policies, policy] })),
  updatePolicy: (policyId, policy) => set((state) => ({
    policies: state.policies.map((p) => (p.policyId === policyId ? policy : p)),
  })),
  deletePolicy: (policyId) => set((state) => ({
    policies: state.policies.filter((p) => p.policyId !== policyId),
  })),
}));

// Code Store
interface CodeState {
  codes: Code[];
  setCodes: (codes: Code[]) => void;
  addCode: (code: Code) => void;
  updateCode: (codeId: string, code: Code) => void;
  deleteCode: (codeId: string) => void;
}

export const useCodeStore = create<CodeState>((set) => ({
  codes: [],
  setCodes: (codes) => set({ codes }),
  addCode: (code) => set((state) => ({ codes: [...state.codes, code] })),
  updateCode: (codeId, code) => set((state) => ({
    codes: state.codes.map((c) => (c.codeId === codeId ? code : c)),
  })),
  deleteCode: (codeId) => set((state) => ({
    codes: state.codes.filter((c) => c.codeId !== codeId),
  })),
}));
