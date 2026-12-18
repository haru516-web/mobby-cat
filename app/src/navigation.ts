import { Animated } from 'react-native';
import { TabKey } from './ui/kit';

export type NoticeTab = 'notice' | 'history' | 'upcoming';

export type ScreenProps = {
  go: (tab: TabKey) => void;
  openShop: () => void;
  openSettings: () => void;
  openLoginRecord: () => void;
  openNotice: (tab?: NoticeTab) => void;
  openCamera: () => void;
  width: number; // 画面の内容幅（pt）
  veil: Animated.Value; // 画面をまたぐ暗転の濃さ（0=なし〜1=真っ暗）。App が黒をかぶせる。マンション→部屋のズームで、切り替えの前後に動かす
};
