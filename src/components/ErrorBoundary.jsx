import React from 'react';

/**
 * Prevents blank screens on unexpected runtime errors by offering a safe reload action.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="phone-shell phone-center">
          <div className="status-card">
            <h1>Something went wrong</h1>
            <p className="muted-copy">Please reload the page to continue.</p>
            <button
              type="button"
              className="primary-cta"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
