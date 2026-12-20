// アプリの起動で最初に読み込み、端末の言語を決める。iPhone は言語を変えるとアプリが開き直るので、起動時の一度でよい。
import { getLocales } from 'expo-localization';
import { Platform } from 'react-native';
import en from './en.json';
import ko from './ko.json';
import { missing, setLanguage, type Lang } from './index';

function deviceLang(): Lang {
  // 開発中の Web は、?lang=en / ?lang=ko で確かめられる
  const forced = __DEV__ && Platform.OS === 'web' && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('lang') : null;
  const code = forced ?? getLocales()[0]?.languageCode;
  return code === 'ja' ? 'ja' : code === 'ko' ? 'ko' : 'en';
}

const lang = deviceLang();
setLanguage(lang, lang === 'en' ? en : lang === 'ko' ? ko : {});
if (__DEV__) (globalThis as { __i18nMissing?: Set<string> }).__i18nMissing = missing; // 訳し漏れを画面で確かめる用
