import { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePin } from '../state/PinContext';
import { scopedStorageKey } from '../utils/deviceProfiles';
import { useFocusEffect } from 'expo-router';
import { NUTRITION_STORAGE_KEY, decodeNutritionSnapshot } from '../utils/recipeDiscovery';
import type { DiaryEntry } from '../utils/foodDiary';

/** Reads current saved diary on every focus; does not modify Nutrition data. */
export function useNutritionProgress() {
  const { scopeId } = usePin();
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useFocusEffect(useCallback(() => {
    let active = true;
    setStatus('loading');
    void AsyncStorage.getItem(scopedStorageKey(NUTRITION_STORAGE_KEY, scopeId)).then((value) => {
      const stored = decodeNutritionSnapshot(value);
      if (!active) return;
      setEntries(stored.diaryEntries);
      setStatus('ready');
    }).catch(() => {
      if (active) setStatus('error');
    });
    return () => { active = false; };
  }, [scopeId]));

  return { entries, status };
}
