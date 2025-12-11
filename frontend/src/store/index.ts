// frontend/src/store/index.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Exam, StudyTask, SessionLog, UserPref, User } from '../types';
import { todayStr } from '../lib/date';

// 간단한 ID 생성기 (브라우저/노드 공통)
const rid = () =>
    (globalThis.crypto?.randomUUID?.() ??
        `id_${Date.now()}_${Math.random().toString(36).slice(2)}`);

type State = {
    exams: Exam[];
    tasks: StudyTask[];
    logs: SessionLog[];
    prefs: UserPref;
    currentExamId: string | null;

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

    // Prefs & 초기 시드(현재는 사용 안 함)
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
                        x.id === id ? { ...x, ...patch } : x,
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
                        t.id === id ? { ...t, ...patch } : t,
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

            // 예전에는 예시 시험을 자동으로 시드했는데,
            // 이제는 서버/로그인 기반 데이터이므로 아무 것도 하지 않도록 비워둔다.
            seedIfEmpty: () => {
                // no-op
            },

            // ----- Exam selection -----
            setCurrentExam: (id) =>
                set(() => ({ currentExamId: id })),

            // ----- Auth -----
            setAuth: (user, token) =>
                set((s) => {
                    // 로그아웃: 데이터 싹 비우기
                    if (!user || !token) {
                        return {
                            exams: [],
                            tasks: [],
                            logs: [],
                            prefs: s.prefs,
                            currentExamId: null,
                            currentUser: null,
                            authToken: null,
                        };
                    }

                    // 로그인: user/token 세팅 (데이터는 각 페이지에서 API로 다시 로드)
                    return {
                        ...s,
                        currentUser: user,
                        authToken: token,
                        // 혹시 이전에 다른 유저 데이터가 남아있을 수도 있으니 한번 비워준다.
                        exams: [],
                        tasks: [],
                        logs: [],
                        currentExamId: null,
                    };
                }),
        }),
        { name: 'study-app-v1' },
    ),
);
