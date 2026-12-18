import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { AUTO_HOME_BGS, DEFAULT_HOME_BG, HOME_BGS, HomeBg, homeBgOf } from '../data/homeBg';

// 部屋の背景のえらび。端末ごとの見た目の設定なので、ゲームの記録（セーブ）とは別に持つ。
// 101号室は、部屋が1つだったころからの保存先をそのまま使う。選んでいない部屋は、部屋の順に背景を変える
const KEY = 'mobby-cat/home-bg/v1';
const ROOMS_KEY = 'mobby-cat/room-bg/v1'; // 102号室から先
type Picks = Record<number, string>; // 部屋の番号（0 始まり）→ 背景
let current: Picks = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(ROOMS_KEY)]).then(([first, more]) => {
  const loaded: Picks = {};
  if (more) {
    for (const [room, id] of Object.entries(JSON.parse(more) as Record<string, unknown>)) if (typeof id === 'string') loaded[Number(room)] = id;
  }
  if (first) loaded[0] = first;
  current = { ...loaded, ...current }; // 読み込みを待つあいだに選んだものは、そちらを残す
  emit();
}).catch(() => {});

export function setRoomBg(room: number, id: string) {
  current = { ...current, [room]: homeBgOf(id).id };
  emit();
  if (room === 0) AsyncStorage.setItem(KEY, current[0]).catch(() => {});
  else {
    const { 0: _first, ...more } = current;
    AsyncStorage.setItem(ROOMS_KEY, JSON.stringify(more)).catch(() => {});
  }
}

/** 部屋の背景を引く関数を返す */
export function useRoomBgs(): (room: number) => HomeBg {
  const picks = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => current, () => current);
  return (room) => (HOME_BGS.some((b) => b.id === picks[room]) ? homeBgOf(picks[room]) : room === 0 ? DEFAULT_HOME_BG : AUTO_HOME_BGS[room % AUTO_HOME_BGS.length]);
}
