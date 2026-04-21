import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { Avatar } from './Avatar';

interface Props {
  currentUri?: string | null;
  displayName: string;
  onUploaded: (url: string) => void;
}

export function AvatarUpload({ currentUri, displayName, onUploaded }: Props) {
  const { profile } = useAuthStore();
  const [uploading, setUploading] = useState(false);

  async function pickAndUpload() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Allow photo access to change your avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    setUploading(true);

    try {
      const ext = asset.uri.split('.').pop() ?? 'jpg';
      const path = `${profile!.id}/avatar.${ext}`;

      const response = await fetch(asset.uri);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, blob, { upsert: true, contentType: `image/${ext}` });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

      await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', profile!.id);
      onUploaded(publicUrl);
    } catch (e: any) {
      Alert.alert('Upload failed', e.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <Pressable onPress={pickAndUpload} className="items-center" disabled={uploading}>
      <View className="relative">
        <Avatar uri={currentUri} name={displayName} size={88} />
        <View className="absolute bottom-0 right-0 bg-blue-600 rounded-full w-7 h-7 items-center justify-center border-2 border-slate-900">
          {uploading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text className="text-white text-xs">✎</Text>
          )}
        </View>
      </View>
      <Text className="text-slate-400 text-xs mt-2">Tap to change photo</Text>
    </Pressable>
  );
}
