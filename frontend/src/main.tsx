import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

const rootEl = document.getElementById('root')!;

// 전역 에러/리젝션을 화면에 출력해 흰 화면 원인 즉시 파악합니다.
window.addEventListener('error', (e) => {
  const msg = (e as any)?.error?.message || (e as any).message || String(e);
  rootEl.innerHTML = `<pre style="color:#f55;padding:16px">[GLOBAL ERROR] ${msg}</pre>`;
});
window.addEventListener('unhandledrejection', (e: any) => {
  const msg = e?.reason?.message || String(e?.reason);
  rootEl.innerHTML = `<pre style="color:#f55;padding:16px">[UNHANDLED] ${msg}</pre>`;
});

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
