// src/pages/Exams.tsx
import { useEffect, useState, FormEvent } from 'react';
import { useAppStore } from '../store';
import type { Exam } from '../types';
import {
    apiFetchExams,
    apiCreateExam,
    apiUpdateExam,
    apiDeleteExam,
} from '../lib/api';

export default function ExamsPage() {
    const currentUser = useAppStore((s) => s.currentUser);

    const exams = useAppStore((s) => s.exams);
    const currentExamId = useAppStore((s) => s.currentExamId);
    const setExams = useAppStore((s) => s.setExams);
    const addExam = useAppStore((s) => s.addExam);
    const updateExamStore = useAppStore((s) => s.updateExam);
    const removeExamStore = useAppStore((s) => s.removeExam);
    const setCurrentExam = useAppStore((s) => s.setCurrentExam);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [title, setTitle] = useState('');
    const [date, setDate] = useState('');
    const [targetHours, setTargetHours] = useState<number>(100);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingTitle, setEditingTitle] = useState('');
    const [editingDate, setEditingDate] = useState('');
    const [editingTargetHours, setEditingTargetHours] = useState<number>(100);

    // 로그인된 유저 기준으로 시험 목록 불러오기
    useEffect(() => {
        if (!currentUser) {
            // 로그아웃 상태에서는 데이터 표시하지 않음
            return;
        }
        setLoading(true);
        setError(null);
        apiFetchExams()
            .then((items: Exam[]) => {
                setExams(items);
            })
            .catch((err: any) => {
                console.error(err);
                setError(err?.message ?? '시험 목록을 불러오는 중 오류가 발생했습니다.');
            })
            .finally(() => setLoading(false));
    }, [currentUser, setExams]);

    if (!currentUser) {
        return (
            <div style={{ padding: 16 }}>
                <h2>Exams</h2>
                <p style={{ fontSize: 14, color: '#6b7280' }}>
                    시험 관리 기능은 로그인 후에 사용할 수 있습니다.
                    상단 메뉴에서 <b>Login</b> 페이지로 이동해 먼저 로그인해 주세요.
                </p>
            </div>
        );
    }

    const onSubmitNew = async (e: FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !date.trim()) {
            alert('시험 이름과 시험일을 입력해 주세요.');
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const created: Exam = await apiCreateExam({
                title: title.trim(),
                date: date.trim(),
                targetHours,
                tags: [],
            });
            addExam(created);
            setTitle('');
            setDate('');
            setTargetHours(100);
        } catch (err: any) {
            console.error(err);
            setError(err?.message ?? '시험을 추가하는 중 오류가 발생했습니다.');
        } finally {
            setSaving(false);
        }
    };

    const startEdit = (exam: Exam) => {
        setEditingId(exam.id);
        setEditingTitle(exam.title);
        setEditingDate(exam.date);
        setEditingTargetHours(exam.targetHours);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditingTitle('');
        setEditingDate('');
        setEditingTargetHours(100);
    };

    const applyEdit = async () => {
        if (!editingId) return;
        if (!editingTitle.trim() || !editingDate.trim()) {
            alert('시험 이름과 시험일을 입력해 주세요.');
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const updated: Exam = await apiUpdateExam(editingId, {
                title: editingTitle.trim(),
                date: editingDate.trim(),
                targetHours: editingTargetHours,
            });
            updateExamStore(editingId, updated);
            cancelEdit();
        } catch (err: any) {
            console.error(err);
            setError(err?.message ?? '시험 정보를 수정하는 중 오류가 발생했습니다.');
        } finally {
            setSaving(false);
        }
    };

    const onDelete = async (id: string) => {
        if (!window.confirm('정말로 이 시험을 삭제하시겠습니까? 관련 Tasks/Logs도 함께 사라집니다.')) {
            return;
        }
        setSaving(true);
        setError(null);
        try {
            await apiDeleteExam(id);
            removeExamStore(id);
        } catch (err: any) {
            console.error(err);
            setError(err?.message ?? '시험을 삭제하는 중 오류가 발생했습니다.');
        } finally {
            setSaving(false);
        }
    };

    const onSelectExam = (id: string) => {
        setCurrentExam(id);
    };

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Exams</h2>

            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <h3 style={{ margin: 0, marginBottom: 8, fontSize: 16 }}>새 시험 추가</h3>
                <form
                    onSubmit={onSubmitNew}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end' }}
                >
                    <label style={{ fontSize: 13 }}>
                        시험 이름
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            style={{
                                marginTop: 4,
                                padding: '8px 10px',
                                borderRadius: 8,
                                border: '1px solid #d1d5db',
                                fontSize: 13,
                                minWidth: 160,
                            }}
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
                        목표 학습 시간(시간)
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
                                width: 120,
                            }}
                        />
                    </label>

                    <button
                        type="submit"
                        disabled={saving}
                        style={{
                            padding: '8px 14px',
                            borderRadius: 999,
                            border: '1px solid #2563eb',
                            background: saving ? '#9ca3af' : '#2563eb',
                            color: '#ffffff',
                            fontSize: 13,
                            fontWeight: 500,
                            cursor: saving ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {saving ? '저장 중...' : '추가'}
                    </button>
                </form>

                {error && (
                    <div style={{ marginTop: 8, fontSize: 12, color: '#b91c1c' }}>{error}</div>
                )}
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
                    <h3 style={{ margin: 0, fontSize: 16 }}>시험 목록</h3>
                    {loading && (
                        <span style={{ fontSize: 12, color: '#6b7280' }}>불러오는 중...</span>
                    )}
                </div>

                {exams.length === 0 ? (
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                        아직 등록된 시험이 없습니다. 위 폼을 통해 시험을 추가해 보세요.
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: 8 }}>
                        {exams.map((e) =>
                            editingId === e.id ? (
                                <div
                                    key={e.id}
                                    style={{
                                        borderRadius: 10,
                                        border: '1px solid #e5e7eb',
                                        padding: 8,
                                        background: '#f9fafb',
                                        display: 'grid',
                                        gap: 4,
                                    }}
                                >
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                        <input
                                            value={editingTitle}
                                            onChange={(ev) => setEditingTitle(ev.target.value)}
                                            style={{
                                                flex: 1,
                                                minWidth: 160,
                                                padding: '6px 8px',
                                                borderRadius: 8,
                                                border: '1px solid #d1d5db',
                                                fontSize: 13,
                                            }}
                                        />
                                        <input
                                            type="date"
                                            value={editingDate}
                                            onChange={(ev) => setEditingDate(ev.target.value)}
                                            style={{
                                                padding: '6px 8px',
                                                borderRadius: 8,
                                                border: '1px solid #d1d5db',
                                                fontSize: 13,
                                            }}
                                        />
                                        <input
                                            type="number"
                                            min={1}
                                            value={editingTargetHours}
                                            onChange={(ev) =>
                                                setEditingTargetHours(Number(ev.target.value))
                                            }
                                            style={{
                                                width: 120,
                                                padding: '6px 8px',
                                                borderRadius: 8,
                                                border: '1px solid #d1d5db',
                                                fontSize: 13,
                                            }}
                                        />
                                    </div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            gap: 8,
                                            justifyContent: 'flex-end',
                                            marginTop: 4,
                                        }}
                                    >
                                        <button
                                            type="button"
                                            onClick={cancelEdit}
                                            style={{
                                                padding: '6px 10px',
                                                borderRadius: 999,
                                                border: '1px solid #d1d5db',
                                                background: '#ffffff',
                                                fontSize: 12,
                                                cursor: 'pointer',
                                            }}
                                        >
                                            취소
                                        </button>
                                        <button
                                            type="button"
                                            onClick={applyEdit}
                                            disabled={saving}
                                            style={{
                                                padding: '6px 10px',
                                                borderRadius: 999,
                                                border: '1px solid #10b981',
                                                background: saving ? '#9ca3af' : '#10b981',
                                                color: '#ffffff',
                                                fontSize: 12,
                                                cursor: saving ? 'not-allowed' : 'pointer',
                                            }}
                                        >
                                            저장
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    key={e.id}
                                    style={{
                                        borderRadius: 10,
                                        border: '1px solid #e5e7eb',
                                        padding: 8,
                                        background:
                                            currentExamId === e.id ? '#eef2ff' : '#f9fafb',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: 8,
                                        cursor: 'pointer',
                                    }}
                                    onClick={() => onSelectExam(e.id)}
                                >
                                    <div>
                                        <div
                                            style={{
                                                fontWeight: 500,
                                                color: '#111827',
                                                marginBottom: 2,
                                            }}
                                        >
                                            {e.title}
                                        </div>
                                        <div
                                            style={{
                                                fontSize: 12,
                                                color: '#6b7280',
                                            }}
                                        >
                                            시험일: {e.date} / 목표 {e.targetHours}시간
                                        </div>
                                    </div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            gap: 6,
                                            fontSize: 12,
                                        }}
                                        onClick={(ev) => ev.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => startEdit(e)}
                                            style={{
                                                padding: '4px 8px',
                                                borderRadius: 999,
                                                border: '1px solid #d1d5db',
                                                background: '#ffffff',
                                                cursor: 'pointer',
                                            }}
                                        >
                                            수정
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDelete(e.id)}
                                            style={{
                                                padding: '4px 8px',
                                                borderRadius: 999,
                                                border: '1px solid #ef4444',
                                                background: '#ef4444',
                                                color: '#ffffff',
                                                cursor: 'pointer',
                                            }}
                                        >
                                            삭제
                                        </button>
                                    </div>
                                </div>
                            ),
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}
