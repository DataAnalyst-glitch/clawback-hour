// golden-hour-ritual (task 3.3), reliability pattern: a React error boundary per screen with "Continue safely".
// The case is saved after every step, so "Continue safely" only redraws the screen from the saved session.
// Nothing about the error is shown or logged, because it could hold the person's own text.
import { Component, type ReactNode } from 'react';

interface BoundaryProps {
  readonly children: ReactNode;
  readonly message: string;
  readonly continueLabel: string;
}

interface BoundaryState {
  readonly failed: boolean;
}

export class ScreenBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="notice-box" role="status">
        <p>{this.props.message}</p>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => {
            this.setState({ failed: false });
          }}
        >
          {this.props.continueLabel}
        </button>
      </div>
    );
  }
}
