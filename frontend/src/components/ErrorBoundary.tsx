import React from 'react';

type Props = { children: React.ReactNode };
type State = { hasError: boolean; msg?: string };

export default class ErrorBoundary extends React.Component<Props, State> {
    state: State = { hasError: false };
    static getDerivedStateFromError(err: any) {
        return { hasError: true, msg: String(err?.message ?? err) };
    }
    componentDidCatch(error: any, info: any) {
        console.error('ErrorBoundary caught:', error, info);
    }
    render() {
        if (this.state.hasError) {
            return (
                <div style={{ padding: 16, color: '#f88' }}>
                    <h2>앗! 화면 렌더 중 오류가 발생했어요.</h2>
                    <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.msg}</pre>
                </div>
            );
        }
        return this.props.children;
    }
}
