'use client';

import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}

/**
 * Keeps a PDF failure (e.g. a lazy chunk that 404s after a redeploy) from taking down the whole editor.
 * The form and the user's data keep working; only the preview area shows the error.
 */
export class PreviewErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('PDF preview failed:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-muted-foreground">The PDF preview failed to load. Your data is safe.</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
    );
  }
}
