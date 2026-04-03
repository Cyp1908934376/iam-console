import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import Dashboard from '../pages/dashboard';
import UserList from '../pages/user';
import CodeList from '../pages/code';
import PolicyList from '../pages/policy';
import PolicyEditor from '../pages/policy/PolicyEditor';
import Debugger from '../pages/debug';
import AuditLog from '../pages/audit';
import ApiList from '../pages/api';
import ServiceMonitor from '../pages/service';

export default createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Dashboard />,
      },
      {
        path: 'user',
        element: <UserList />,
      },
      {
        path: 'code',
        element: <CodeList />,
      },
      {
        path: 'policy',
        element: <PolicyList />,
      },
      {
        path: 'policy/edit/:id?',
        element: <PolicyEditor />,
      },
      {
        path: 'debug',
        element: <Debugger />,
      },
      {
        path: 'audit',
        element: <AuditLog />,
      },
      {
        path: 'api',
        element: <ApiList />,
      },
      {
        path: 'service',
        element: <ServiceMonitor />,
      },
    ],
  },
]);
