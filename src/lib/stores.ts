// Lightweight client-side state helpers

import type { CameraOut } from './api';

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'online':
      return 'Online';
    case 'reconnecting':
      return 'Reconnecting';
    case 'starting':
      return 'Starting';
    case 'stopped':
      return 'Stopped';
    case 'error':
      return 'Error';
    default:
      return 'Unknown';
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'online':
      return 'var(--sv-success)';
    case 'reconnecting':
      return 'var(--sv-warning)';
    case 'starting':
      return 'var(--sv-info)';
    case 'stopped':
      return 'var(--sv-text-muted)';
    case 'error':
      return 'var(--sv-error)';
    default:
      return 'var(--sv-text-muted)';
  }
}

export function getStatusBg(status: string): string {
  switch (status) {
    case 'online':
      return 'var(--sv-success-bg)';
    case 'reconnecting':
      return 'var(--sv-warning-bg)';
    case 'starting':
      return 'var(--sv-info-bg)';
    case 'stopped':
      return 'var(--sv-bg)';
    case 'error':
      return 'var(--sv-error-bg)';
    default:
      return 'var(--sv-bg)';
  }
}

export function getAiStatusLabel(aiStatus: string): string {
  switch (aiStatus) {
    case 'active':
      return 'AI Active';
    case 'inactive':
      return 'AI Inactive';
    case 'error':
      return 'AI Error';
    default:
      return 'AI Unknown';
  }
}

export function getEventTypeColor(eventType: string): string {
  switch (eventType) {
    case 'VERIFIED':
      return 'var(--sv-success)';
    case 'UNKNOWN_ALERT':
      return 'var(--sv-warning)';
    case 'BLACKLIST_ALERT':
      return 'var(--sv-error)';
    default:
      return 'var(--sv-text-muted)';
  }
}

export function formatTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatConfidence(score: number): string {
  return `${(score * 100).toFixed(0)}%`;
}

export function sumDetected(cameras: CameraOut[]): number {
  return cameras.reduce((sum, cam) => sum + cam.detected_faces, 0);
}

export function countOnline(cameras: CameraOut[]): number {
  return cameras.filter((c) => c.status === 'online').length;
}

export function getUserInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}