import { Component, type ErrorInfo, type ReactNode } from 'react';

interface RootErrorBoundaryProps {
  children: ReactNode;
}

interface RootErrorBoundaryState {
  error: Error | null;
}

export class RootErrorBoundary extends Component<
  RootErrorBoundaryProps,
  RootErrorBoundaryState
> {
  state: RootErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): RootErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Cotidie] Root render error', error, info.componentStack);
  }

  private reload = (): void => {
    window.location.assign('/today');
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div
        style={{
          minHeight: '100vh',
          padding: '2rem',
          background: '#0f0e10',
          color: '#f1eff2',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Cotidie couldn’t start</h1>
        <p style={{ color: '#a9a6ae', marginBottom: '1rem' }}>
          The app hit an error while loading. Details are below.
        </p>
        <pre
          style={{
            padding: '1rem',
            borderRadius: '0.75rem',
            background: '#18171a',
            overflow: 'auto',
            fontSize: '0.85rem',
            lineHeight: 1.45,
          }}
        >
          {error.message}
          {error.stack ? `\n\n${error.stack}` : ''}
        </pre>
        <button
          type="button"
          onClick={this.reload}
          style={{
            marginTop: '1rem',
            padding: '0.5rem 1rem',
            borderRadius: '0.5rem',
            border: 'none',
            background: '#f7768e',
            color: '#2a0c12',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Reload Today
        </button>
      </div>
    );
  }
}