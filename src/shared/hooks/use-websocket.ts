"use client";

/**
 * ═══════════════════════════════════════════════════════════
 *  useWebSocket — React hook for STOMP WebSocket connection
 *
 *  Manages connect/disconnect lifecycle tied to auth state.
 *  Subscribes to the user's personal notification queue and
 *  dispatches events to the notification store.
 * ═══════════════════════════════════════════════════════════
 */

import { useAuth } from "@/features/auth/hooks/use-auth";
import { tokenStorage } from "@/features/auth/lib/token-storage";
import type { NotificationDto } from "@/features/notifications/api/notification-api";
import { useNotificationStore } from "@/features/notifications/stores/notification-store";
import { createStompClient } from "@/shared/lib/websocket-client";
import type { RealtimeEvent } from "@/shared/types/realtime";
import { EventType } from "@/shared/types/realtime";
import type { Client,IMessage } from "@stomp/stompjs";
import { useEffect,useRef } from "react";

interface UseWebSocketOptions {
  /** Callback when any realtime event arrives */
  onEvent?: (event: RealtimeEvent) => void;
}

/**
 * Hook that manages the STOMP WebSocket lifecycle.
 * Only connects when the user is authenticated.
 */
export function useWebSocket(options: UseWebSocketOptions = {}) {
  const { user, isAuthenticated } = useAuth();
  const clientRef = useRef<Client | null>(null);
  const onEventRef = useRef(options.onEvent);
  const addRealtimeNotification = useNotificationStore((s) => s.addRealtimeNotification);
  const fetchUnreadCount = useNotificationStore((s) => s.fetchUnreadCount);

  useEffect(() => {
    onEventRef.current = options.onEvent;
  }, [options.onEvent]);

  const userId = user?.id;

  useEffect(() => {
    // Only connect when authenticated and not in offline mock mode
    if (!isAuthenticated || !userId || process.env.NEXT_PUBLIC_ENABLE_MOCK === "true") return;

    const token = tokenStorage.getAccessToken();
    if (!token) return;

    const client = createStompClient(token);
    clientRef.current = client;

    client.onConnect = () => {
      if (process.env.NODE_ENV === 'development') {
        console.info("[WebSocket] Connected as user:", userId);
      }

      // Subscribe to personal notification queue.
      // Spring's user destination prefix handles routing to the
      // correct user based on the authenticated principal from CONNECT.
      client.subscribe(
        "/user/queue/notifications",
        (message: IMessage) => {
          try {
            const parsed: unknown = JSON.parse(message.body);
            if (!parsed || typeof parsed !== "object") return;
            const event = parsed as RealtimeEvent;

            // Handle NEW_NOTIFICATION events → add to store
            if (event.type === EventType.NEW_NOTIFICATION && event.payload && typeof event.payload === "object") {
              const notif = event.payload as NotificationDto;
              addRealtimeNotification(notif);
            } else {
              // For other events, just bump the unread count
              // (the backend also creates a notification for stage changes, etc.)
              fetchUnreadCount();
            }

            // Fire custom callback via ref (avoids stale closure)
            onEventRef.current?.(event);
          } catch (err) {
            console.error("[WebSocket] Error parsing message:", err);
          }
        }
      );
    };

    client.onStompError = (frame) => {
      console.error("[WebSocket] STOMP error:", frame.headers.message);
    };

    client.onWebSocketClose = () => {
      // auto-reconnect is handled by STOMP client
    };

    // Activate (connect)
    client.activate();

    // Cleanup on unmount or auth change
    return () => {
      const current = clientRef.current;
      clientRef.current = null;
      if (current) {
        void current.deactivate().catch(() => {});
      }
    };
  }, [isAuthenticated, userId, addRealtimeNotification, fetchUnreadCount]);
}
