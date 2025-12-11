// src/pages/Dashboard.tsx
import { useMemo } from 'react';
import { useAppStore } from '../store';
import { todayStr } from '../lib/date';

type TaskStatus = 'todo' | 'doing' | 'done';

function parseDate(d: string) {
    return new Date(d + 'T00:00:00');
}

function getWeekRange(baseDate: Date) {
    const day = baseDate.getDay();
    const diffToMonday = (day + 6) % 7;
    const start = new Date(baseDate);
    start.setDate(start.getDate() - diffToMonday);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start, end };
}

function isWithin(dateStr: string, start: Date, end: Date) {
    const d = parseDate(dateStr);
    return d >= start && d <= end;
}

export default function DashboardPage() {
    const exams = useAppStore((s) => s.exams);
    const currentExamId = useAppStore((s) => s.currentExamId);
    const tasks = useAppStore((s) => s.tasks);
    const logs = useAppStore((s) => s.logs);

    const exam =
        exams.find((e) => e.id === currentExamId) ?? exams[0] ?? null;

    const today = useMemo(() => parseDate(todayStr()), []);
    const thisWeek = useMemo(() => getWeekRange(today), [today]);

    const tasksForExam = useMemo(
        () => (exam ? tasks.filter((t) => t.examId === exam.id) : []),
        [tasks, exam]
    );

    const logsForExam = useMemo(
        () => (exam ? logs.filter((l) => l.examId === exam.id) : []),
        [logs, exam]
    );

    const totalHours = useMemo(
        () =>
            Number(
                (logsForExam.reduce((sum, l) => sum + l.minutes, 0) / 60).toFixed(1)
            ),
        [logsForExam]
    );

    const weeklyHours = useMemo(() => {
        const weeklyMinutes = logsForExam
            .filter((l) => isWithin(l.date, thisWeek.start, thisWeek.end))
            .reduce((sum, l) => sum + l.minutes, 0);
        return Number((weeklyMinutes / 60).toFixed(1));
    }, [logsForExam, thisWeek]);

    const targetHours = exam?.targetHours ?? 0;
    const progressPercent =
        targetHours > 0 ? Math.min(100, Math.round((totalHours / targetHours) * 100)) : 0;

    const totalTasks = tasksForExam.length;
    const doneTasks = tasksForExam.filter(
        (t) => (t.status as TaskStatus) === 'done'
    ).length;
    const taskDonePercent =
        totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const logsByDate = useMemo(() => {
        const map = new Map<
            string,
            { minutes: number; items: typeof logsForExam }
        >();
        for (const log of logsForExam) {
            const key = log.date;
            const prev = map.get(key) ?? { minutes: 0, items: [] as typeof logsForExam };
            prev.minutes += log.minutes;
            (prev.items as any).push(log);
            map.set(key, prev);
        }
        return Array.from(map.entries())
            .sort((a, b) => (a[0] < b[0] ? 1 : -1))
            .map(([date, info]) => ({ date, ...info }));
    }, [logsForExam]);

    if (!exam) {
        return (
            <div style={{ padding: 16 }}>
                먼저 Exams 페이지에서 시험을 추가한 뒤, 상단에서 시험을 선택하세요.
            </div>
        );
    }

    return (
        <div style={{ display: 'grid', gap: 16 }}>
            <h2>Dashboard</h2>
            <div style={{ opacity: 0.85, fontSize: 14 }}>
                현재 선택된 시험:{' '}
                <b>{exam.title}</b> ({exam.date}){' '}
                {exam.tags && exam.tags.length > 0 && (
                    <span style={{ opacity: 0.8 }}> · 태그: {exam.tags.join(', ')}</span>
                )}
            </div>

            <section
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 12,
                }}
            >
                <SummaryCard
                    title="누적 학습 시간"
                    main={`${totalHours}시간`}
                    sub={
                        targetHours > 0
                            ? `목표 ${targetHours}시간 대비`
                            : '목표 시간 미설정'
                    }
                />
                <SummaryCard
                    title="이번 주 학습 시간"
                    main={`${weeklyHours}시간`}
                    sub={`${formatDate(thisWeek.start)} ~ ${formatDate(
                        thisWeek.end
                    )}`}
                />
                <SummaryCard
                    title="목표 달성률"
                    main={targetHours > 0 ? `${progressPercent}%` : '-'}
                    sub={
                        targetHours > 0
                            ? `누적 ${totalHours}시간 / 목표 ${targetHours}시간`
                            : 'Exams에서 목표 시간을 설정하세요'
                    }
                />
                <SummaryCard
                    title="할 일 완료율"
                    main={totalTasks > 0 ? `${taskDonePercent}%` : '-'}
                    sub={
                        totalTasks > 0
                            ? `완료 ${doneTasks}개 / 전체 ${totalTasks}개`
                            : '등록된 학습 계획 없음'
                    }
                />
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
                <h3 style={{ marginBottom: 8, fontSize: 16 }}>날짜별 학습 기록</h3>
                {logsByDate.length === 0 ? (
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                        아직 기록된 학습 로그가 없습니다. Logs 페이지에서 공부한 시간을
                        기록해보세요.
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: 6, fontSize: 13 }}>
                        {logsByDate.map((row) => (
                            <div
                                key={row.date}
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '6px 8px',
                                    borderRadius: 10,
                                    border: '1px solid #e5e7eb',
                                    background: '#f9fafb',
                                }}
                            >
                                <div>
                                    <div style={{ fontWeight: 500, color: '#111827' }}>
                                        {row.date}
                                    </div>
                                    {row.items.some((l) => l.note) && (
                                        <div style={{ color: '#6b7280' }}>
                                            메모 예시:{' '}
                                            {
                                                row.items.find((l) => l.note)?.note
                                            }
                                        </div>
                                    )}
                                </div>
                                <div style={{ fontWeight: 500, color: '#111827' }}>
                                    {(row.minutes / 60).toFixed(1)}시간
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

function SummaryCard(props: { title: string; main: string; sub?: string }) {
    const { title, main, sub } = props;
    return (
        <div
            style={{
                background: '#ffffff',
                borderRadius: 12,
                border: '1px solid #e5e7eb',
                padding: 16,
                display: 'grid',
                gap: 4,
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
            }}
        >
            <div style={{ fontSize: 12, color: '#6b7280' }}>{title}</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: '#111827' }}>
                {main}
            </div>
            {sub && (
                <div style={{ fontSize: 12, color: '#6b7280' }}>{sub}</div>
            )}
        </div>
    );
}

function pad2(n: number) {
    return n.toString().padStart(2, '0');
}

function formatDate(d: Date) {
    const y = d.getFullYear();
    const m = pad2(d.getMonth() + 1);
    const dd = pad2(d.getDate());
    return `${y}-${m}-${dd}`;
}
