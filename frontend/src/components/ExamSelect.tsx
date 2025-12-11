// src/components/ExamSelect.tsx
import { useEffect } from 'react';
import { useAppStore } from '../store';

export default function ExamSelect() {
    const exams = useAppStore((s) => s.exams);
    const currentExamId = useAppStore((s) => s.currentExamId);
    const setCurrentExam = useAppStore((s) => s.setCurrentExam);

    useEffect(() => {
        if (!currentExamId && exams.length > 0) {
            setCurrentExam(exams[0].id);
        }
    }, [currentExamId, exams, setCurrentExam]);

    if (exams.length === 0) {
        return (
            <span style={{ fontSize: 13, color: '#9ca3af' }}>
                시험이 아직 없습니다
            </span>
        );
    }

    return (
        <label
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                color: '#4b5563',
            }}
        >
            <span>현재 시험</span>
            <select
                value={currentExamId ?? exams[0].id}
                onChange={(e) => setCurrentExam(e.target.value || null)}
                style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid #d1d5db',
                    fontSize: 13,
                    background: '#ffffff',
                }}
            >
                {exams.map((exam) => (
                    <option key={exam.id} value={exam.id}>
                        {exam.title}
                    </option>
                ))}
            </select>
        </label>
    );
}
