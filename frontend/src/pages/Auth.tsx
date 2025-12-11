// src/pages/Auth.tsx
import { FormEvent, useState } from 'react';
import { API_BASE } from '../lib/api';
import { useAppStore } from '../store';
import type { User } from '../types';

type Mode = 'login' | 'register';

export default function AuthPage() {
    const [mode, setMode] = useState<Mode>('login');
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const currentUser = useAppStore((s) => s.currentUser);
    const setAuth = useAppStore((s) => s.setAuth);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const endpoint = mode === 'login' ? 'login' : 'register';
            const body: any = { email, password };
            if (mode === 'register') {
                body.name = name;
            }

            const res = await fetch(`${API_BASE}/api/${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await res.json();

            if (!res.ok || !data.ok) {
                const msg = data?.message || `HTTP ${res.status}`;
                throw new Error(msg);
            }

            const user = data.user as User;
            const token = (data.token as string | undefined) ?? null;
            setAuth(user, token);

            setError(null);
        } catch (err: any) {
            setError(err?.message ?? '요청 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    }

    function handleLogout() {
        setAuth(null, null);
    }

    return (
        <div
            style={{
                maxWidth: 480,
                margin: '0 auto',
                display: 'grid',
                gap: 16,
            }}
        >
            <h2>Auth</h2>

            {currentUser ? (
                <section
                    style={{
                        background: '#ffffff',
                        borderRadius: 12,
                        border: '1px solid #e5e7eb',
                        padding: 16,
                        boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                        fontSize: 14,
                    }}
                >
                    <div style={{ marginBottom: 8 }}>
                        <b>{currentUser.name}</b> 님으로 로그인되어 있습니다.
                    </div>
                    <div style={{ marginBottom: 12, color: '#6b7280' }}>
                        이메일: {currentUser.email}
                    </div>
                    <button
                        onClick={handleLogout}
                        style={{
                            padding: '8px 14px',
                            borderRadius: 999,
                            border: '1px solid #ef4444',
                            background: '#ef4444',
                            color: '#ffffff',
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: 'pointer',
                        }}
                    >
                        로그아웃
                    </button>
                </section>
            ) : (
                <section
                    style={{
                        background: '#ffffff',
                        borderRadius: 12,
                        border: '1px solid #e5e7eb',
                        padding: 16,
                        boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                    }}
                >
                    {/* 탭 형태 모드 전환 */}
                    <div
                        style={{
                            display: 'flex',
                            gap: 8,
                            marginBottom: 16,
                            fontSize: 13,
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => setMode('login')}
                            style={{
                                flex: 1,
                                padding: '8px 0',
                                borderRadius: 999,
                                border:
                                    mode === 'login'
                                        ? '1px solid #2563eb'
                                        : '1px solid transparent',
                                background:
                                    mode === 'login' ? '#2563eb' : '#f3f4f6',
                                color: mode === 'login' ? '#ffffff' : '#4b5563',
                                cursor: 'pointer',
                            }}
                        >
                            로그인
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('register')}
                            style={{
                                flex: 1,
                                padding: '8px 0',
                                borderRadius: 999,
                                border:
                                    mode === 'register'
                                        ? '1px solid #2563eb'
                                        : '1px solid transparent',
                                background:
                                    mode === 'register' ? '#2563eb' : '#f3f4f6',
                                color:
                                    mode === 'register'
                                        ? '#ffffff'
                                        : '#4b5563',
                                cursor: 'pointer',
                            }}
                        >
                            회원가입
                        </button>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        style={{ display: 'grid', gap: 10, fontSize: 13 }}
                    >
                        <label>
                            이메일
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                style={{
                                    width: '100%',
                                    marginTop: 4,
                                    padding: '8px 10px',
                                    borderRadius: 8,
                                    border: '1px solid #d1d5db',
                                    fontSize: 13,
                                }}
                            />
                        </label>

                        {mode === 'register' && (
                            <label>
                                이름
                                <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    style={{
                                        width: '100%',
                                        marginTop: 4,
                                        padding: '8px 10px',
                                        borderRadius: 8,
                                        border: '1px solid #d1d5db',
                                        fontSize: 13,
                                    }}
                                />
                            </label>
                        )}

                        <label>
                            비밀번호
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={{
                                    width: '100%',
                                    marginTop: 4,
                                    padding: '8px 10px',
                                    borderRadius: 8,
                                    border: '1px solid #d1d5db',
                                    fontSize: 13,
                                }}
                            />
                        </label>

                        {error && (
                            <div
                                style={{
                                    marginTop: 4,
                                    color: '#b91c1c',
                                    fontSize: 12,
                                }}
                            >
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                marginTop: 4,
                                padding: '8px 14px',
                                borderRadius: 999,
                                border: '1px solid #2563eb',
                                background: loading ? '#9ca3af' : '#2563eb',
                                color: '#ffffff',
                                fontSize: 13,
                                fontWeight: 500,
                                cursor: loading ? 'not-allowed' : 'pointer',
                            }}
                        >
                            {loading
                                ? '처리 중...'
                                : mode === 'login'
                                ? '로그인'
                                : '회원가입'}
                        </button>
                    </form>
                </section>
            )}
        </div>
    );
}
