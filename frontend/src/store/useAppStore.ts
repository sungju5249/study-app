import { create } from 'zustand'

type State = {
    exam: string
    days: number
    result: any | null
    setExam: (v: string) => void
    setDays: (v: number) => void
    setResult: (r: any) => void
}

export const useAppStore = create<State>((set) => ({
    exam: '정보처리기사',
    days: 90,
    result: null,
    setExam: (v) => set({ exam: v }),
    setDays: (v) => set({ days: v }),
    setResult: (r) => set({ result: r }),
}))
