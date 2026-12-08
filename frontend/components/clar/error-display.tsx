'use client';

import { ErrorState, type ErrorStateProps } from './error-state';

export interface ErrorDisplayProps extends ErrorStateProps {
  message: string;
}

export function ErrorDisplay({
  message,
  onRetry,
  kind,
  error,
  title,
  actionLabel,
  actionHref,
  className,
}: ErrorDisplayProps) {
  return (
    <ErrorState
      message={message}
      onRetry={onRetry}
      kind={kind}
      error={error}
      title={title}
      actionLabel={actionLabel}
      actionHref={actionHref}
      className={className}
    />
  );
}
