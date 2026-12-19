import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CAT_BY_ID } from '../../ui/base';
import { Overlay } from '../../ui/Overlay';
import { CAT_ROLL } from '../../data/catRoll';
import { readArt } from './art';
import Frame, { type FrameProps } from './frame';
import { breeds, validProfile, type Profile } from './profile';
import { useGame } from '../../core/game';
import { PERSONAL_CAT_UID } from '../../core/personalCat';

type Props = { full: boolean; close: () => void };
function Button({ label, press }: { label: string; press: () => void }) {
  return <Pressable accessibilityRole="button" onPress={press} style={s.button}><Text style={s.label}>{label}</Text></Pressable>;
}
export default function Maker({ full, close }: Props) {
  const { state, savePersonalCat } = useGame();
  const personal = state.pets[PERSONAL_CAT_UID];
  const current = personal?.appearance;
  const [status, setStatus] = useState<'loading'|'ready'|'failed'|'saving'>('loading');
  const [confirm, setConfirm] = useState<'remove'|'leave'|null>(null);
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => {
    if (status !== 'loading') return;
    const timeout = setTimeout(() => setStatus('failed'), 45000);
    return () => clearTimeout(timeout);
  }, [status]);
  const save = async (cat: Profile | null, reply?: (data: object) => void) => {
    if (busy.current) return;
    busy.current = true;
    setConfirm(null);
    setStatus('saving');
    try {
      if (!await savePersonalCat(cat)) throw new Error('Save failed');
      close();
    } catch {
      busy.current = false;
      setError(true);
      setStatus('ready');
      reply?.({ type: 'error' });
    }
  };
  const receive: FrameProps['receive'] = (message, reply) => {
    if (busy.current) return;
    // 肖像と8コマの PNG は、それぞれプロフィールの上限まで受け取る。
    if (message.length > 3620000) { reply({ type: 'error' }); return; }
    try {
      const data = JSON.parse(message);
      if (data.type === 'init') reply({ type: 'start', recipe: current?.recipe });
      if (data.type === 'failed') setStatus('failed');
      if (data.type === 'ready') setStatus('ready');
      if (data.type === 'asset' && breeds.has(data.id)) {
        const key = data.id + (data.roll ? '/roll' : '/still');
        const src = data.roll ? CAT_ROLL[data.id] : CAT_BY_ID[data.id].image;
        readArt(src).then(uri => { if (active.current) reply({ type: 'asset', key, src: uri }); })
          .catch(() => { if (active.current) reply({ type: 'asset', key }); });
      }
      if (data.type === 'save') {
        if (validProfile(data.profile)) void save(data.profile, reply);
        else reply({ type: 'error' });
      }
    } catch { setStatus('failed'); }
  };
  const exit = () => {
    if (busy.current) return;
    if (confirm) setConfirm(null);
    else if (status === 'ready') setConfirm('leave');
    else close();
  };
  return <Overlay visible onRequestClose={exit}>
    <SafeAreaView style={s.body}>
      <View style={s.bar}>
        <Button label="閉じる" press={exit} />
        <Text style={s.note}>うちの子を迎える</Text>
        {personal && <Button label="削除" press={() => setConfirm('remove')} />}
      </View>
      {full && <Text style={s.note}>部屋が満室でも迎えられます。空きを作ると名簿から部屋に出せます。</Text>}
      {error && <Text style={s.note}>保存先を確認できません。もう一度お試しください。</Text>}
      {status === 'failed'
        ? <Text style={s.note}>読み込めませんでした。一度閉じてから開き直してください。</Text>
        : <View style={s.frame}>
          <Frame receive={receive} failed={() => setStatus('failed')} />
          {status !== 'ready' && <View style={s.cover}><ActivityIndicator color="#975036" /></View>}
        </View>}
      {confirm && <View style={s.cover}>
        <Text style={s.note}>{confirm === 'remove' ? '保存したうちの子を削除しますか？' : '保存せずに閉じますか？'}</Text>
        <View style={s.bar}><Button label="戻る" press={() => setConfirm(null)} />
        <Button label={confirm === 'remove' ? '削除する' : '閉じる'} press={confirm === 'remove' ? () => void save(null) : close} /></View>
      </View>}
    </SafeAreaView>
  </Overlay>;
}
const s = StyleSheet.create({
  body: { flex: 1, backgroundColor: '#fffaf3' },
  frame: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, gap: 10 },
  button: { padding: 12, minHeight: 44 },
  label: { fontWeight: '700', color: '#8e4029' },
  note: { fontSize: 13, color: '#5d493a', textAlign: 'center', paddingVertical: 6 },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: '#fffaf3', justifyContent: 'center', alignItems: 'center' },
});

