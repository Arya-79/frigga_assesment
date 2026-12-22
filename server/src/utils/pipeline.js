// The hiring pipeline as a small state machine: each status lists the
// statuses that may follow it. An empty list is a final state.
export const TRANSITIONS = {
  saved: ['applied', 'withdrawn'],
  applied: ['assessment', 'interview', 'offer', 'rejected', 'withdrawn'],
  assessment: ['interview', 'offer', 'rejected', 'withdrawn'],
  interview: ['offer', 'rejected', 'withdrawn'],
  offer: ['accepted', 'withdrawn'],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

export const STATUSES = Object.keys(TRANSITIONS);
export const CLOSED_STATUSES = STATUSES.filter((s) => TRANSITIONS[s].length === 0);

export const canMove = (from, to) => TRANSITIONS[from]?.includes(to) ?? false;
