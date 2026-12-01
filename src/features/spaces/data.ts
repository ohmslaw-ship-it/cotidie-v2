export type SpaceId = 'life' | 'jobs' | 'body';

export interface Space {
  id: SpaceId;
  name: string;
  icon: string;
}

export const SPACES: Space[] = [
  { id: 'life', name: 'Life', icon: '☼' },
  { id: 'jobs', name: 'Job hunt', icon: '◆' },
  { id: 'body', name: 'Body', icon: '♥' },
];

export const PINNED_BY_SPACE: Record<SpaceId, Array<{ icon: string; label: string }>> = {
  life: [
    { icon: '☼', label: 'Daily note · placeholder' },
    { icon: '❖', label: 'Inspired — placeholder' },
    { icon: '◇', label: 'Cotidie v2 · project' },
  ],
  jobs: [
    { icon: '◇', label: 'Job hunt board' },
    { icon: '◆', label: 'Razorpay APM' },
    { icon: '☺', label: 'Aditi Kulkarni' },
  ],
  body: [
    { icon: '◇', label: 'Body · project' },
    { icon: '⌖', label: "Gold's Gym Baner" },
    { icon: '❖', label: 'Atomic Habits' },
  ],
};

export const TODAY_BY_SPACE: Record<
  SpaceId,
  Array<{ icon: string; label: string; meta: string; active?: boolean }>
> = {
  life: [
    { icon: '▶', label: 'Placeholder task one', meta: '10:00', active: true },
    { icon: '◷', label: 'Placeholder task two', meta: '14:00' },
    { icon: '◎', label: 'Placeholder walk', meta: '18:30' },
    { icon: '❖', label: 'Placeholder reading', meta: '21:30' },
    { icon: '✓', label: 'Placeholder done', meta: 'done' },
  ],
  jobs: [
    { icon: '◆', label: 'Send application (placeholder)', meta: '12:30', active: true },
    { icon: '◎', label: 'Mock interview (placeholder)', meta: '16:00' },
    { icon: '☎', label: 'Call contact (placeholder)', meta: '20:00' },
  ],
  body: [
    { icon: '♥', label: 'Workout (placeholder)', meta: '07:00', active: true },
    { icon: '◎', label: 'Steps goal', meta: '6.2k' },
    { icon: '◐', label: 'Sleep target', meta: 'tonight' },
  ],
};