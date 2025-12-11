// src/pages/Logs.tsx
import { FormEvent, useEffect, useState } from 'react';
import { useAppStore } from '../store';
import type { Exam, SessionLog } from '../types';
import { apiFetchLogs, apiCreateLog, apiDeleteLog } from '../lib/api';
import { todayStr } from '../lib/date';

export default function LogsPage() {
    const currentUser = useAppStore((s) => s.currentUser);

    const exams = useAppStore((s) => s.exams);
    const currentExamId = useAppStore((s) => s.currentExamId);
    const logs = useAppStore((s) => s.logs);
    const setLogs = useAppStore((s) => s.setLogs);
    const addLogStore = useAppStore((s) => s.addLog);
    const removeLogStore = useAppStore((s) => s.removeLog);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [date, setDate] = useState(todayStr());
    const [minutes, setMinutes] = useState<number>(60);
    const [note, setNote] = useState('');

    const currentExam: Exam | undefined = exams.find((e) => e.id === currentExamId);

    // 로그인 + 선택된 시험 기준으로 Logs 로딩
    useEffect(() => {
        if (!currentUser) return;
        setLoading(true);
        setError(null);
        apiFetchLogs(
            currentExamId ? { examId: currentExamId } : undefined,
        )
            .then((items: SessionLog[]) => {
                setLogs(items);
            })
            .catch((err: any) => {
                console.error(err);
                setError(err?.message ?? '공부 기록을 불러오는 중 오류가 발생했습니다.');
            })
            .finally(() => setLoading(false));
    }, [currentUser, currentExamId, setLogs]);

    if (!currentUser) {
        return (
            <div style={{ padding: 16 }}>
                <h2>Logs</h2>
                <p style={{ fontSize: 14, color: '#6b7280' }}>
                    공부 기록(Logs)은 로그인 후에 사용할 수 있습니다.
                    상단 메뉴에서 <b>Login</b> 페이지로 이동해 먼저 로그인해 주세요.
                </p>
            </div>
        );
    }

    const onSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!currentExamId) {
            alert('먼저 Exams 페이지에서 시험을 선택해 주세요.');
            return;
        }
        if (!minutes || minutes <= 0) {
            alert('학습 시간을 1분 이상으로 입력해 주세요.');
            return;
        }
        try {
            const created: SessionLog = await apiCreateLog({
                examId: currentExamId,
                date,
                minutes,
                note: note.trim() || undefined,
            });
            addLogStore({
                examId: created.examId,
                date: created.date,
                minutes: created.minutes,
                note: created.note,
            });
            setMinutes(60);
            setNote('');
        } catch (err: any) {
            console.error(err);
            alert(err?.message ?? '공부 기록을 저장하는 중 오류가 발생했습니다.');
        }
    };

    const onDelete = async (log: SessionLog) => {
        if (!window.confirm('이 공부 기록을 삭제하시겠습니까?')) return;
        try {
            await apiDeleteLog(log.id);
            removeLogStore(log.id);
        } catch (err: any) {
            console.error(err);
            alert(err?.message ?? '공부 기록을 삭제하는 중 오류가 발생했습니다.');
        }
    };

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Logs</h2>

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
                    날짜와 학습 시간을 입력해 오늘 공부한 내용을 기록할 수 있습니다.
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
                <h3 style={{ margin: 0, marginBottom: 8, fontSize: 16 }}>새 공부 기록 추가</h3>
                <form
                    onSubmit={onSubmit}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end' }}
                >
                    <label style={{ fontSize: 13 }}>
                        날짜
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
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
                        학습 시간(분)
                        <input
                            type="number"
                            min={1}
                            value={minutes}
                            onChange={(e) => setMinutes(Number(e.target.value))}
                            style={{
                                marginTop: 4,
                                padding: '8px 10px',
                                borderRadius: 8,
                                border: '1px solid #d1d5db',
                                fontSize: 13,
                                width: 140,
                            }}
                        />
                    </label>

                    <label style={{ fontSize: 13, flex: 1, minWidth: 180 }}>
                        메모(선택)
                        <input
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="예: 모의고사 1회분 풀이, 오답 정리"
                            style={{
                                marginTop: 4,
                                padding: '8px 10px',
                                borderRadius: 8,
                                border: '1px solid #d1d5db',
                                fontSize: 13,
                                width: '100%',
                            }}
                        />
                    </label>

                    <button
                        type="submit"
                        style={{
                            padding: '8px 14px',
                            borderRadius: 999,
                            border: '1px solid #10b981',
                            background: '#10b981',
                            color: '#ffffff',
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: 'pointer',
                        }}
                    >
                        기록 추가
                    </button>
                </form>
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
                    <h3 style={{ margin: 0, fontSize: 16 }}>공부 기록 목록</h3>
                    {loading && (
                        <span style={{ fontSize: 12, color: '#6b7280' }}>불러오는 중...</span>
                    )}
                </div>

                {error && (
                    <div style={{ marginBottom: 8, fontSize: 12, color: '#b91c1c' }}>
                        {error}
                    </div>
                )}

                {logs.length === 0 ? (
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                        아직 기록된 공부 로그가 없습니다. 오늘 공부한 내용을 위 폼에서 기록해 보세요.
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: 6 }}>
                        {logs.map((l) => (
                            <div
                                key={l.id}
                                style={{
                                    borderRadius: 10,
                                    border: '1px solid #e5e7eb',
                                    padding: 8,
                                    background: '#f9fafb',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 8,
                                }}
                            >
                                <div>
                                    <div
                                        style={{
                                            fontSize: 13,
                                            fontWeight: 500,
                                            color: '#111827',
                                        }}
                                    >
                                        {l.date} / {l.minutes}분
                                    </div>
                                    {l.note && (
                                        <div
                                            style={{
                                                fontSize: 12,
                                                color: '#6b7280',
                                                marginTop: 2,
                                            }}
                                        >
                                            {l.note}
                                        </div>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onDelete(l)}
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
                )}
            </section>
        </div>
    );
}
