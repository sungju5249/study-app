// src/pages/Tasks.tsx
import { useEffect, useState } from 'react';
import { useAppStore } from '../store';
import type { StudyTask, Exam } from '../types';
import {
    apiFetchTasks,
    apiUpdateTask,
    apiDeleteTask,
} from '../lib/api';

export default function TasksPage() {
    const currentUser = useAppStore((s) => s.currentUser);

    const exams = useAppStore((s) => s.exams);
    const currentExamId = useAppStore((s) => s.currentExamId);
    const tasks = useAppStore((s) => s.tasks);
    const setTasks = useAppStore((s) => s.setTasks);
    const updateTaskStore = useAppStore((s) => s.updateTask);
    const removeTaskStore = useAppStore((s) => s.removeTask);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const currentExam: Exam | undefined = exams.find((e) => e.id === currentExamId);

    // 로그인 + 선택된 시험 기준으로 Tasks 로딩
    useEffect(() => {
        if (!currentUser) return;
        setLoading(true);
        setError(null);
        apiFetchTasks(
            currentExamId ? { examId: currentExamId } : undefined,
        )
            .then((items: StudyTask[]) => {
                setTasks(items);
            })
            .catch((err: any) => {
                console.error(err);
                setError(err?.message ?? 'Tasks를 불러오는 중 오류가 발생했습니다.');
            })
            .finally(() => setLoading(false));
    }, [currentUser, currentExamId, setTasks]);

    if (!currentUser) {
        return (
            <div style={{ padding: 16 }}>
                <h2>Tasks</h2>
                <p style={{ fontSize: 14, color: '#6b7280' }}>
                    할 일 관리 기능은 로그인 후에 사용할 수 있습니다.
                    상단 메뉴에서 <b>Login</b> 페이지로 이동해 먼저 로그인해 주세요.
                </p>
            </div>
        );
    }

    const onToggleStatus = async (task: StudyTask) => {
        const cycle: Record<StudyTask['status'], StudyTask['status']> = {
            todo: 'doing',
            doing: 'done',
            done: 'todo',
        };
        const next = cycle[task.status];
        try {
            const updated: StudyTask = await apiUpdateTask(task.id, { status: next });
            updateTaskStore(task.id, updated);
        } catch (err: any) {
            console.error(err);
            alert(err?.message ?? '상태를 변경하는 중 오류가 발생했습니다.');
        }
    };

    const onDelete = async (task: StudyTask) => {
        if (!window.confirm('이 할 일을 삭제하시겠습니까?')) return;
        try {
            await apiDeleteTask(task.id);
            removeTaskStore(task.id);
        } catch (err: any) {
            console.error(err);
            alert(err?.message ?? '할 일을 삭제하는 중 오류가 발생했습니다.');
        }
    };

    const grouped: Record<string, StudyTask[]> = {
        todo: [],
        doing: [],
        done: [],
    };
    for (const t of tasks) {
        grouped[t.status].push(t);
    }

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Tasks</h2>

            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <div style={{ fontSize: 14, marginBottom: 4 }}>
                    {currentExam ? (
                        <>
                            선택된 시험: <b>{currentExam.title}</b> ({currentExam.date})
                        </>
                    ) : (
                        <>선택된 시험이 없습니다. Exams 페이지에서 시험을 선택해 주세요.</>
                    )}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                    Plan 페이지에서 생성한 학습 계획이 여기 Tasks로 저장됩니다.
                    할 일을 클릭하면 상태(todo → doing → done)를 순환시킬 수 있습니다.
                </div>
            </section>

            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 8,
                    }}
                >
                    <h3 style={{ margin: 0, fontSize: 16 }}>할 일 목록</h3>
                    {loading && (
                        <span style={{ fontSize: 12, color: '#6b7280' }}>불러오는 중...</span>
                    )}
                </div>

                {error && (
                    <div style={{ marginBottom: 8, fontSize: 12, color: '#b91c1c' }}>
                        {error}
                    </div>
                )}

                {tasks.length === 0 ? (
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                        아직 등록된 할 일이 없습니다. Plan 페이지에서 학습 계획을 생성하고{' '}
                        <b>Tasks에 반영</b>을 눌러 보세요.
                    </div>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: 12,
                        }}
                    >
                        {(['todo', 'doing', 'done'] as const).map((status) => (
                            <div key={status}>
                                <div
                                    style={{
                                        fontSize: 13,
                                        fontWeight: 600,
                                        marginBottom: 4,
                                    }}
                                >
                                    {status === 'todo'
                                        ? '할 일'
                                        : status === 'doing'
                                        ? '진행 중'
                                        : '완료'}
                                </div>
                                <div style={{ display: 'grid', gap: 6 }}>
                                    {grouped[status].map((t) => (
                                        <div
                                            key={t.id}
                                            style={{
                                                borderRadius: 10,
                                                border: '1px solid #e5e7eb',
                                                padding: 8,
                                                background: '#f9fafb',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: 8,
                                                cursor: 'pointer',
                                            }}
                                            onClick={() => onToggleStatus(t)}
                                        >
                                            <div>
                                                <div
                                                    style={{
                                                        fontWeight: 500,
                                                        fontSize: 13,
                                                        color: '#111827',
                                                    }}
                                                >
                                                    {t.title}
                                                </div>
                                                <div
                                                    style={{
                                                        fontSize: 12,
                                                        color: '#6b7280',
                                                        marginTop: 2,
                                                    }}
                                                >
                                                    마감일: {t.due || '-'} / 예상 {t.estHours}시간
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(ev) => {
                                                    ev.stopPropagation();
                                                    onDelete(t);
                                                }}
                                                style={{
                                                    padding: '4px 8px',
                                                    borderRadius: 999,
                                                    border: '1px solid #ef4444',
                                                    background: '#ef4444',
                                                    color: '#ffffff',
                                                    fontSize: 11,
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                삭제
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
