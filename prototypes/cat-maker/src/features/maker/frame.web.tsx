import { useEffect, useRef } from 'react';
import { editor } from './editor';
import type { FrameProps } from './frame';

export default function Frame({ receive, failed }: FrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const handler = useRef(receive);
  useEffect(() => { handler.current = receive; }, [receive]);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      const target = frame.current?.contentWindow;
      if (target && event.source === target && typeof event.data === 'string')
        handler.current(event.data, maker => target.postMessage({ maker }, '*'));
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, []);
  return <iframe ref={frame} title="うちの子をつくる" sandbox="allow-scripts"
    srcDoc={editor} onError={failed} style={{ flex: 1, border: 0, width: '100%' }} />;
}
