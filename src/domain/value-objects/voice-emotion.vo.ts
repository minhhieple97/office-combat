export const voiceEmotions = ['angry', 'cheerful', 'tactical', 'smug', 'narrator'] as const;
export type VoiceEmotion = (typeof voiceEmotions)[number];
