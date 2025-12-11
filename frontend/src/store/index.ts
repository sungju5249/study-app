// frontend/src/store/index.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Exam, StudyTask, SessionLog, UserPref, User } from '../types';
import { todayStr } from '../lib/date';

// 브라우저 호환을 위한 안전한 ID 생성기
const rid = () =>
    (globalThis.crypto?.randomUUID?.() ??
        `id_${Date.now()}_${Math.random().toString(36).slice(2)}`);

type State = {
    exams: Exam[];
    tasks: StudyTask[];
    logs: SessionLog[];
    prefs: UserPref;
    currentExamId: string | null;

    // 로그인 상태
    currentUser: User | null;
    authToken: string | null;
};

type Actions = {
    // Exams
    addExam: (e: Omit<Exam, 'id'> | Exam) => void;
    updateExam: (id: string, patch: Partial<Exam>) => void;
    removeExam: (id: string) => void;
    setExams: (items: Exam[]) => void;

    // Tasks
    addTasks: (items: StudyTask[]) => void;
    updateTask: (id: string, patch: Partial<StudyTask>) => void;
    removeTask: (id: string) => void;
    setTasks: (items: StudyTask[]) => void;

    // Logs
    addLog: (l: Omit<SessionLog, 'id'>) => void;
    removeLog: (id: string) => void;
    setLogs: (items: SessionLog[]) => void;

    // Prefs & Seed
    setPrefs: (p: Partial<UserPref>) => void;
    seedIfEmpty: () => void;

    // Exam selection
    setCurrentExam: (id: string | null) => void;

    // Auth
    setAuth: (user: User | null, token: string | null) => void;
};

export const useAppStore = create<State & Actions>()(
    persist(
        (set, get) => ({
            exams: [],
            tasks: [],
            logs: [],
            prefs: {
                theme: 'dark',
                weeklyGoalHours: 10,
                firstDayOfWeek: 'Mon',
            },
            currentExamId: null,

            currentUser: null,
            authToken: null,

            // ----- Exams -----
            addExam: (e) =>
                set((s) => {
                    // 서버에서 받은 exam이면 e.id 가 이미 있고,
                    // 로컬에서 만든 exam이면 여기서 새 id 를 만든다.
                    const id = (e as Exam).id ?? rid();
                    const exam: Exam = { ...(e as any), id };
                    const nextExams = [...s.exams, exam];
                    return {
                        exams: nextExams,
                        currentExamId: s.currentExamId ?? id,
                    };
                }),

            updateExam: (id, patch) =>
                set((s) => ({
                    exams: s.exams.map((x) =>
                        x.id === id ? { ...x, ...patch } : x
                    ),
                })),

            removeExam: (id) =>
                set((s) => {
                    const remainingExams = s.exams.filter((x) => x.id !== id);
                    const newCurrent =
                        s.currentExamId === id
                            ? remainingExams[0]?.id ?? null
                            : s.currentExamId;
                    return {
                        exams: remainingExams,
                        tasks: s.tasks.filter((t) => t.examId !== id),
                        logs: s.logs.filter((l) => l.examId !== id),
                        currentExamId: newCurrent,
                    };
                }),

            setExams: (items) =>
                set((s) => {
                    let current = s.currentExamId;
                    if (!current || !items.find((e) => e.id === current)) {
                        current = items[0]?.id ?? null;
                    }
                    return { exams: items, currentExamId: current };
                }),

            // ----- Tasks -----
            addTasks: (items) =>
                set((s) => ({ tasks: [...s.tasks, ...items] })),

            updateTask: (id, patch) =>
                set((s) => ({
                    tasks: s.tasks.map((t) =>
                        t.id === id ? { ...t, ...patch } : t
                    ),
                })),

            removeTask: (id) =>
                set((s) => ({
                    tasks: s.tasks.filter((t) => t.id !== id),
                })),

            setTasks: (items) => set(() => ({ tasks: items })),

            // ----- Logs -----
            addLog: (l) =>
                set((s) => ({
                    logs: [
                        ...s.logs,
                        { ...l, id: rid(), date: l.date ?? todayStr() },
                    ],
                })),

            removeLog: (id) =>
                set((s) => ({
                    logs: s.logs.filter((x) => x.id !== id),
                })),

            setLogs: (items) => set(() => ({ logs: items })),

            // ----- Prefs & Seed -----
            setPrefs: (p) =>
                set((s) => ({ prefs: { ...s.prefs, ...p } })),

            seedIfEmpty: () => {
                const s = get();
                if (s.exams.length === 0) {
                    const id = rid();
                    set({
                        exams: [
                            {
                                id,
                                title: '정보처리기사 1차',
                                date: '2025-12-07',
                                targetHours: 100,
                                tags: ['필기'],
                            },
                        ],
                        currentExamId: id,
                    });
                }
            },

            // ----- Exam selection -----
            setCurrentExam: (id) =>
                set(() => ({ currentExamId: id })),

            // ----- Auth -----
            setAuth: (user, token) =>
                set(() => ({
                    currentUser: user,
                    authToken: token,
                })),
        }),
        { name: 'study-app-v1' }
    )
);
