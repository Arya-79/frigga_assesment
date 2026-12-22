export const STATUS_LABELS = {
  saved: 'Saved',
  applied: 'Applied',
  assessment: 'Assessment',
  interview: 'Interview',
  offer: 'Offer',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};
export const MAIN_LINE = ['saved', 'applied', 'assessment', 'interview', 'offer', 'accepted'];
export const EXITS = ['rejected', 'withdrawn'];
export const SOURCE_LABELS = { campus: 'Campus drive', referral: 'Referral', online: 'Online', other: 'Other' };
export const RESULT_LABELS = { pending: 'Pending', cleared: 'Cleared', not_cleared: 'Not cleared' };

// A deadline is a calendar day saved as midnight UTC. Formatting it in UTC
// keeps the same day in every time zone.
export const formatDay = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// A round is an exact moment, so it uses the viewer's own time zone.
export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// Whole days from the viewer's today until a deadline; negative when past.
export function daysUntil(iso) {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(iso).getTime() - today) / 86_400_000);
}

export function describeDeadline(iso) {
  const days = daysUntil(iso);
  if (days < 0) return 'Deadline passed';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}
