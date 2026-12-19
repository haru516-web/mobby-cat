import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

export async function readArt(source: number) {
  const asset = await Asset.fromModule(source).downloadAsync();
  if (!asset.localUri) throw new Error('Missing cat art');
  return 'data:image/webp;base64,' + await new File(asset.localUri).base64();
}
