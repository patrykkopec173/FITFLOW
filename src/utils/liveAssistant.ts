import { Platform } from 'react-native';
import type { AssistantFitnessContext, AssistantSettings, AssistantTopic, AssistantMessage } from './assistantConversation';

// Browser: same-origin. A native Expo build may specify its own API base URL.
const rawBase = process.env.EXPO_PUBLIC_FITFLOW_API_BASE_URL || '';
const urlFor = (path: string) => {
  if (Platform.OS === 'web') return path;
  if (!/^https:\/\//.test(rawBase)) throw new Error('The mobile AI service URL is not configured.');
  return `${rawBase.replace(/\/$/, '')}${path}`;
};
export async function checkLiveAssistant(): Promise<boolean> {
  try {
    const response = await fetch(urlFor('/api/assistant/health'), { headers: { Accept: 'application/json' } });
    if (!response.ok) return false;
    const data = await response.json();
    return data?.live === true;
  } catch { return false; }
}
export async function askLiveAssistant(args: {
  question: string;
  topic: AssistantTopic;
  settings: AssistantSettings;
  context: AssistantFitnessContext;
  history: AssistantMessage[];
}): Promise<string> {
  const response = await fetch(urlFor('/api/assistant'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: args.question,
      topic: args.topic,
      settings: args.settings,
      context: args.settings.useFitnessContext && args.settings.shareWithCloudflare ? args.context : null,
      history: args.history.filter((m) => m.topic === args.topic).slice(-6).map(({ role, text }) => ({ role, text })),
    }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || typeof body?.answer !== 'string') throw new Error(typeof body?.error === 'string' ? body.error : 'The AI service could not answer right now.');
  return body.answer;
}
