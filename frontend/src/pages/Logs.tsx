// src/pages/Logs.tsx
import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store';
import { todayStr } from '../lib/date';
import { apiFetchLogs, apiCreateLog, apiDeleteLog } from '../lib/api';

export default function LogsPage() {
    const { exams, logs, setLogs, currentExamId } = useAppStore();
    const examId = currentExamId ?? exams[0]?.id;

    const [date, setDate] = useState(todayStr());
    const [minutes, setMinutes] = useState(60);
    const [note, setNote] = useState('');

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [syncError, setSyncError] = useState<string | null>(null);

    useEffect(() => {
        const run = async () => {
            setLoading(true);
            setSyncError(null);
            try {
                const serverLogs = await apiFetchLogs();
                setLogs(serverLogs);
            } catch (err: any) {
                console.error(err);
                setSyncError(err?.message ?? String(err));
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [setLogs]);

    const logsForExam = useMemo(
        () => (examId ? logs.filter((l) => l.examId === examId) : logs),
        [logs, examId]
    );

    const totalHours = useMemo(
        () =>
            Number(
                (logsForExam.reduce((a, b) => a + b.minutes, 0) / 60).toFixed(1)
            ),
        [logsForExam]
    );

    const onAdd = async () => {
        if (!examId) {
            alert('먼저 Exams에서 시험을 추가하고, 상단에서 시험을 선택하세요.');
            return;
        }
        if (minutes <= 0) {
            alert('분(minute)은 1 이상이어야 합니다.');
            return;
        }

        setSaving(true);
        setSyncError(null);
        try {
            const created = await apiCreateLog({
                examId,
                date,
                minutes,
                note: note.trim() || undefined,
            });
            setLogs([...logs, created]);
            setNote('');
        } catch (err: any) {
            console.error(err);
            alert('로그 저장 중 오류가 발생했습니다: ' + (err?.message ?? String(err)));
            setSyncError(err?.message ?? String(err));
        } finally {
            setSaving(false);
        }
    };

    const onDelete = async (id: string) => {
        try {
            await apiDeleteLog(id);
            setLogs(logs.filter((l) => (l.id === undefined ? true : l.id !== id)));
        } catch (err: any) {
            console.error(err);
            alert('삭제 중 오류가 발생했습니다: ' + (err?.message ?? String(err)));
        }
    };

    if (!examId && exams.length === 0) {
        return <div>먼저 Exams에서 시험을 추가한 뒤, 상단에서 시험을 선택하세요.</div>;
    }

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Logs</h2>

            {loading && (
                <div style={{ fontSize: 13, color: '#6b7280' }}>
                    서버에서 로그를 불러오는 중입니다...
                </div>
            )}
            {syncError && (
                <div style={{ fontSize: 13, color: '#b91c1c' }}>
                    서버 동기화 에러: {syncError}
                </div>
            )}

            <section
                style={{
                    display: 'grid',
                    gap: 8,
                    padding: 16,
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        style={{
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d1d5db',
                            fontSize: 13,
                        }}
                    />
                    <input
                        type="number"
                        min={1}
                        value={minutes}
                        onChange={(e) => setMinutes(Number(e.target.value))}
                        placeholder="학습 시간(분)"
                        style={{
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d1d5db',
                            fontSize: 13,
                            width: 140,
                        }}
                    />
                    <input
                        style={{
                            flex: 1,
                            minWidth: 180,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d1d5db',
                            fontSize: 13,
                        }}
                        placeholder="메모(선택)"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                    />
                    <button
                        onClick={onAdd}
                        disabled={saving}
                        style={{
                            padding: '8px 14px',
                            borderRadius: 999,
                            border: '1px solid #2563eb',
                            background: '#2563eb',
                            color: '#ffffff',
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {saving ? '저장 중...' : '기록 추가'}
                    </button>
                </div>

                <div style={{ fontSize: 13, color: '#6b7280' }}>
                    총 기록: {logsForExam.length}건 / 누적 {totalHours}시간
                </div>
            </section>

            <section
                style={{
                    padding: 16,
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                {logsForExam
                    .slice()
                    .reverse()
                    .map((l) => (
                        <div
                            key={l.id}
                            style={{
                                border: '1px solid #e5e7eb',
                                borderRadius: 10,
                                padding: 10,
                                marginBottom: 8,
                                background: '#f9fafb',
                            }}
                        >
                            <div>
                                <b style={{ color: '#111827' }}>{l.date}</b> — {l.minutes}분
                            </div>
                            {l.note ? (
                                <div style={{ opacity: 0.85, fontSize: 13 }}>{l.note}</div>
                            ) : null}
                            <button
                                onClick={() => onDelete(l.id)}
                                style={{
                                    marginTop: 4,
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
                    ))}
            </section>
        </div>
    );
}
