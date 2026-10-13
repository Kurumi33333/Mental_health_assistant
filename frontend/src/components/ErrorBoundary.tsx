import React, { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
        };
    }

    static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            error,
        };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        // 记录错误到控制台
        console.error('Error Boundary caught an error:', error, errorInfo);

        // 这里可以集成错误监控服务（如 Sentry）
        // Example: Sentry.captureException(error);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-dvh flex items-center justify-center bg-background p-4">
                    <div className="max-w-md w-full bg-card border border-border rounded-[var(--radius-lg)] p-6 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                                <svg
                                    className="w-6 h-6 text-destructive"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                    />
                                </svg>
                            </div>
                            <h1 className="text-token-title-page font-semibold text-foreground">
                                出错了
                            </h1>
                        </div>

                        <div className="space-y-2">
                            <p className="text-token-body-sm text-muted-foreground">
                                应用程序遇到了一个错误。请刷新页面重试。
                            </p>

                            {this.state.error && (
                                <details className="text-token-meta text-muted-foreground bg-muted/50 p-3 rounded-[var(--radius-md)]">
                                    <summary className="cursor-pointer font-medium">
                                        错误详情
                                    </summary>
                                    <pre className="mt-2 whitespace-pre-wrap break-words">
                                        {this.state.error.toString()}
                                    </pre>
                                </details>
                            )}
                        </div>

                        <div className="flex gap-3">
                            <Button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="flex-1"
                            >
                                刷新页面
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => {
                                    this.setState({ hasError: false, error: null });
                                }}
                                className="flex-1"
                            >
                                尝试恢复
                            </Button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
