'use client';

import { ErrorState } from './error-state';

interface ErrorDisplayProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorDisplay({ message, onRetry }: ErrorDisplayProps) {
  return <ErrorState message={message} onRetry={onRetry} />;
}
