import { StudyTask } from '../types';

const rid = () =>
    (globalThis.crypto?.randomUUID?.() ?? `id_${Date.now()}_${Math.random().toString(36).slice(2)}`);

type Input = {
    examId: string;
    examDate: string;        // YYYY-MM-DD
    targetHours: number;     // 총 목표 시간
    weeklyGoalHours: number; // 주당 가능 시간
    topics?: string[];       // 쉼표로 받은 토픽을 배열로
};

export function generateTasksV1(input: Input): StudyTask[] {
    const start = todayStr();
    const weeks = Math.max(1, weeksBetween(start, input.examDate));
    const weekly = Math.min(input.weeklyGoalHours, Math.ceil(input.targetHours / weeks));
    const totalDays = weeks * 7;
    const daily = Math.max(1, Math.round((weekly / 7) * 10) / 10);

    const tasks: StudyTask[] = [];
    let allocated = 0;
    let day = 0;

    while (allocated < input.targetHours && day < totalDays) {
        const remain = input.targetHours - allocated;
        const hours = Math.min(daily, remain);
        const title =
            input.topics && input.topics.length
                ? `학습: ${input.topics[day % input.topics.length]}`
                : `학습 ${day + 1}`;

        tasks.push({
            id: rid(),
            examId: input.examId,
            title,
            estHours: Number(hours.toFixed(1)),
            status: 'todo',
            due: addDays(start, day),
        });

        allocated += hours;
        day += 1;
    }
    return tasks;
}

// ---- 날짜 유틸(로컬 버전) ----
export function todayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
}
export function addDays(date: string, plus: number) {
    const d = new Date(date);
    d.setDate(d.getDate() + plus);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
}
export function weeksBetween(from: string, to: string) {
    const a = new Date(from).getTime();
    const b = new Date(to).getTime();
    const days = Math.ceil((b - a) / (1000 * 60 * 60 * 24));
    return Math.max(1, Math.ceil(days / 7));
}
