import React from 'react';
import ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { ErrorBoundary } from 'react-error-boundary';
import { ConfigProvider, App as AntdApp, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';

import App from './App.tsx';
import { ErrorFallback } from './components/ErrorFallback';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { QueryProvider } from './providers/QueryProvider';
import { StoreProvider } from './providers/StoreProvider';
import './styles/global.scss';

// 配置dayjs本地化
dayjs.locale('zh-cn');

// 配置antd主题
const antdTheme = {
  token: {
    colorPrimary: '#1890ff',
    borderRadius: 6,
    fontFamily: "'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Layout: {
      headerBg: '#001529',
      headerColor: '#fff',
      siderBg: '#fff',
      triggerBg: '#001529',
      triggerColor: '#fff',
    },
    Menu: {
      darkItemBg: '#001529',
      darkItemSelectedBg: '#1890ff',
    },
  },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <HelmetProvider>
        <ConfigProvider
          locale={zhCN}
          theme={antdTheme}
          componentSize="middle"
        >
          <AntdApp>
            <ThemeProvider>
              <StoreProvider>
                <QueryProvider>
                  <AuthProvider>
                    <App />
                  </AuthProvider>
                </QueryProvider>
              </StoreProvider>
            </ThemeProvider>
          </AntdApp>
        </ConfigProvider>
      </HelmetProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);