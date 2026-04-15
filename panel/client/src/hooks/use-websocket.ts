import { useEffect, useRef } from 'react';
import { useQueryClient, useQuery } from '@tanstack/react-query';

export function useWebSocket() {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);
  // FIX: Track whether the hook is still mounted to prevent reconnect after unmount
  const mountedRef = useRef(true);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: wsConfig } = useQuery({
    queryKey: ['/api/websocket/config'],
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    mountedRef.current = true;

    let wsUrl: string;
    if (wsConfig && (wsConfig as any).enabled && (wsConfig as any).serverUrl) {
      wsUrl = (wsConfig as any).serverUrl;
    } else {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      wsUrl = `${protocol}//${window.location.host}/ws`;
    }

    function connect() {
      // FIX: Don't reconnect if the component has unmounted
      if (!mountedRef.current) return;

      console.log('Connecting to WebSocket:', wsUrl);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'sessions_updated') {
            queryClient.setQueryData(['/api/sessions'], message.data);
          }
        } catch (error) {
          console.error('WebSocket message parsing error:', error);
        }
      };

      ws.onopen = () => console.log('WebSocket connection established');
      ws.onerror = (error) => console.error('WebSocket error:', error);

      ws.onclose = () => {
        if (!mountedRef.current) return; // FIX: Don't schedule reconnect after unmount
        console.log('WebSocket connection closed, reconnecting in 3s...');
        reconnectTimerRef.current = setTimeout(connect, 3000);
      };
    }

    connect();

    return () => {
      mountedRef.current = false;
      // FIX: Cancel any pending reconnect timer on cleanup
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [queryClient, wsConfig]);
}
