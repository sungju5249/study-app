// src/lib/api.ts
import type { Exam, SessionLog, StudyTask } from '../types';

export const API_BASE =
    import.meta.env.VITE_API_BASE || 'http://localhost:5000';

async function handleJson<T>(res: Response): Promise<T> {
    if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
            const data = await res.json();
            if (data && (data as any).message) {
                msg = (data as any).message;
            }
        } catch {
            // ignore
        }
        throw new Error(msg);
    }
    return res.json() as Promise<T>;
}

// ===== Exams =====

export async function apiFetchExams(): Promise<Exam[]> {
    const res = await fetch(`${API_BASE}/api/exams`);
    return handleJson<Exam[]>(res);
}

export async function apiCreateExam(payload: {
    title: string;
    date: string;
    targetHours: number;
    tags?: string[];
}): Promise<Exam> {
    const res = await fetch(`${API_BASE}/api/exams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const data = await handleJson<{ ok: boolean; exam: Exam }>(res);
    return data.exam;
}

export async function apiUpdateExam(
    id: string,
    patch: Partial<Pick<Exam, 'title' | 'date' | 'targetHours' | 'tags'>>
): Promise<Exam> {
    const res = await fetch(`${API_BASE}/api/exams/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
    });
    const data = await handleJson<{ ok: boolean; exam: Exam }>(res);
    return data.exam;
}

export async function apiDeleteExam(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/exams/${id}`, {
        method: 'DELETE',
    });
    await handleJson<{ ok: boolean }>(res);
}

// ===== Tasks =====

export async function apiFetchTasks(): Promise<StudyTask[]> {
    const res = await fetch(`${API_BASE}/api/tasks`);
    return handleJson<StudyTask[]>(res);
}

export async function apiCreateTask(payload: {
    examId: string;
    title: string;
    estHours?: number;
    due?: string;
    status?: string;
}): Promise<StudyTask> {
    const res = await fetch(`${API_BASE}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const data = await handleJson<{ ok: boolean; task: StudyTask }>(res);
    return data.task;
}

export async function apiUpdateTask(
    id: string,
    patch: Partial<Pick<StudyTask, 'title' | 'estHours' | 'due' | 'status'>>
): Promise<StudyTask> {
    const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
    });
    const data = await handleJson<{ ok: boolean; task: StudyTask }>(res);
    return data.task;
}

export async function apiDeleteTask(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
        method: 'DELETE',
    });
    await handleJson<{ ok: boolean }>(res);
}

// ===== Logs =====

export async function apiFetchLogs(): Promise<SessionLog[]> {
    const res = await fetch(`${API_BASE}/api/logs`);
    return handleJson<SessionLog[]>(res);
}

export async function apiCreateLog(payload: {
    examId: string;
    date: string;
    minutes: number;
    note?: string;
}): Promise<SessionLog> {
    const res = await fetch(`${API_BASE}/api/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const data = await handleJson<{ ok: boolean; log: SessionLog }>(res);
    return data.log;
}

export async function apiDeleteLog(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/logs/${id}`, {
        method: 'DELETE',
    });
    await handleJson<{ ok: boolean }>(res);
}
