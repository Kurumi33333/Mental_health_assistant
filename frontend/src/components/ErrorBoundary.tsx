import React, { Component, type ReactNode } from 'react';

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
                <div className="min-h-screen flex items-center justify-center bg-background p-4">
                    <div className="max-w-md w-full bg-card border border-border rounded-lg p-6 space-y-4">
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
                            <h1 className="text-xl font-semibold text-foreground">
                                出错了
                            </h1>
                        </div>

                        <div className="space-y-2">
                            <p className="text-sm text-muted-foreground">
                                应用程序遇到了一个错误。请刷新页面重试。
                            </p>

                            {this.state.error && (
                                <details className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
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
                            <button
                                onClick={() => window.location.reload()}
                                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md text-sm font-medium transition-colors"
                            >
                                刷新页面
                            </button>
                            <button
                                onClick={() => {
                                    this.setState({ hasError: false, error: null });
                                }}
                                className="flex-1 bg-secondary text-secondary-foreground hover:bg-secondary/80 px-4 py-2 rounded-md text-sm font-medium transition-colors"
                            >
                                尝试恢复
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
