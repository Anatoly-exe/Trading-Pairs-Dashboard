import { ref, onBeforeUnmount } from "vue";

export function useBinanceWS(url, onMessage) {
  let ws = null;
  let timer = null;
  let manualClose = false;

  const connect = () => {
    if (ws?.readyState === WebSocket.OPEN) return;

    ws = new WebSocket(url);
    ws.onopen = () => console.log("WS connected");
    ws.onmessage = (e) => onMessage(JSON.parse(e.data));
    ws.onerror = (e) => console.error("WS error:", e);
    ws.onclose = () => {
      ws = null;
      if (!manualClose && !timer) {
        timer = setTimeout(() => {
          timer = null;
          connect();
        }, 3000);
      }
    };
  };

  const disconnect = () => {
    manualClose = true;
    if (timer) clearTimeout(timer);
    if (ws) ws.close();
    ws = null;
    timer = null;
  };

  onBeforeUnmount(disconnect);

  return { connect, disconnect };
}
