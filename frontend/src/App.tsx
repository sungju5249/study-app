// src/App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppStore } from './store';

import Exams from './pages/Exams';
import Plan from './pages/Plan';
import Tasks from './pages/Tasks';
import Logs from './pages/Logs';
import Dashboard from './pages/Dashboard';
import Report from './pages/Report';
import Auth from './pages/Auth';   

import Nav from './components/Nav';
import ExamSelect from './components/ExamSelect';

function App() {
  const seedIfEmpty = useAppStore((s) => s.seedIfEmpty);

  useEffect(() => {
    seedIfEmpty();
  }, [seedIfEmpty]);

  return (
    <div
      style={{
        background: '#f5f5f7',
        color: '#1f2933',
        minHeight: '100vh',
      }}
    >
      <BrowserRouter>
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 24px',
            borderBottom: '1px solid #e5e7eb',
            gap: 16,
            background: '#ffffff',
            position: 'sticky',
            top: 0,
            zIndex: 10,
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div
              style={{
                fontWeight: 700,
                fontSize: 18,
                letterSpacing: 0.5,
                color: '#111827',
              }}
            >
              STUDY APP
            </div>
            <Nav />
          </div>
          <ExamSelect />
        </header>

        <main
          style={{
            padding: '24px 16px 32px',
            maxWidth: 1040,
            margin: '0 auto',
          }}
        >
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/exams" element={<Exams />} />
            <Route path="/plan" element={<Plan />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/logs" element={<Logs />} />
            <Route path="/report" element={<Report />} />
            <Route path="/auth" element={<Auth />} />
          </Routes>
        </main>
      </BrowserRouter>
    </div>
  );
}

export default App;
