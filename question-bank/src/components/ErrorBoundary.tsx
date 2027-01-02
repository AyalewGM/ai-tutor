import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-[var(--color-ink)]">Something went wrong</h1>
          <p className="text-sm text-[var(--color-ink-muted)]">
            A display or database sync issue interrupted this view. Your local practice progress is still safe.
          </p>
          <pre className="w-full overflow-x-auto rounded-md border border-[var(--color-line)] bg-white p-3 text-left font-mono text-[11px] text-[var(--color-err)]">
            {this.state.message.slice(0, 320)}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md bg-[var(--color-brand)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-brand-strong)]"
          >
            Reload application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
