// 作成ページを、Expo に入っている WebView で出す
import { DomWebView, type DomWebViewRef } from '@expo/dom-webview';
import { useRef } from 'react';
import { editor } from './editor';

export type FrameProps = {
  receive: (message: string, reply: (data: object) => void) => void;
  failed: () => void;
};
const source = { uri: `data:text/html;charset=utf-8,${encodeURIComponent(editor)}` };

export default function Frame({ receive, failed }: FrameProps) {
  const ref = useRef<DomWebViewRef>(null);
  return <DomWebView ref={ref} source={source} style={{ flex: 1 }}
    onContentProcessDidTerminate={failed} onRenderProcessGone={failed}
    onMessage={event => receive(event.nativeEvent.data, data => {
      ref.current?.injectJavaScript('window.receiveMaker(' + JSON.stringify(data) + ');true;');
    })} />;
}
