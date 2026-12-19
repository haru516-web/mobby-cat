import AsyncStorage from '@react-native-async-storage/async-storage';
import { validProfile, type Profile } from './profile';

const KEY = 'nyako:my-cat:v1';
export async function readCat(): Promise<Profile | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  const value: unknown = JSON.parse(raw);
  if (!validProfile(value)) throw new Error('Invalid local cat');
  return value;
}

export async function writeCat(cat: Profile | null) {
  if (!cat) return AsyncStorage.removeItem(KEY);
  if (!validProfile(cat)) throw new Error('Invalid local cat');
  // A single write keeps the recipe, portrait and sheet at the same revision.
  const data = JSON.stringify({ id: cat.id, recipe: cat.recipe, still: cat.still, roll: cat.roll });
  if (data.length > 1750000) throw new Error('Cat exceeds storage limit');
  await AsyncStorage.setItem(KEY, data);
}
