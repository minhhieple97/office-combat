export const audioModes = ['full', 'sfx_only', 'muted'] as const;
export type AudioMode = (typeof audioModes)[number];
