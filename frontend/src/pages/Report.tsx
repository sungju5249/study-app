// src/pages/Report.tsx
import { useMemo } from 'react';
import { useAppStore } from '../store';
import { todayStr } from '../lib/date';

type TaskStatus = 'todo' | 'doing' | 'done';

function parseDate(d: string) {
    return new Date(d + 'T00:00:00');
}

function diffDays(from: Date, to: Date) {
    const ms = to.getTime() - from.getTime();
    return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export default function ReportPage() {
    const exams = useAppStore((s) => s.exams);
    const currentExamId = useAppStore((s) => s.currentExamId);
    const tasks = useAppStore((s) => s.tasks);
    const logs = useAppStore((s) => s.logs);

    const exam =
        exams.find((e) => e.id === currentExamId) ?? exams[0] ?? null;

    const today = useMemo(() => parseDate(todayStr()), []);

    const tasksForExam = useMemo(
        () => (exam ? tasks.filter((t) => t.examId === exam.id) : []),
        [tasks, exam]
    );
    const logsForExam = useMemo(
        () => (exam ? logs.filter((l) => l.examId === exam.id) : []),
        [logs, exam]
    );

    const totalMinutes = useMemo(
        () => logsForExam.reduce((sum, l) => sum + l.minutes, 0),
        [logsForExam]
    );
    const totalHours = useMemo(
        () => Number((totalMinutes / 60).toFixed(1)),
        [totalMinutes]
    );

    const targetHours = exam?.targetHours ?? 0;
    const progressPercent =
        targetHours > 0
            ? Math.min(100, Math.round((totalHours / targetHours) * 100))
            : 0;

    const totalTasks = tasksForExam.length;
    const doneTasks = tasksForExam.filter(
        (t) => (t.status as TaskStatus) === 'done'
    ).length;
    const doingTasks = tasksForExam.filter(
        (t) => (t.status as TaskStatus) === 'doing'
    ).length;
    const todoTasks = totalTasks - doneTasks - doingTasks;

    const taskDonePercent =
        totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const daysLeft = useMemo(() => {
        if (!exam?.date) return null;
        const dExam = parseDate(exam.date);
        return diffDays(today, dExam);
    }, [exam, today]);

    const remainingHours =
        targetHours > 0 ? Math.max(0, targetHours - totalHours) : 0;

    const recommendedDailyHours =
        daysLeft && daysLeft > 0 && remainingHours > 0
            ? Number((remainingHours / daysLeft).toFixed(1))
            : 0;

    if (!exam) {
        return (
            <div style={{ padding: 16 }}>
                먼저 Exams 페이지에서 시험을 추가한 뒤, 상단에서 시험을 선택하세요.
            </div>
        );
    }

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>학습 리포트</h2>

            {/* 기본 정보 */}
            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    display: 'grid',
                    gap: 4,
                    fontSize: 14,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <div>
                    <b>시험명</b> : {exam.title}
                </div>
                <div>
                    <b>시험일</b> : {exam.date}{' '}
                    {daysLeft !== null && (
                        <span style={{ opacity: 0.8 }}>
                            ({daysLeft > 0
                                ? `D-${daysLeft}`
                                : daysLeft === 0
                                    ? '오늘 시험일'
                                    : `시험일이 ${Math.abs(daysLeft)}일 지났습니다`}
                            )
                        </span>
                    )}
                </div>
                <div>
                    <b>목표 학습 시간</b> :{' '}
                    {targetHours > 0 ? `${targetHours}시간` : '설정되지 않음'}
                </div>
                <div>
                    <b>현재까지 누적 학습 시간</b> : {totalHours}시간
                </div>
                {targetHours > 0 && (
                    <div>
                        <b>목표 달성률</b> : {progressPercent}% ({totalHours} /{' '}
                        {targetHours}시간)
                    </div>
                )}
            </section>

            {/* 분석 요약 문장 */}
            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    display: 'grid',
                    gap: 8,
                    fontSize: 14,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <h3 style={{ margin: 0, fontSize: 16 }}>요약 분석</h3>

                <p style={{ margin: 0 }}>
                    현재 <b>{exam.title}</b> 시험을 준비하면서 총{' '}
                    <b>{totalHours}시간</b>을 공부했습니다.
                    {targetHours > 0 && (
                        <>
                            {' '}
                            설정한 목표는 <b>{targetHours}시간</b>이며, 현재 기준으로{' '}
                            <b>{progressPercent}%</b>만큼 달성한 상태입니다.
                        </>
                    )}
                </p>

                {daysLeft !== null && daysLeft > 0 && (
                    <p style={{ margin: 0 }}>
                        시험일까지는 대략 <b>{daysLeft}일</b>이 남아 있습니다.
                        {targetHours > 0 && remainingHours > 0 && (
                            <>
                                {' '}
                                목표를 모두 채우려면 앞으로 최소 <b>{remainingHours}시간</b>을
                                더 공부해야 하며, 하루 평균으로 환산하면{' '}
                                <b>{recommendedDailyHours}시간</b> 정도의 학습이 필요합니다.
                            </>
                        )}
                    </p>
                )}

                {daysLeft !== null && daysLeft <= 0 && (
                    <p style={{ margin: 0 }}>
                        시험일이 이미 지났거나 바로 오늘이 시험일입니다. 지금까지의
                        학습량(<b>{totalHours}시간</b>)을 바탕으로 복습 위주 또는 다음
                        회차를 준비하는 전략을 세워보는 것이 좋습니다.
                    </p>
                )}

                {totalTasks > 0 ? (
                    <p style={{ margin: 0 }}>
                        현재 이 시험과 연결된 학습 계획은 총 <b>{totalTasks}개</b>이며,
                        이 중 <b>{doneTasks}개</b>를 완료했습니다. 완료율은{' '}
                        <b>{taskDonePercent}%</b>이며, 진행 중인 항목은{' '}
                        <b>{doingTasks}개</b>, 아직 시작하지 않은 항목은{' '}
                        <b>{todoTasks}개</b>입니다.
                    </p>
                ) : (
                    <p style={{ margin: 0 }}>
                        아직 이 시험과 연결된 학습 계획(Task)이 없습니다. Plan 또는
                        Tasks 페이지에서 구체적인 학습 계획을 등록해두면, 리포트에서
                        진행 상황을 더 명확하게 파악할 수 있습니다.
                    </p>
                )}
            </section>

            {/* 추천 액션 */}
            <section
                style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e5e7eb',
                    padding: 16,
                    display: 'grid',
                    gap: 6,
                    fontSize: 14,
                    boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
            >
                <h3 style={{ margin: 0, fontSize: 16 }}>다음 학습 전략 제안</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {targetHours > 0 && remainingHours > 0 && daysLeft && daysLeft > 0 ? (
                        <>
                            <li>
                                남은 기간 동안 최소 <b>하루 {recommendedDailyHours}시간</b>씩
                                공부하면 목표 시간을 채울 수 있습니다. 일정이 여유롭지 않다면
                                주말에 여분의 시간을 확보하는 것도 좋습니다.
                            </li>
                            <li>
                                Tasks 페이지에서 <b>중요도 높은 과제부터 완료 처리</b>하도록
                                정렬하고, 진행 중인 항목은 매일 조금씩이라도 진척이 나도록
                                작은 단위로 쪼개는 것을 추천합니다.
                            </li>
                        </>
                    ) : (
                        <>
                            <li>
                                먼저 Exams 페이지에서 <b>목표 학습 시간과 시험일</b>을
                                설정해두면, 남은 기간에 필요한 학습량을 더 정확하게 계산할 수
                                있습니다.
                            </li>
                        </>
                    )}
                    <li>
                        Logs 페이지를 활용해 실제로 공부한 시간을 꾸준히 기록하면,
                        Dashboard와 리포트에서 <b>습관과 패턴을 객관적으로 확인</b>할 수
                        있습니다.
                    </li>
                </ul>
            </section>
        </div>
    );
}
