import { RecordingPresets, useAudioRecorder, requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { prepareConversationRecording } from './recording-file';

export function useConversationRecorder(onTake: (uri: string) => void, stopPlayback: () => void) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const [recording, setRecording] = useState(false), [preparing, setPreparing] = useState(false);
  const [seconds, setSeconds] = useState(0), [error, setError] = useState('');
  const state = useRef<'idle' | 'preparing' | 'recording' | 'stopping'>('idle'), generation = useRef(0), takeFiles = useRef<File[]>([]);
  const callback = useRef(onTake), stopRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => { callback.current = onTake; }, [onTake]);
  const cancel = useCallback(() => {
    generation.current++;
    if (state.current !== 'idle') void recorder.stop().catch(() => {}).finally(() => { void setAudioModeAsync({ allowsRecording: false }).catch(() => {}); });
    state.current = 'idle'; setRecording(false); setPreparing(false);
  }, [recorder]);
  useFocusEffect(useCallback(() => () => {
    cancel(); for (const file of takeFiles.current) { try { if (file.exists) file.delete(); } catch {} } takeFiles.current = [];
  }, [cancel]));
  async function stop() {
    if (state.current !== 'recording') return;
    const run = generation.current; state.current = 'stopping'; setPreparing(true); setRecording(false);
    try {
      await recorder.stop();
      if (run !== generation.current) return;
      if (!recorder.uri) throw new Error('Bản ghi chưa sẵn sàng.');
      const copy = new File(Paths.cache, `ela-conversation-${randomUUID()}.m4a`);
      const source = new File(recorder.uri);
      const ready = await prepareConversationRecording(copy, () => source.copy(copy), () => run === generation.current);
      if (!ready) return;
      takeFiles.current.push(copy);
      while (takeFiles.current.length > 2) { const old = takeFiles.current.shift(); try { if (old?.exists) old.delete(); } catch {} }
      callback.current(copy.uri);
    } catch { if (run === generation.current) setError('Không đọc được bản ghi. Hãy thu lại.'); }
    finally { await setAudioModeAsync({ allowsRecording: false }).catch(() => {}); if (run === generation.current) { state.current = 'idle'; setPreparing(false); } }
  }
  useEffect(() => { stopRef.current = stop; });
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);
  useEffect(() => { if (recording && seconds >= 60) void stopRef.current(); }, [recording, seconds]);
  async function start() {
    if (state.current !== 'idle') return;
    const run = generation.current; state.current = 'preparing'; setPreparing(true); setError('');
    try {
      stopPlayback();
      const permission = await requestRecordingPermissionsAsync();
      if (run !== generation.current) return;
      if (!permission.granted) throw new Error(permission.canAskAgain ? 'Cần cấp quyền micro để trò chuyện.' : 'Hãy bật quyền micro trong Cài đặt iPhone.');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }); await recorder.prepareToRecordAsync();
      if (run !== generation.current) { await recorder.stop().catch(() => {}); await setAudioModeAsync({ allowsRecording: false }); return; }
      recorder.record(); state.current = 'recording'; setSeconds(0); setRecording(true);
    } catch (e) { if (run === generation.current) { setError(e instanceof Error ? e.message : 'Không mở được micro.'); state.current = 'idle'; } await setAudioModeAsync({ allowsRecording: false }).catch(() => {}); }
    finally { if (run === generation.current) setPreparing(false); }
  }
  return { recording, preparing, seconds, error, start, stop, cancel };
}
