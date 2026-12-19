import { Asset } from 'expo-asset';

export async function readArt(source: number) {
  const response = await fetch(Asset.fromModule(source).uri);
  if (!response.ok) throw new Error('Missing cat art');
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
