// src/pages/Tasks.tsx
import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store';
import {
    apiFetchTasks,
    apiCreateTask,
    apiUpdateTask,
    apiDeleteTask,
} from '../lib/api';

type TaskStatus = 'todo' | 'doing' | 'done';

export default function TasksPage() {
    const {
        exams,
        currentExamId,
        tasks,
        setTasks,
        updateTask,
        removeTask,
    } = useAppStore();

    const examId = currentExamId ?? exams[0]?.id;

    const [title, setTitle] = useState('');
    const [estHours, setEstHours] = useState(1);
    const [due, setDue] = useState('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const run = async () => {
            setLoading(true);
            try {
                const serverTasks = await apiFetchTasks();
                setTasks(serverTasks);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [setTasks]);

    const tasksForExam = useMemo(
        () => (examId ? tasks.filter((x) => x.examId === examId) : tasks),
        [tasks, examId]
    );

    const onAdd = async () => {
        if (!examId) {
            alert('먼저 시험을 선택하세요.');
            return;
        }
        if (!title.trim()) {
            alert('제목을 입력하세요.');
            return;
        }

        setSaving(true);
        try {
            const created = await apiCreateTask({
                examId,
                title,
                estHours,
                due: due || undefined,
                status: 'todo',
            });
            setTasks([...tasks, created]);
            setTitle('');
            setEstHours(1);
            setDue('');
        } catch (err) {
            console.error(err);
            alert('생성 실패');
        } finally {
            setSaving(false);
        }
    };

    const onStatusChange = async (taskId: string, status: TaskStatus) => {
        try {
            await apiUpdateTask(taskId, { status });
            updateTask(taskId, { status });
        } catch (err) {
            console.error(err);
            alert('상태 변경 실패');
        }
    };

    const onDelete = async (taskId: string) => {
        try {
            await apiDeleteTask(taskId);
            removeTask(taskId);
        } catch (err) {
            console.error(err);
            alert('삭제 실패');
        }
    };

    if (!examId) {
        return <div>먼저 시험을 추가하거나 선택하세요.</div>;
    }

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Tasks</h2>

            {loading && (
                <div style={{ fontSize: 13, color: '#6b7280' }}>
                    서버에서 할 일을 불러오는 중입니다...
                </div>
            )}

            {/* Task 추가 */}
            <section
                style={{
                    background: '#ffffff',
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                    display: 'grid',
                    gap: 8,
                }}
            >
                <h3 style={{ margin: 0, fontSize: 16 }}>학습 계획 추가</h3>
                <input
                    style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: '1px solid #d1d5db',
                        fontSize: 13,
                    }}
                    placeholder="예: 알고리즘 기출 3회독"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                />

                <label style={{ fontSize: 13 }}>
                    예상 소요 시간(시간)
                    <input
                        type="number"
                        min={1}
                        value={estHours}
                        onChange={(e) => setEstHours(Number(e.target.value))}
                        style={{
                            marginTop: 4,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d1d5db',
                            fontSize: 13,
                        }}
                    />
                </label>

                <label style={{ fontSize: 13 }}>
                    마감일 (선택)
                    <input
                        type="date"
                        value={due}
                        onChange={(e) => setDue(e.target.value)}
                        style={{
                            marginTop: 4,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d1d5db',
                            fontSize: 13,
                        }}
                    />
                </label>

                <button
                    onClick={onAdd}
                    disabled={saving}
                    style={{
                        marginTop: 4,
                        padding: '8px 14px',
                        borderRadius: 999,
                        border: '1px solid #2563eb',
                        background: '#2563eb',
                        color: '#ffffff',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                    }}
                >
                    {saving ? '저장 중...' : '추가'}
                </button>
            </section>

            {/* Task 목록 */}
            <section
                style={{
                    padding: 16,
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <h3 style={{ margin: 0, fontSize: 16 }}>할 일 목록</h3>

                {tasksForExam.length === 0 && (
                    <div style={{ marginTop: 8, fontSize: 13, color: '#6b7280' }}>
                        등록된 계획이 없습니다.
                    </div>
                )}

                {tasksForExam.map((t) => (
                    <div
                        key={t.id}
                        style={{
                            padding: 10,
                            marginTop: 8,
                            border: '1px solid #e5e7eb',
                            borderRadius: 10,
                            background: '#f9fafb',
                        }}
                    >
                        <b style={{ color: '#111827' }}>{t.title}</b>
                        <br />
                        <span style={{ fontSize: 12, color: '#6b7280' }}>
                            예상 {t.estHours ?? 1}시간 · 마감일 {t.due || '-'} · 상태{' '}
                            {t.status ?? 'todo'}
                        </span>

                        <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                            <button
                                onClick={() => onStatusChange(t.id, 'todo')}
                                style={{
                                    padding: '6px 10px',
                                    borderRadius: 999,
                                    border: '1px solid #e5e7eb',
                                    background: '#ffffff',
                                    fontSize: 12,
                                    cursor: 'pointer',
                                }}
                            >
                                대기
                            </button>
                            <button
                                onClick={() => onStatusChange(t.id, 'doing')}
                                style={{
                                    padding: '6px 10px',
                                    borderRadius: 999,
                                    border: '1px solid #e5e7eb',
                                    background: '#e0f2fe',
                                    fontSize: 12,
                                    cursor: 'pointer',
                                }}
                            >
                                진행중
                            </button>
                            <button
                                onClick={() => onStatusChange(t.id, 'done')}
                                style={{
                                    padding: '6px 10px',
                                    borderRadius: 999,
                                    border: '1px solid #bbf7d0',
                                    background: '#dcfce7',
                                    fontSize: 12,
                                    cursor: 'pointer',
                                }}
                            >
                                완료
                            </button>
                            <button
                                onClick={() => onDelete(t.id)}
                                style={{
                                    padding: '6px 10px',
                                    borderRadius: 999,
                                    border: '1px solid #fecaca',
                                    background: '#fee2e2',
                                    fontSize: 12,
                                    cursor: 'pointer',
                                    color: '#b91c1c',
                                }}
                            >
                                삭제
                            </button>
                        </div>
                    </div>
                ))}
            </section>
        </div>
    );
}
