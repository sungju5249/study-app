// src/pages/Plan.tsx
import { useMemo, useState } from 'react';
import { useAppStore } from '../store';
import type { StudyTask } from '../types';
import { generateTasksV1 } from '../lib/curriculum';
import { apiCreateTask } from '../lib/api';

export default function PlanPage() {
    // Zustand 상태 가져오기
    const exams = useAppStore((s) => s.exams);
    const currentExamId = useAppStore((s) => s.currentExamId);
    const addTasks = useAppStore((s) => s.addTasks);
    const weeklyPref = useAppStore((s) => s.prefs.weeklyGoalHours);

    // 현재 선택된 시험 (없으면 첫 번째 시험)
    const exam = useMemo(
        () => exams.find((e) => e.id === currentExamId) ?? exams[0] ?? null,
        [exams, currentExamId],
    );

    // 폼 상태
    const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(
        weeklyPref || 10,
    );
    const [topicsText, setTopicsText] = useState('개념 정리, 기출 풀이, 모의고사');

    // 생성된 학습 계획 미리보기
    const [preview, setPreview] = useState<StudyTask[]>([]);
    const [generating, setGenerating] = useState(false);
    const [applying, setApplying] = useState(false);

    // 쉼표로 나눈 토픽 배열
    const topics = useMemo(
        () =>
            topicsText
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
        [topicsText],
    );

    // 계획 생성 버튼 클릭
    const onGenerate = () => {
        if (!exam) {
            alert('먼저 시험을 선택하거나 추가해 주세요.');
            return;
        }

        if (!weeklyGoalHours || weeklyGoalHours <= 0) {
            alert('주당 학습 가능 시간을 1 이상으로 입력해 주세요.');
            return;
        }

        if (topics.length === 0) {
            alert('최소 1개 이상의 학습 토픽을 쉼표로 구분해서 입력해 주세요.');
            return;
        }

        setGenerating(true);
        try {
            const generated = generateTasksV1({
                examId: exam.id,
                examDate: exam.date,
                targetHours: exam.targetHours,
                weeklyGoalHours,
                topics,
            });
            setPreview(generated);
        } catch (err) {
            console.error(err);
            alert('계획 생성 중 오류가 발생했습니다.');
        } finally {
            setGenerating(false);
        }
    };

    // 생성된 계획을 Tasks에 실제로 반영 (서버 + 전역 상태 동기화)
    const onApplyToTasks = async () => {
        if (!exam) return;
        if (preview.length === 0) {
            alert('먼저 계획을 생성해 주세요.');
            return;
        }

        if (
            !window.confirm(
                `생성된 계획 ${preview.length}개를 Tasks에 추가하시겠습니까? (서버에도 저장됩니다)`,
            )
        ) {
            return;
        }

        setApplying(true);
        try {
            // 혹시 생성된 계획에 examId가 비어 있어도 현재 시험으로 맞춰줍니다.
            const normalized = preview.map((t) => ({ ...t, examId: exam.id }));

            const created: StudyTask[] = [];

            // 하나씩 서버에 저장하면서, 서버가 돌려준 Task를 모아줍니다.
            for (const t of normalized) {
                const saved = await apiCreateTask({
                    examId: t.examId,
                    title: t.title,
                    estHours: t.estHours,
                    due: t.due,
                    status: t.status ?? 'todo',
                });
                created.push(saved);
            }

            // 서버 기준 Task 목록을 전역 상태에 추가합니다.
            addTasks(created);
            setPreview([]);
            alert('서버와 Tasks 페이지에 학습 계획이 추가되었습니다.');
        } catch (err) {
            console.error(err);
            alert('Tasks에 반영하는 중 오류가 발생했습니다.');
        } finally {
            setApplying(false);
        }
    };

    // 시험이 하나도 없을 때
    if (!exam) {
        return (
            <div style={{ padding: 16 }}>
                먼저 <b>Exams</b> 페이지에서 시험을 추가해 주세요.
            </div>
        );
    }

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Plan</h2>

            {/* 설명 카드 */}
            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                    fontSize: 14,
                }}
            >
                <div style={{ marginBottom: 4 }}>
                    <b>{exam.title}</b> 시험에 대한 자동 학습 계획을 생성합니다.
                </div>
                <div style={{ color: '#6b7280', fontSize: 13 }}>
                    시험일({exam.date})과 목표 학습 시간({exam.targetHours}
                    시간)을 기준으로 남은 기간을 계산한 뒤, 주당 학습 가능 시간과
                    토픽 정보를 이용해 일일 학습 계획을 만들어 줍니다.
                </div>
            </section>

            {/* 입력 설정 카드 */}
            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                    display: 'grid',
                    gap: 8,
                }}
            >
                <h3 style={{ margin: 0, fontSize: 16 }}>입력 설정</h3>

                <label style={{ fontSize: 13 }}>
                    주당 학습 가능 시간(시간)
                    <input
                        type="number"
                        min={1}
                        value={weeklyGoalHours}
                        onChange={(e) => setWeeklyGoalHours(Number(e.target.value))}
                        style={{
                            marginTop: 4,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d1d5db',
                            fontSize: 13,
                            width: 160,
                        }}
                    />
                </label>

                <label style={{ fontSize: 13 }}>
                    주요 학습 토픽 (쉼표로 구분)
                    <input
                        value={topicsText}
                        onChange={(e) => setTopicsText(e.target.value)}
                        placeholder="예: 개념 정리, 기출 풀이, 모의고사"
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
                    onClick={onGenerate}
                    disabled={generating}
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
                        width: 140,
                    }}
                >
                    {generating ? '계획 생성 중...' : '계획 생성'}
                </button>
            </section>

            {/* 미리보기 + Tasks 반영 카드 */}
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
                    <h3 style={{ margin: 0, fontSize: 16 }}>생성된 계획 미리보기</h3>
                    <button
                        onClick={onApplyToTasks}
                        disabled={applying || preview.length === 0}
                        style={{
                            padding: '8px 14px',
                            borderRadius: 999,
                            border: '1px solid #10b981',
                            background:
                                applying || preview.length === 0
                                    ? '#e5e7eb'
                                    : '#10b981',
                            color:
                                applying || preview.length === 0
                                    ? '#9ca3af'
                                    : '#ffffff',
                            fontSize: 13,
                            fontWeight: 500,
                            cursor:
                                applying || preview.length === 0
                                    ? 'not-allowed'
                                    : 'pointer',
                        }}
                    >
                        {applying ? '반영 중...' : 'Tasks에 반영'}
                    </button>
                </div>

                {preview.length === 0 ? (
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                        아직 생성된 계획이 없습니다. 위에서 설정을 입력한 뒤{' '}
                        <b>“계획 생성”</b> 버튼을 눌러 보세요.
                    </div>
                ) : (
                    <div style={{ fontSize: 13, color: '#374151' }}>
                        총 <b>{preview.length}개</b>의 일일 학습 계획이 생성되었습니다.
                        아래 목록을 확인한 뒤, 마음에 들면 우측 상단의{' '}
                        <b>“Tasks에 반영”</b> 버튼을 눌러 실제 할 일 목록에 추가할 수
                        있습니다.
                        <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
                            {preview.map((t) => (
                                <div
                                    key={t.id}
                                    style={{
                                        border: '1px solid #e5e7eb',
                                        borderRadius: 10,
                                        padding: 8,
                                        background: '#f9fafb',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: 8,
                                    }}
                                >
                                    <div>
                                        <div style={{ fontWeight: 500, color: '#111827' }}>
                                            {t.title}
                                        </div>
                                        <div
                                            style={{
                                                fontSize: 12,
                                                color: '#6b7280',
                                                marginTop: 2,
                                            }}
                                        >
                                            마감일: {t.due} / 예상 {t.estHours}시간
                                        </div>
                                    </div>
                                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                                        상태: {t.status ?? 'todo'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}
