// src/lib/api.ts
import { useAppStore } from '../store';

export const API_BASE =
    import.meta.env.VITE_API_BASE || 'http://localhost:5000';

async function handleJson(res: Response) {
    const text = await res.text();
    let data: any = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        // ignore
    }

    if (!res.ok) {
        const message =
            (data && (data.message || data.error)) ||
            `HTTP ${res.status} ${res.statusText}`;
        throw new Error(message);
    }
    return data;
}

/**
 * 모든 API 요청에서
 * - JSON 헤더 세팅
 * - 현재 로그인된 userId를 X-User-Id 로 전송
 */
async function apiFetch(path: string, options: RequestInit = {}) {
    const state = useAppStore.getState();
    const userId = state.currentUser?.id ?? null;

    const mergedHeaders: HeadersInit = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (userId) {
        (mergedHeaders as any)['X-User-Id'] = userId;
    }

    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: mergedHeaders,
    });
    return handleJson(res);
}

// ---------------- Exams ----------------

export async function apiFetchExams() {
    return apiFetch('/api/exams');
}

export async function apiCreateExam(payload: {
    title: string;
    date: string;
    targetHours: number;
    tags?: string[];
}) {
    return apiFetch('/api/exams', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function apiUpdateExam(
    id: string,
    payload: {
        title?: string;
        date?: string;
        targetHours?: number;
        tags?: string[];
    },
) {
    return apiFetch(`/api/exams/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
}

export async function apiDeleteExam(id: string) {
    return apiFetch(`/api/exams/${id}`, { method: 'DELETE' });
}

// ---------------- Tasks ----------------

export async function apiFetchTasks(params?: { examId?: string }) {
    const query = params?.examId ? `?examId=${encodeURIComponent(params.examId)}` : '';
    return apiFetch(`/api/tasks${query}`);
}

export async function apiCreateTask(payload: {
    examId: string;
    title: string;
    estHours?: number;
    due?: string;
    status?: string;
}) {
    return apiFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function apiUpdateTask(
    id: string,
    payload: {
        title?: string;
        estHours?: number;
        due?: string;
        status?: string;
    },
) {
    return apiFetch(`/api/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
}

export async function apiDeleteTask(id: string) {
    return apiFetch(`/api/tasks/${id}`, { method: 'DELETE' });
}

// ---------------- Logs ----------------

export async function apiFetchLogs(params?: { examId?: string }) {
    const query = params?.examId ? `?examId=${encodeURIComponent(params.examId)}` : '';
    return apiFetch(`/api/logs${query}`);
}

export async function apiCreateLog(payload: {
    examId: string;
    date?: string;
    minutes: number;
    note?: string;
}) {
    return apiFetch('/api/logs', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function apiDeleteLog(id: string) {
    return apiFetch(`/api/logs/${id}`, { method: 'DELETE' });
}
