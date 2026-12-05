import * as Speech from 'expo-speech';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export function useConversationSpeech() {
  const [speaking, setSpeaking] = useState(false), [error, setError] = useState('');
  const generation = useRef(0);
  const stop = useCallback(() => { generation.current++; void Speech.stop().catch(() => {}); setSpeaking(false); }, []);
  useFocusEffect(useCallback(() => () => stop(), [stop]));
  async function speak(text: string) {
    if (speaking) { stop(); return; }
    stop(); setError(''); const run = generation.current;
    try {
      await Speech.stop();
      const voices = await Speech.getAvailableVoicesAsync();
      if (run !== generation.current) return;
      const english = voices.filter(v => v.language.toLowerCase().startsWith('en'));
      const voice = english.find(v => v.language.toLowerCase() === 'en-gb' && v.quality === Speech.VoiceQuality.Enhanced)
        ?? english.find(v => v.language.toLowerCase() === 'en-gb') ?? english[0];
      if (!voice) throw new Error('Chưa có giọng tiếng Anh trên thiết bị.');
      setSpeaking(true);
      Speech.speak(text, { language: voice.language, voice: voice.identifier, rate: 0.92,
        onDone: () => { if (run === generation.current) setSpeaking(false); },
        onStopped: () => { if (run === generation.current) setSpeaking(false); },
        onError: () => { if (run === generation.current) { setSpeaking(false); setError('Không phát được giọng đọc. Kiểm tra âm lượng và chế độ im lặng.'); } },
      });
    } catch (e) { if (run === generation.current) { setSpeaking(false); setError(e instanceof Error ? e.message : 'Chưa phát được âm thanh.'); } }
  }
  return { speaking, error, stop, speak };
}
