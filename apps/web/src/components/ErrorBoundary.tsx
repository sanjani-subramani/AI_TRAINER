import { Component, ReactNode } from 'react';
import { Alert, Button } from '@mui/material';

/** Keeps one broken screen from blanking the whole app; shows the error and a retry button. */
export default class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (this.state.error) {
      return (
        <Alert
          severity="error"
          sx={{ m: 2 }}
          action={<Button color="inherit" onClick={() => this.setState({ error: null })}>Try again</Button>}
        >
          Something went wrong on this screen: {this.state.error.message}
        </Alert>
      );
    }
    return this.props.children;
  }
}
