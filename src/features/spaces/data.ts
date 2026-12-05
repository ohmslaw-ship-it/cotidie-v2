/** Placeholder copy for static mockups (Lucide icon names). */
export type SpaceId = 'life' | 'jobs' | 'body';

export const SPACES: { id: SpaceId; name: string; icon: string }[] = [
  { id: 'life', name: 'Life', icon: 'Sun' },
  { id: 'jobs', name: 'Job hunt', icon: 'Briefcase' },
  { id: 'body', name: 'Body', icon: 'Activity' },
];

export const PINNED_BY_SPACE: Record<SpaceId, Array<{ icon: string; label: string }>> = {
  life: [
    { icon: 'Sun', label: 'Daily note · placeholder' },
    { icon: 'BookOpen', label: 'Inspired — placeholder' },
    { icon: 'Diamond', label: 'Cotidie v2 · project' },
  ],
  jobs: [
    { icon: 'Diamond', label: 'Job hunt board' },
    { icon: 'Briefcase', label: 'Razorpay APM' },
    { icon: 'Heart', label: 'Aditi Kulkarni' },
  ],
  body: [
    { icon: 'Diamond', label: 'Body · project' },
    { icon: 'Target', label: "Gold's Gym Baner" },
    { icon: 'BookOpen', label: 'Atomic Habits' },
  ],
};

export const AGENDA_BY_SPACE: Record<
  SpaceId,
  Array<{ icon: string; label: string; meta: string; active?: boolean }>
> = {
  life: [
    { icon: 'Circle', label: 'Placeholder task one', meta: '10:00', active: true },
    { icon: 'Circle', label: 'Placeholder task two', meta: '14:00' },
    { icon: 'Circle', label: 'Placeholder walk', meta: '18:30' },
    { icon: 'BookOpen', label: 'Placeholder reading', meta: '21:30' },
    { icon: 'Target', label: 'Placeholder done', meta: 'done' },
  ],
  jobs: [
    { icon: 'Briefcase', label: 'Send application (placeholder)', meta: '12:30', active: true },
    { icon: 'Circle', label: 'Mock interview (placeholder)', meta: '16:00' },
    { icon: 'Circle', label: 'Call contact (placeholder)', meta: '20:00' },
  ],
  body: [
    { icon: 'Activity', label: 'Workout (placeholder)', meta: '07:00', active: true },
    { icon: 'Circle', label: 'Steps goal', meta: '6.2k' },
    { icon: 'Moon', label: 'Sleep target', meta: 'tonight' },
  ],
};