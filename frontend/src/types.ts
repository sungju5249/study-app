export type UUID = string;
export type Exam = { id: UUID; title: string; date: string; targetHours: number; tags?: string[] };
export type StudyTask = { id: UUID; examId: UUID; title: string; estHours: number; status:'todo'|'doing'|'done'; due?: string };
export type SessionLog = { id: UUID; examId?: UUID; taskId?: UUID; date: string; minutes: number; note?: string };
export type UserPref = { theme:'light'|'dark'; weeklyGoalHours: number; firstDayOfWeek:'Mon'|'Sun' };

export type User = { id: UUID; email: string; name: string };