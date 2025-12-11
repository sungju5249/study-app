// src/pages/Exams.tsx
import { useEffect, useState } from 'react';
import { useAppStore } from '../store';
import {
    apiFetchExams,
    apiCreateExam,
    apiUpdateExam,
    apiDeleteExam,
} from '../lib/api';

export default function ExamsPage() {
    const { exams, addExam, updateExam, removeExam, setExams, setCurrentExam } =
        useAppStore();

    const [title, setTitle] = useState('정보처리기사 1차');
    const [date, setDate] = useState('2025-12-07');
    const [targetHours, setTargetHours] = useState(100);

    const [loadingList, setLoadingList] = useState(false);
    const [creating, setCreating] = useState(false);
    const [syncError, setSyncError] = useState<string | null>(null);

    useEffect(() => {
        const run = async () => {
            setLoadingList(true);
            setSyncError(null);
            try {
                const serverExams = await apiFetchExams();
                if (serverExams.length > 0) {
                    setExams(serverExams);
                }
            } catch (err: any) {
                console.error(err);
                setSyncError(err?.message ?? String(err));
            } finally {
                setLoadingList(false);
            }
        };
        run();
    }, [setExams]);

    const onAdd = async () => {
        if (!title.trim()) {
            alert('시험명을 입력하세요.');
            return;
        }
        if (!date) {
            alert('시험일을 선택하세요.');
            return;
        }
        if (!Number.isFinite(targetHours) || targetHours <= 0) {
            alert('목표 시간은 1 이상이어야 합니다.');
            return;
        }

        setCreating(true);
        setSyncError(null);
        try {
            const created = await apiCreateExam({
                title: title.trim(),
                date,
                targetHours,
                tags: ['필기'],
            });

            addExam(created);
            setCurrentExam(created.id);
        } catch (err: any) {
            console.error(err);
            alert('시험 생성 중 오류가 발생했습니다: ' + (err?.message ?? String(err)));
            setSyncError(err?.message ?? String(err));
        } finally {
            setCreating(false);
        }
    };

    const onQuickEdit = async (id: string) => {
        const exam = exams.find((e) => e.id === id);
        if (!exam) return;

        const newTitle = exam.title.endsWith('(수정)')
            ? exam.title
            : exam.title + ' (수정)';

        try {
            const updated = await apiUpdateExam(id, { title: newTitle });
            updateExam(id, { title: updated.title });
        } catch (err: any) {
            console.error(err);
            alert('수정 중 오류가 발생했습니다: ' + (err?.message ?? String(err)));
        }
    };

    const onDelete = async (id: string) => {
        const exam = exams.find((e) => e.id === id);
        if (!exam) return;
        if (!window.confirm(`"${exam.title}" 시험을 삭제하시겠습니까?`)) return;

        try {
            await apiDeleteExam(id);
            removeExam(id);
        } catch (err: any) {
            console.error(err);
            alert('삭제 중 오류가 발생했습니다: ' + (err?.message ?? String(err)));
        }
    };

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Exams</h2>

            {loadingList && (
                <div style={{ fontSize: 13, color: '#6b7280' }}>
                    서버에서 시험 목록을 불러오는 중입니다...
                </div>
            )}
            {syncError && (
                <div style={{ fontSize: 13, color: '#b91c1c' }}>
                    서버 동기화 에러: {syncError}
                </div>
            )}

            {/* 시험 추가 폼 */}
            <section
                style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: 12,
                    padding: 16,
                    background: '#ffffff',
                    display: 'grid',
                    gap: 8,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <h3 style={{ margin: 0, fontSize: 16 }}>시험 추가</h3>
                <label style={{ fontSize: 13 }}>
                    시험명
                    <input
                        style={{
                            width: '100%',
                            marginTop: 4,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d1d5db',
                            fontSize: 13,
                        }}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </label>
                <label style={{ fontSize: 13 }}>
                    시험일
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
                    목표 시간(시간)
                    <input
                        type="number"
                        min={1}
                        value={targetHours}
                        onChange={(e) => setTargetHours(Number(e.target.value))}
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
                    disabled={creating}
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
                    {creating ? '생성 중...' : '시험 추가'}
                </button>
            </section>

            {/* 시험 목록 */}
            <section
                style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: 12,
                    padding: 16,
                    background: '#ffffff',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <h3 style={{ margin: 0, fontSize: 16 }}>시험 목록</h3>
                {exams.length === 0 ? (
                    <div style={{ fontSize: 13, color: '#6b7280', marginTop: 8 }}>
                        등록된 시험이 없습니다.
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                        {exams.map((e) => (
                            <div
                                key={e.id}
                                style={{
                                    border: '1px solid #e5e7eb',
                                    borderRadius: 10,
                                    padding: 10,
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 8,
                                    background: '#f9fafb',
                                }}
                            >
                                <div style={{ display: 'grid', gap: 4 }}>
                                    <div style={{ fontWeight: 500, color: '#111827' }}>
                                        {e.title}
                                    </div>
                                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                                        시험일 {e.date} · 목표 {e.targetHours}시간
                                    </div>
                                    {e.tags && e.tags.length > 0 && (
                                        <div style={{ fontSize: 11, color: '#9ca3af' }}>
                                            태그: {e.tags.join(', ')}
                                        </div>
                                    )}
                                </div>
                                <div style={{ display: 'flex', gap: 6 }}>
                                    <button
                                        style={{
                                            padding: '6px 10px',
                                            borderRadius: 999,
                                            border: '1px solid #e5e7eb',
                                            background: '#ffffff',
                                            fontSize: 12,
                                            cursor: 'pointer',
                                        }}
                                        onClick={() => onQuickEdit(e.id)}
                                    >
                                        빠른수정
                                    </button>
                                    <button
                                        style={{
                                            padding: '6px 10px',
                                            borderRadius: 999,
                                            border: '1px solid #fecaca',
                                            background: '#fee2e2',
                                            fontSize: 12,
                                            cursor: 'pointer',
                                            color: '#b91c1c',
                                        }}
                                        onClick={() => onDelete(e.id)}
                                    >
                                        삭제
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
