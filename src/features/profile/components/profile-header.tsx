import { router } from 'expo-router';
import { AppHeader } from '@/components/ui';

export function ProfileHeader({ title, disabled = false }: { title: string; disabled?: boolean }) {
  return <AppHeader title={title} backDisabled={disabled} backTestID="profile-back"
    onBack={() => { if (router.canGoBack()) router.back(); else router.replace('/home'); }} />;
}
