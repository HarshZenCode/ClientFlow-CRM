import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    // Details stay in the console for developers; the user sees a neutral message.
    console.error('Unhandled UI error', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
          <h1 className="text-lg font-semibold text-text">Something went wrong</h1>
          <p className="text-sm text-muted">Refresh the page to continue. If the problem persists, contact your administrator.</p>
          <button type="button" className="rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-ink" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
