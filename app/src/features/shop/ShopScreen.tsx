import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '../../core/account';
import { buildingCountOf, goodsCountOf, ticketsOf, useGame } from '../../core/game';
import { CARE_ITEMS, type CareItem } from '../../core/items';
import { fmtNyaan } from '../../core/nyaan';
import { BUILDING_ROOMS } from '../../core/rooms';
import { CARE_ITEM_ART } from '../../data/careItemArt';
import { EULA_URL, PRIVACY_URL } from '../../data/appInfo';
import { PAID_BGS, bgKey } from '../../data/homeBg';
import { GOODS, GOODS_CATEGORIES, GOODS_FREE_LOCAL, type GoodsCategory } from '../../data/goods';
import { notice } from '../../services/dialog';
import type { AgeGroup, BuyOutcome } from '../../services/account/purchase';
import { PRODUCTS, itemKey, type ProductKey } from '../../services/account/products';
import { C, T } from '../../ui/base';
import { useConfirm } from '../../ui/ConfirmPopup';
import type { ScreenProps } from '../../navigation';
import { Card, Icon, ImgButton, Tap, useTabPad, withSfx } from '../../ui/kit';
import { Popup } from '../../ui/Popup';
import { Backdrop, Pic, Slice } from '../../ui/Slice';
import BuildingArt from '../home/BuildingArt';
import { AgePopup } from './AgePopup';
import TicketArt from './TicketArt';

// 売る商品。価格は設計書（docs/game-design.md 4.3）のとおり。実際に請求される金額は、App Store が表示する価格。
// 売るのは、お迎え券と、マンションの追加の棟。
const ITEMS: { key: ProductKey; icon: string; name: string; yen: string; desc: string }[] = [
  { key: 'ticket1', icon: 'icon/shop-ticket-1', name: 'お迎え券 1枚', yen: '¥200', desc: '今日の候補から好きな猫を1匹、確実に追加で迎えます' },
  { key: 'ticket6', icon: 'icon/shop-ticket-6', name: 'お迎え券 6枚', yen: '¥1,000', desc: 'まとめ買い（5枚＋おまけ1枚）' },
  { key: 'building', icon: 'icon/shop-building', name: 'マンション 1棟追加', yen: '¥500', desc: '3階建て・6部屋が増えます。何棟でも増やせます' },
];

// ショップの分け方（カテゴリ）。すべて／お迎え券／マンション／グッズの種類
type ShopTab = 'all' | 'care' | 'ticket' | 'building' | 'bg' | GoodsCategory;
const TABS: { id: ShopTab; name: string; icon: string }[] = [
  { id: 'all', name: 'すべて', icon: 'icon/shop-cat-all' },
  { id: 'care', name: 'お世話', icon: 'icon/nyaan' },
  { id: 'ticket', name: 'お迎え券', icon: 'icon/shop-cat-ticket' },
  { id: 'building', name: 'マンション', icon: 'icon/shop-cat-building' },
  ...GOODS_CATEGORIES.map((c) => ({ ...c, icon: c.id === 'tower' ? 'icon/shop-cat-tower' : 'icon/shop-cat-bed' })),
  { id: 'bg', name: '背景', icon: 'icon/shop-cat-building' },
];

const THUMB = 60; // 商品の絵の台の大きさ（pt）

// 商品1つぶんのカード。左に絵、中央に名前と説明、右に価格ボタン
function ShopCard({ owned, thumb, name, desc, note, badge, right }: { owned?: boolean; thumb: ReactNode; name: string; desc: string; note?: string; badge?: ReactNode; right: ReactNode }) {
  return (
    <View style={s.cardWrap}>
      <Slice name={owned ? 'panel/card-shop-owned' : 'panel/card-shop'} style={s.card}>
        <View style={s.thumb}>
          {thumb}
        </View>
        <View style={{ flex: 1 }}>
          <T w="x" size={14}>{name}</T>
          <T w="m" size={11} color={C.sub} style={{ marginTop: 2 }}>{desc}</T>
          {note && <T w="b" size={11} color={C.accent} style={{ marginTop: 2 }}>{note}</T>}
        </View>
        {right}
      </Slice>
      {badge && <View style={s.badge} pointerEvents="none">{badge}</View>}
    </View>
  );
}

// 札の絵（文字なし）に、文字をのせる。文字の領域は素材の記録のとおり
function Badge({ name, text, color, w = 76 }: { name: string; text: string; color: string; w?: number }) {
  const h = w / 3, k = w / 240;
  return (
    <View style={{ width: w, height: h }}>
      <Pic name={name} width={w} style={{ position: 'absolute' }} />
      <View style={{ position: 'absolute', left: (name === 'badge/shop-owned' ? 14 : 18) * k, top: 12 * k, width: (name === 'badge/shop-owned' ? 168 : 158) * k, height: 56 * k, alignItems: 'center', justifyContent: 'center' }}>
        <T w="x" size={10} color={color} numberOfLines={1} adjustsFontSizeToFit>{text}</T>
      </View>
    </View>
  );
}

// 価格ボタン。左の金のコインを避けて、右の領域（素材の記録: x110〜310 / 330）に値段を書く
function PriceButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const [down, setDown] = useState(false);
  const h = 34, w = (h * 330) / 120, k = w / 330;
  return (
    <Pressable onPress={withSfx(onPress)} disabled={disabled} onPressIn={() => setDown(true)} onPressOut={() => setDown(false)} accessibilityLabel={label} style={{ width: w, height: h, opacity: disabled ? 0.5 : 1 }}>
      <Pic name={down ? 'button/price-orange-pressed' : 'button/price-orange'} width={w} style={{ position: 'absolute' }} />
      <View style={{ position: 'absolute', left: 110 * k, top: 18 * k, width: 200 * k, height: 84 * k, alignItems: 'center', justifyContent: 'center' }}>
        <T w="x" size={13} color="#fff" numberOfLines={1} adjustsFontSizeToFit>{label}</T>
      </View>
    </Pressable>
  );
}

const openLink = (url: string) => Linking.openURL(url).catch(() => notice('ページを開けませんでした', url));

// 購入が終わらなかったときに、利用者へ伝える文。取り消し（cancelled）は何も出さない
function failureText(outcome: Extract<BuyOutcome, { ok: false }>): string | null {
  switch (outcome.reason) {
    case 'cancelled':
      return null;
    case 'offline':
      return 'サーバーにつながりませんでした。電波のよいところで、もう一度お試しください。購入はされていません。';
    case 'verify_failed':
      return '購入の確認ができませんでした。Appleでの支払いが完了している場合もあります。アプリを開き直すと、自動でやり直します。';
    case 'restricted':
      return '返金が続いたため、このアカウントでは、いまは購入をお受けできません。心当たりがない場合は、サポートまでご連絡ください。';
    case 'limit':
      return `今月の購入の上限（${outcome.capYen.toLocaleString('ja-JP')}円）まで、あと${outcome.remainingYen.toLocaleString('ja-JP')}円です。この商品は上限を超えるため、購入できません。上限は、毎月1日にリセットされます。`;
    case 'unavailable':
      return outcome.detail === 'store_module_missing'
        ? 'この環境では購入できません。'
        : 'ストアに接続できませんでした。しばらくしてから、もう一度お試しください。';
    default:
      return '購入できませんでした。もう一度お試しください。';
  }
}

// 下のナビの「ショップ」タブ。ポップ（チュートリアル用）で出すときだけ onClose を渡す
export function ShopTab(_: ScreenProps) {
  return <ShopScreen />;
}

export default function ShopScreen({ onClose }: { onClose?: () => void }) {
  const g = useGame();
  const acc = useAccount();
  const { state } = g;
  const [odds, setOdds] = useState(false);
  const [tab, setTab] = useState<ShopTab>('all');
  const [busy, setBusy] = useState(false);
  const [askAge, setAskAge] = useState<ProductKey | null>(null);
  const [confirm, confirmEl] = useConfirm();

  useEffect(() => {
    void acc.loadPrices();
    void acc.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const priceOf = (key: ProductKey, fallback: string) => acc.prices[PRODUCTS[key].sku] ?? fallback;

  // 購入の前に、年齢の区分が要る。足りなければ、そこを済ませてから、もう一度購入に進む。Apple 連携は任意で、購入のあとに案内する
  const purchase = async (key: ProductKey): Promise<void> => {
    if (busy) return;
    setBusy(true);
    let outcome: BuyOutcome;
    try {
      outcome = await acc.buy(key);
    } finally {
      setBusy(false);
    }
    if (outcome.ok) {
      const thanks = PRODUCTS[key].buildings ? 'ありがとうございます。マンションに6部屋が増えました。' : PRODUCTS[key].item ? 'ありがとうございます。ホームの「ホームに出す子」から、使えます。' : 'ありがとうございます。';
      if (acc.linked === true) return notice('購入しました', thanks);
      confirm(
        '購入しました',
        `${thanks}機種変更やアプリの削除に備えて、Appleでサインインしておくと安心です（任意です）。迎えた猫と遊んだ記録も、購入したものも、新しいiPhoneで戻せます。名前やメールアドレスは受け取りません。サインインしない場合、迎えた猫と記録は端末の中だけにあるので、機種変更やアプリの削除で消えます。購入したお迎え券、マンションの棟、グッズ、背景は、設定の「アカウント」で発行する引継ぎコードで戻せますが、引き継げるのは課金したアイテムだけで、所持しているにゃこモビーは引き継がれません。`,
        'Appleでサインイン',
        async () => {
          const result = await acc.linkApple();
          if (result === 'ok') return notice('サインインしました', '機種変更をしても、購入したものと記録を引き継げます。');
          if (result === 'ok_unsaved') return notice('サインインしました', '購入したものは引き継げます。記録はまだクラウドに預けられていません。電波のよいところで、自動で預け直します。');
          if (result === 'in_use') {
            notice('このApple IDは、すでに使われています', '別の記録と結びついています。設定の「アカウント」から、その記録を引き継いでください。');
          } else if (result === 'unavailable') notice('この環境ではサインインできません', 'iPhoneの実機で、Appleにサインインしている状態でお試しください。');
          else if (result === 'offline') notice('つながりませんでした', '電波のよいところで、もう一度お試しください。');
          else if (result === 'failed') notice('サインインできませんでした', 'もう一度お試しください。');
        },
        { skin: 'primary-green', cancelLabel: 'あとで' },
      );
      return;
    }
    if (outcome.reason === 'age_needed') {
      setAskAge(key);
      return;
    }
    const text = failureText(outcome);
    if (text) notice('購入できませんでした', text);
  };

  const pickAge = async (group: AgeGroup) => {
    const key = askAge;
    setAskAge(null);
    if (!key) return;
    if (!(await acc.setAge(group))) return notice('つながりませんでした', '電波のよいところで、もう一度お試しください。');
    void purchase(key);
  };

  const [transferCode, setTransferCode] = useState('');
  const restore = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await acc.restorePurchases(transferCode.trim());
      if (result.kind === 'offline') notice('購入の復元', 'つながりませんでした。電波のよいところで、もう一度お試しください。');
      else if (result.kind === 'store_error') notice('購入の復元', 'App Storeにつながりませんでした。しばらくしてから、もう一度お試しください。');
      else if (result.localBlocked) notice('購入の復元', 'この端末のアカウントに購入したものがあるため、引継ぎコードは使いませんでした。コードは、まだ使えます。アカウントをまとめたい場合は、サポートまでご連絡ください。');
      else if (result.recovered && result.credited === 0) notice('購入の復元', 'アカウントを、この端末に引き継ぎました。前の端末では、使えなくなります。持っているものは、この画面の表示で確かめてください。');
      else if (result.incomplete) notice('購入の復元', `一部の購入を、App Storeから読み取れませんでした（確認できた購入: ${result.credited}件）。しばらくしてから、もう一度お試しください。`);
      else if (result.credited > 0) notice('購入の復元', result.recovered ? `別の端末で購入した記録を、この端末に引き継ぎました（${result.credited}件の購入を確認）。前の端末では、使えなくなります。` : `${result.credited}件の購入を確認しました。`);
      else if (result.proofUsed) notice('購入の復元', '引継ぎコードが違うか、期限切れ、または別の端末で使用済みです。前の端末でAppleにサインインして連携できる場合は、設定から引き継いでください。できない場合は、サポートへご連絡ください。');
      else if (result.otherAccount > 0) notice('購入の復元', 'この購入は、別の記録と結びついています。その記録でAppleにサインインしていた場合は、設定の「アカウント」から引き継いでください。');
      else if (result.failed > 0) notice('購入の復元', '購入を確認できませんでした。しばらくしてから、もう一度お試しください。続く場合は、サポートまでご連絡ください。');
      else notice('購入の復元', '復元できる購入は見つかりませんでした。');
    } finally {
      setBusy(false);
    }
  };

  const insets = useSafeAreaInsets();
  const pad = useTabPad();
  const tabMode = !onClose;
  const [boxW, setBoxW] = useState(0);
  const bw = Math.min(boxW || 360, 640); // タブレットでは、看板も中身も中央の細い列にまとめる
  const kb = bw / 1080;

  // 「何が増えるのか」を絵と文で見せてから、購入に進む
  const askItem = (it: (typeof ITEMS)[number]) => {
    const tickets = PRODUCTS[it.key].tickets;
    const what = tickets ? '今日の候補から好きな猫を、\n券1枚につき1匹、追加で迎えられます。' : `3階建て・${BUILDING_ROOMS}部屋の棟が1つ増えます。`;
    confirm(`${it.name}を\n購入しますか？`, `${what}\n${priceOf(it.key, it.yen)}です。`, '購入する', () => void purchase(it.key),
      tickets ? { picture: <TicketArt count={tickets} /> } : { picture: <BuildingArt start={buildingCountOf(state) * BUILDING_ROOMS} />, heightRatio: 0.72 });
  };
  const askGood = (good: (typeof GOODS)[number]) => {
    if (!GOODS_FREE_LOCAL) return confirm(`${good.name}を
購入しますか？`, `ホームの「ホームに出す子」から、部屋に置けます。
${priceOf(itemKey(good.id), good.yen)}です。`, '購入する', () => void purchase(itemKey(good.id)),
      { picture: <Image source={good.src} contentFit="contain" style={{ width: 200, height: 200 }} accessibilityLabel={good.name} /> });
    confirm(`${good.name}を\n手に入れますか？`, 'ホームの「ホームに出す子」から、部屋に置けます。（開発用：無料）', '手に入れる', () => { g.buyGood(good.id); notice('手に入れました', `${good.name}を手に入れました。ホームに出す子の画面から、部屋に置けます。`); },
      { picture: <Image source={good.src} contentFit="contain" style={{ width: 200, height: 200 }} accessibilityLabel={good.name} /> });
  };

  const askBg = (bg: (typeof PAID_BGS)[number]) => {
    if (!GOODS_FREE_LOCAL) return confirm(`${bg.name}を
購入しますか？`, `ホームの「ホームに出す子」から、部屋の背景に選べます。
${priceOf(itemKey(bgKey(bg.id)), bg.paid!.yen)}です。`, '購入する', () => void purchase(itemKey(bgKey(bg.id))),
      { picture: <Image source={bg.src} contentFit="cover" style={{ width: 150, height: 200, borderRadius: 12 }} accessibilityLabel={bg.name} /> });
    confirm(`${bg.name}を
手に入れますか？`, 'ホームの「ホームに出す子」から、部屋の背景に選べます。（開発用：無料）', '手に入れる', () => { g.buyGood(bgKey(bg.id)); notice('手に入れました', `${bg.name}を手に入れました。ホームに出す子の画面から、背景に選べます。`); },
      { picture: <Image source={bg.src} contentFit="cover" style={{ width: 150, height: 200, borderRadius: 12 }} accessibilityLabel={bg.name} /> });
  };

  // お世話アイテム：ニヤーンで買う（円の購入ではない）
  const askCare = (it: CareItem) => confirm(`${it.name}を\n手に入れますか？`, `${fmtNyaan(it.price)}で、${it.uses}回使えます。\nマンションの部屋の「名簿」から、猫に使います。`, '買う', () => {
    if (!g.buyCareItem(it.id)) notice('ニヤーンが足りません', `${it.name}は${fmtNyaan(it.price)}です。いまは${fmtNyaan(state.nyaan)}です。`);
  }, { picture: <Image source={CARE_ITEM_ART[it.id]} contentFit="contain" style={{ width: 200, height: 200 }} accessibilityLabel={it.name} /> });

  const sections: { key: ShopTab; title: string; items: (typeof ITEMS)[number][]; goods: (typeof GOODS)[number][]; bgs: typeof PAID_BGS }[] = [
    { key: 'ticket' as ShopTab, title: 'お迎え券', items: ITEMS.filter((it) => !!PRODUCTS[it.key].tickets), goods: [], bgs: [] },
    { key: 'building' as ShopTab, title: 'マンション', items: ITEMS.filter((it) => !!PRODUCTS[it.key].buildings), goods: [], bgs: [] },
    ...GOODS_CATEGORIES.map((c) => ({ key: c.id as ShopTab, title: c.name, items: [], goods: GOODS.filter((good) => good.category === c.id), bgs: [] })),
    { key: 'bg' as ShopTab, title: 'ホームの背景', items: [], goods: [], bgs: PAID_BGS },
  ].filter((sec) => (tab === 'all' || tab === sec.key) && sec.items.length + sec.goods.length + sec.bgs.length > 0);

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}>
      {tabMode && <Backdrop name="bg/screen-shop" bleed />}
      {/* タブで開いたときは、一覧を下部ナビの上で止める（ナビには下地が無いので、後ろを商品が通ると文字が重なる） */}
      <ScrollView style={{ marginBottom: tabMode ? pad : 0 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabMode ? 24 : 40 }} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
        {/* 店先の看板。板の部分に「ショップ」と書く */}
        <View style={{ alignSelf: 'center', marginTop: tabMode ? Math.max(0, insets.top - 8) : 0, width: bw, height: 330 * kb }}>
          <Pic name="brand/shop-banner" width={bw} />
          <View style={{ position: 'absolute', left: 230 * kb, top: 150 * kb, width: 620 * kb, height: 100 * kb, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
            <T w="x" size={Math.max(20, 30 * (bw / 390))} color={C.ink}>ショップ</T>
          </View>
          {!tabMode && (
            <Tap onPress={onClose} accessibilityLabel="閉じる" style={{ position: 'absolute', right: 12, top: 10 }}>
              <Pic name="button/close-round" height={40} />
            </Tap>
          )}
        </View>
        <View style={s.body}>
          <View style={s.ownsWrap} accessible accessibilityLabel={`もっている数。お迎え券 ${ticketsOf(state)}枚、マンション ${buildingCountOf(state)}棟`}>
            <T w="b" size={11} color={C.sub} style={{ marginBottom: 2 }}>いま もっているもの</T>
            <Slice name="panel/pill-currency" style={s.owns}>
              <Icon name="icon/shop-ticket-1" size={24} />
              <T w="b" size={12} style={{ marginLeft: 4 }}>お迎え券</T>
              <T w="x" size={20} color={C.accent} style={{ marginLeft: 6 }}>{ticketsOf(state)}</T>
              <T w="b" size={12} style={{ marginLeft: 2, marginRight: 14 }}>枚</T>
              <Icon name="icon/shop-building" size={24} />
              <T w="b" size={12} style={{ marginLeft: 4 }}>マンション</T>
              <T w="x" size={20} color={C.accent} style={{ marginLeft: 6 }}>{buildingCountOf(state)}</T>
              <T w="b" size={12} style={{ marginLeft: 2 }}>棟</T>
            </Slice>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 6 }} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
            {TABS.map((t) => (
              <Tap key={t.id} onPress={() => setTab(t.id)} accessibilityLabel={`カテゴリ：${t.name}`}>
                <Slice name={tab === t.id ? 'button/chip-on' : 'button/chip'} style={s.chip}>
                  <Icon name={t.icon} size={22} />
                  <T w="x" size={12} color={tab === t.id ? '#fff' : C.ink} style={{ marginLeft: 3 }}>{t.name}</T>
                </Slice>
              </Tap>
            ))}
          </ScrollView>

          {(tab === 'all' || tab === 'care') && (
            <View>
              <Slice name="panel/shop-section-ribbon" style={s.ribbon}>
                <T w="x" size={14} color={C.ink}>お世話アイテム</T>
              </Slice>
              <T w="b" size={11} color={C.sub} style={{ textAlign: 'center', marginBottom: 8 }}>{`いまの残高 ${fmtNyaan(state.nyaan)}。使うと親密度が上がります`}</T>
              {CARE_ITEMS.map((it) => {
                const have = state.careStock[it.id] ?? 0;
                return (
                  <ShopCard
                    key={it.id}
                    owned={have > 0}
                    thumb={<Image source={CARE_ITEM_ART[it.id]} contentFit="contain" style={{ width: THUMB, height: THUMB }} />}
                    name={it.name}
                    desc={`${fmtNyaan(it.price)}で${it.uses}回分・1回で親密度+${it.bond}`}
                    note={have > 0 ? `残り${have}回` : undefined}
                    right={<PriceButton label={`${it.price}`} onPress={() => askCare(it)} />}
                  />
                );
              })}
            </View>
          )}

          {sections.map((sec) => (
            <View key={sec.key}>
              <Slice name="panel/shop-section-ribbon" style={s.ribbon}>
                <T w="x" size={14} color={C.ink}>{sec.title}</T>
              </Slice>
              {sec.items.map((it) => (
                <ShopCard
                  key={it.key}
                  thumb={<Pic name={it.icon} height={THUMB} />}
                  name={it.name}
                  desc={it.desc}
                  badge={PRODUCTS[it.key].tickets && PRODUCTS[it.key].tickets! > 1 ? <Badge name="badge/shop-pick" text="お得" color="#fff" /> : null}
                  right={<PriceButton label={priceOf(it.key, it.yen)} disabled={busy} onPress={() => askItem(it)} />}
                />
              ))}
              {sec.goods.map((good) => {
                const have = goodsCountOf(state, good.id);
                return (
                  <ShopCard
                    key={good.id}
                    owned={have > 0}
                    thumb={<Image source={good.src} contentFit="contain" style={{ width: THUMB, height: THUMB }} />}
                    name={good.name}
                    desc={good.desc}
                    badge={have > 0 ? <Badge name="badge/shop-owned" text={`持っている ×${have}`} color="#3E6B2A" w={108} /> : null}
                    right={good.free ? null : <PriceButton label={GOODS_FREE_LOCAL ? '無料' : priceOf(itemKey(good.id), good.yen)} disabled={busy} onPress={() => askGood(good)} />}
                  />
                );
              })}
              {sec.bgs.map((bg) => {
                const have = goodsCountOf(state, bgKey(bg.id));
                return (
                  <ShopCard
                    key={bg.id}
                    owned={have > 0}
                    thumb={<Image source={bg.src} contentFit="cover" style={{ width: THUMB * 0.75, height: THUMB, borderRadius: 6 }} />}
                    name={bg.name}
                    desc={bg.paid!.desc}
                    badge={have > 0 ? <Badge name="badge/shop-owned" text="持っている" color="#3E6B2A" w={108} /> : null}
                    right={have > 0 ? null : <PriceButton label={GOODS_FREE_LOCAL ? '無料' : priceOf(itemKey(bgKey(bg.id)), bg.paid!.yen)} disabled={busy} onPress={() => askBg(bg)} />}
                  />
                );
              })}
            </View>
          ))}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <ImgButton skin="ghost-outline" label="出会いの仕組み" height={40} fontSize={13} onPress={() => setOdds(true)} style={{ flex: 1 }} />
          <ImgButton skin="ghost-outline" label="購入を復元" height={40} fontSize={13} disabled={busy} onPress={() => confirm('購入を復元しますか？', 'お迎え券、マンションの棟、グッズ、背景を別の端末から引き継ぐには、引継ぎコードが必要で、前の端末ではそのアカウントを使えなくなります。所持しているにゃこモビーと遊んだ記録は、コードでは引き継がれません。引き継ぐには、Appleでサインインします。', '復元する', () => { void restore(); }, { cancelLabel: 'やめておく' })} style={{ flex: 1 }} />
        </View>
        <Card skin="white" style={{ gap: 6, marginTop: 8 }}>
          <T w="b" size={12}>別の端末の購入を引き継ぐ場合</T>
          <T w="m" size={11} color={C.sub}>お迎え券、マンションの棟、グッズ、背景は、前の端末の「設定 → アカウント」で発行した引継ぎコードを入力して、「購入を復元」を押してください。コードで引き継げるのは、課金したアイテム（お迎え券・マンションの棟・グッズ・背景）だけです。所持しているにゃこモビーと遊んだ記録は、引き継がれません。猫も引き継ぐには、設定からAppleでサインインします。</T>
          <TextInput value={transferCode} onChangeText={setTransferCode} accessibilityLabel="引継ぎコード" placeholder="引継ぎコード" autoCapitalize="none" autoCorrect={false} autoComplete="off" maxLength={160} style={{ color: C.ink, borderWidth: 1, borderColor: C.sub, borderRadius: 8, padding: 12, minHeight: 44 }} />
        </Card>
        {/* 自動更新のサブスクがあるので、購入の画面に利用規約とプライバシーポリシーを置く */}
        <View style={s.legal}>
          <T w="b" size={12} color={C.accent} style={s.link} onPress={withSfx(() => openLink(EULA_URL))} accessibilityRole="link">利用規約（EULA）</T>
          <T w="b" size={12} color={C.accent} style={s.link} onPress={withSfx(() => openLink(PRIVACY_URL))} accessibilityRole="link">プライバシーポリシー</T>
        </View>
        {/* 購入を復元の確認と同じく、ポップで見せる（ポップは OverlayHost に出るので、ここに置いてよい） */}
        <Popup visible={odds} onClose={() => setOdds(false)} maxWidth={340} heightRatio={0.7}>
          <View style={{ flex: 1, padding: 18, gap: 8 }}>
            <T w="x" size={16} style={{ textAlign: 'center', marginTop: 4 }}>出会いの仕組み</T>
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              <T w="m" size={12} color={C.sub} style={{ lineHeight: 18 }}>
              毎晩20時に、その日の出会いの条件がすべてそろった猫が、候補になります。{'\n'}
              ・条件がそろった猫は、全員が候補に出ます。抽選や、数の絞り込みはありません。{'\n'}
              ・候補は、届いた時点で決まっていて、購入では変わりません。{'\n'}
              ・お迎え券は、候補の中から、無料の1匹のほかに迎える猫を選べる券です。条件を飛ばして猫を迎えることはできません。
              </T>
            </ScrollView>
            <ImgButton skin="ghost-outline" label="閉じる" height={48} fontSize={13} onPress={() => setOdds(false)} />
          </View>
        </Popup>
        {!acc.storeAvailable && (
          <T w="m" size={11} color={C.sub} style={{ marginTop: 8 }}>※ この環境（Webや開発用）では、購入できません。iPhoneの実機で、ご利用ください。</T>
        )}
        {__DEV__ && (
          <T w="b" size={11} color={C.sub} style={{ marginTop: 8 }} onPress={withSfx(() => g.grant('ticket', 1))}>（開発用）お迎え券を1枚、無料で足す</T>
        )}
        </View>
      </ScrollView>
      <AgePopup visible={!!askAge} onPick={pickAge} onClose={() => setAskAge(null)} />
      {confirmEl}
    </View>
  );
}

const s = StyleSheet.create({
  body: { alignSelf: 'center', width: '100%', maxWidth: 600, paddingHorizontal: 16, paddingTop: 4 },
  ownsWrap: { alignSelf: 'center', alignItems: 'center', marginBottom: 8 },
  owns: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22 },
  chip: { height: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  ribbon: { height: 40, alignItems: 'center', justifyContent: 'center', marginTop: 10, marginBottom: 6 },
  cardWrap: { marginBottom: 12 },
  card: { minHeight: 100, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 28, paddingRight: 26, paddingVertical: 20 },
  thumb: { width: THUMB, height: THUMB, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: 30, top: -8 },
  legal: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 12 },
  link: { textDecorationLine: 'underline' },
});
