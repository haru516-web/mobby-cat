/*
 * お世話アイテム（消耗品）。ニヤーンで買うと使える回数が増え、1回使うと、1匹の親密度（pets の bond）が上がる。
 * 画面に依存しない計算だけを置く（テストできるように）。絵は data/careItemArt.ts。
 * 値段の基準：歩数なしでも1日に貯まる分（初回起動20 + なでる30 + お迎え30 = 80ニヤーン）で、
 * いちばん高い品を2つ買える（1つ40ニヤーン以下）。親密度は1ニヤーンあたり約0.5点で、3匹を毎日上限まで
 * 上げても1日60ニヤーンほど（1日の上限は core/pets.ts の BOND_DAILY）。値段・回数・上がる量は、ここの表だけで調整する。
 */
import { spendNyaan, type NyaanDay } from './nyaan';
import { addBond, bondRoom, type Pets } from './pets';

export const CARE_ITEMS = [
  { id: 'tool-brush', name: 'ブラシ', price: 40, uses: 10, bond: 2, done: 'ブラシをかけてもらって、うっとり' },
  { id: 'tool-nail-clipper', name: '爪切り', price: 30, uses: 5, bond: 3, done: '爪がきれいになった' },
  { id: 'tool-ear-care', name: '耳掃除セット', price: 30, uses: 5, bond: 3, done: '耳がすっきりした' },
  { id: 'toy-teaser', name: '猫じゃらし', price: 40, uses: 10, bond: 2, done: '夢中でじゃれた' },
  { id: 'food-bonito', name: 'かつおぶし', price: 10, uses: 1, bond: 5, done: 'ふわふわを、ぺろり' },
  { id: 'food-fish', name: 'お魚', price: 15, uses: 1, bond: 8, done: 'お魚を、おいしそうに食べた' },
  { id: 'food-tuna', name: 'まぐろフレーク', price: 20, uses: 1, bond: 10, done: '大好物に、大よろこび' },
] as const;

export type CareItemId = (typeof CARE_ITEMS)[number]['id'];
export type CareItem = (typeof CARE_ITEMS)[number];
/** 持っている残りの使用回数（アイテム id → 回数） */
export type CareStock = Partial<Record<CareItemId, number>>;
export const CARE_STOCK_MAX = 9999;

export const careItem = (id: string): CareItem | undefined => CARE_ITEMS.find((it) => it.id === id);

type Owner = { careStock: CareStock; nyaan: number; nyaanDay: NyaanDay; pets: Pets };

/** 1つ買う（回数が uses ぶん増える）。ニヤーンが足りない・持ちきれないときは null（何も減らさない） */
export function buyCareItem<S extends Owner>(s: S, id: string): S | null {
  const it = careItem(id);
  if (!it) return null;
  const have = s.careStock?.[it.id] ?? 0;
  if (have + it.uses > CARE_STOCK_MAX) return null;
  const paid = spendNyaan(s, it.price);
  if (!paid) return null;
  return { ...paid, careStock: { ...s.careStock, [it.id]: have + it.uses } };
}

/** 1匹に1回使う。残りが無い・猫がいない・今日の上限か親密度の上限に達しているときは null（回数を減らさない） */
export function applyCareItem<S extends Owner>(s: S, id: string, uid: string, day: string): S | null {
  const it = careItem(id);
  const pet = s.pets[uid];
  const have = it ? s.careStock?.[it.id] ?? 0 : 0;
  if (!it || !pet || have < 1 || bondRoom(pet, day) <= 0) return null;
  return { ...s, careStock: { ...s.careStock, [it.id]: have - 1 }, pets: addBond(s.pets, uid, it.bond, day) };
}
