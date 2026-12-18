import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePin } from './PinContext';
import { scopedStorageKey } from '../utils/deviceProfiles';
import { router } from 'expo-router';
import type { DiaryEntry } from '../utils/foodDiary';
import { dateKey, systemToday } from '../utils/calendar';
import { decodeNutritionSnapshot, NUTRITION_STORAGE_KEY, type NutritionPreferences } from '../utils/recipeDiscovery';
import {
  ASSISTANT_STORAGE_KEY, assistantTopics, buildAssistantContext, decodeAssistantSnapshot, defaultAssistantSettings,
  encodeAssistantSnapshot,
  type AssistantMessage, type AssistantSettings, type AssistantTopic,
} from '../utils/assistantConversation';
import { useTraining } from './TrainingContext';
import { useProfile } from './ProfileContext';
import { hasProfileContext } from '../utils/profile';
import { AssistantSheet } from '../components/AssistantSheet';
import { askLiveAssistant, checkLiveAssistant } from '../utils/liveAssistant';

type AssistantState = {
  open: (topic: AssistantTopic) => void;
  settings: AssistantSettings;
  updateSettings: (settings: AssistantSettings) => void;
  saveSettings: (settings: AssistantSettings) => Promise<void>;
};
const Context = createContext<AssistantState | null>(null);

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { scopeId, activeName } = usePin();
  const training = useTraining();
  const profile = useProfile();
  const [visible, setVisible] = useState(false);
  const [aiMode, setAiMode] = useState<'checking' | 'live' | 'offline'>('checking');
  const [sending, setSending] = useState(false);
  const [topic, setTopic] = useState<AssistantTopic>('General');
  const [settings, setSettings] = useState<AssistantSettings>(defaultAssistantSettings);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);
  const [mealPreferences, setMealPreferences] = useState<NutritionPreferences | null>(null);
  const [diaryWarning, setDiaryWarning] = useState('');
  const [storageWarning, setStorageWarning] = useState('');
  const [ready, setReady] = useState(false);
  const [writable, setWritable] = useState(false);
  const writes = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(scopedStorageKey(ASSISTANT_STORAGE_KEY, scopeId)).then((raw) => {
      const restored = decodeAssistantSnapshot(raw);
      if (!active) return;
      setSettings(restored.settings);
      setMessages(restored.messages);
      setWritable(true);
    }).catch(() => {
      if (active) setStorageWarning('Saved assistant conversations could not be read. Previous data has not been overwritten.');
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || !writable) return;
    const snapshot = encodeAssistantSnapshot({ settings, messages });
    writes.current = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(scopedStorageKey(ASSISTANT_STORAGE_KEY, scopeId), snapshot)).then(() => {
      setStorageWarning('');
    }).catch(() => setStorageWarning('Assistant preferences and conversations are not saving on this device.'));
  }, [ready, writable, settings, messages]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void AsyncStorage.getItem(scopedStorageKey(NUTRITION_STORAGE_KEY, scopeId)).then((raw) => {
      const restored = decodeNutritionSnapshot(raw);
      if (!active) return;
      setDiaryEntries(restored.diaryEntries);
      setMealPreferences(restored.preferences.proteinTarget !== null || restored.preferences.calorieTarget !== null || restored.preferences.diet !== 'All diets' ? restored.preferences : null);
      setDiaryWarning('');
    }).catch(() => {
      if (!active) return;
      setDiaryEntries([]);
      setMealPreferences(null);
      setDiaryWarning('Food diary data could not be read. No nutrition facts will be inferred from it.');
    });
    return () => { active = false; };
  }, [visible]);

  const fitnessContext = useMemo(() => buildAssistantContext(
    training.records, training.routines, training.plannedWorkouts, diaryEntries, dateKey(systemToday()),
    profile.ready && profile.editable ? (hasProfileContext(profile.profile) ? { ...profile.profile, name: profile.profile.name.trim() || activeName } : { ...profile.profile, name: activeName }) : null, training.bodyWeightEntries, mealPreferences,
  ), [training.records, training.routines, training.plannedWorkouts, diaryEntries, profile.ready, profile.editable, profile.profile, activeName, training.bodyWeightEntries, mealPreferences]);

  useEffect(() => {
    if (!visible) return;
    let mounted = true;
    setAiMode('checking');
    void checkLiveAssistant().then((connected) => { if (mounted) setAiMode(connected ? 'live' : 'offline'); });
    return () => { mounted = false; };
  }, [visible]);

  const open = useCallback((next: AssistantTopic) => {
    setTopic(assistantTopics.includes(next) ? next : 'General');
    setVisible(true);
  }, []);
  const send = async (question: string) => {
    const query = question.trim().slice(0, 500);
    if (!query || sending) return;
    const at = Date.now();
    const userMessage: AssistantMessage = { id: `user-${at}-${Math.random().toString(36).slice(2, 7)}`, topic, role: 'user', text: query, at };
    const contextHistory = messages.filter((item) => item.topic === topic);
    setMessages((current) => [...current.slice(-148), userMessage]);
    setSending(true);
    try {
      if (aiMode !== 'live') throw new Error('Live AI is not connected on this deployment. The app will not substitute a generic scripted answer.');
      const answer = await askLiveAssistant({ question: query, topic, settings, context: fitnessContext, history: contextHistory });
      setMessages((current) => [...current.slice(-148), {
        id: `live-${at}-${Math.random().toString(36).slice(2, 7)}`, topic, role: 'assistant', text: answer,
        reason: settings.useFitnessContext && settings.shareWithCloudflare ? 'Generated by a live Cloudflare model using only the saved context summary you allowed. No stored plan was changed.' : 'Generated by a live Cloudflare model without sending saved fitness records. No stored plan was changed.',
        uncertainty: 'Limited information', at: Date.now(),
      }]);
    } catch (error) {
      setMessages((current) => [...current.slice(-148), {
        id: `error-${at}-${Math.random().toString(36).slice(2, 7)}`, topic, role: 'assistant',
        text: error instanceof Error ? error.message : 'Live AI is currently unavailable. No answer was generated.', at: Date.now(),
        uncertainty: 'Limited information',
      }]);
      if (aiMode === 'live') setAiMode('offline');
    } finally { setSending(false); }
  };
  const followAction = (message: AssistantMessage) => {
    setVisible(false);
    if (message.action === 'review-workout' && message.sessionId && training.records.some((record) => record.sessionId === message.sessionId))
      router.push({ pathname: '/review', params: { sessionId: message.sessionId } });
    else if (message.action === 'review-workout') router.push('/progress');
    else if (message.action === 'open-diary') router.push({ pathname: '/nutrition', params: { tab: 'diary' } });
    else if (message.action === 'open-training') router.push('/training');
  };

  const saveSettings = async (next: AssistantSettings) => {
    if (!ready || !writable) throw new Error('Assistant settings are not ready to save.');
    const encoded = encodeAssistantSnapshot({ settings: next, messages });
    writes.current = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(scopedStorageKey(ASSISTANT_STORAGE_KEY, scopeId), encoded));
    try {
      await writes.current;
      setSettings(next);
      setStorageWarning('');
    } catch {
      setStorageWarning('Assistant preferences could not be saved to this device.');
      throw new Error('Assistant settings could not be saved. Please try again.');
    }
  };

  return <Context.Provider value={{ open, settings, updateSettings: setSettings, saveSettings }}>
    {children}
    <AssistantSheet
      visible={visible} onClose={() => setVisible(false)} topic={topic} onTopicChange={setTopic}
      messages={messages.filter((item) => item.topic === topic)} onSend={send}
      settings={settings} onSettingsChange={setSettings}
      fitnessContext={fitnessContext} onFollowAction={followAction}
      warning={storageWarning} diaryWarning={diaryWarning} aiMode={aiMode} sending={sending}
    />
  </Context.Provider>;
}

export function useAssistant() {
  const value = useContext(Context);
  if (!value) throw new Error('AssistantProvider must be mounted before using the assistant.');
  return value;
}
