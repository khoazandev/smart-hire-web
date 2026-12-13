/**
 * ═══════════════════════════════════════════════════════════
 *  Notification Store (Zustand)
 *
 *  Manages notification state with REST + realtime updates.
 * ═══════════════════════════════════════════════════════════
 */

import { getErrorMessage } from "@/shared/lib/api-error";
import { create } from "zustand";
import {
notificationApi,
type NotificationDto,
} from "../api/notification-api";

interface NotificationState {
  /** List of notifications (most recent first) */
  notifications: NotificationDto[];
  /** Number of unread notifications */
  unreadCount: number;
  /** Loading state */
  isLoading: boolean;
  /** Error message if last fetch failed */
  error: string | null;
  /** Total pages from server */
  totalPages: number;
  /** Current page */
  currentPage: number;
}

interface NotificationActions {
  /** Fetch notifications from REST API */
  fetchNotifications: (page?: number) => Promise<void>;
  /** Fetch unread count from REST API */
  fetchUnreadCount: () => Promise<void>;
  /** Mark a single notification as read */
  markAsRead: (id: number) => Promise<void>;
  /** Mark all notifications as read */
  markAllAsRead: () => Promise<void>;
  /** Mark a single notification as read locally (for instant UI update) */
  markReadLocally: (id: number) => void;
  /** Add a notification from realtime WebSocket event */
  addRealtimeNotification: (notification: NotificationDto) => void;
  /** Increment unread count (when any realtime event arrives) */
  incrementUnread: () => void;
}

export const useNotificationStore = create<
  NotificationState & NotificationActions
>((set, get) => ({
  // ─── State ─────────────────────────────────────────────
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  totalPages: 0,
  currentPage: 0,

  // ─── Actions ───────────────────────────────────────────

  fetchNotifications: async (page = 0) => {
    set({ isLoading: true, error: null });
    try {
      const { data: wrapper } = await notificationApi.list(page, 20);
      const pageData = wrapper.data;
      const incoming = pageData?.content ?? [];
      set((state) => {
        if (page === 0) {
          return {
            notifications: incoming,
            totalPages: pageData?.totalPages ?? 0,
            currentPage: pageData?.number ?? 0,
          };
        }
        const existingIds = new Set(state.notifications.map((n) => n.id));
        const uniqueIncoming = incoming.filter((n) => !existingIds.has(n.id));
        return {
          notifications: [...state.notifications, ...uniqueIncoming],
          totalPages: pageData?.totalPages ?? state.totalPages,
          currentPage: pageData?.number ?? page,
        };
      });
    } catch (err) {
      console.error("[NotificationStore] fetchNotifications error:", err);
      set({ error: getErrorMessage(err, "Không thể tải thông báo.") });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const { data: wrapper } = await notificationApi.getUnreadCount();
      set({ unreadCount: wrapper.data?.unreadCount ?? 0 });
    } catch (err) {
      console.error("[NotificationStore] fetchUnreadCount error:", err);
    }
  },

  markAsRead: async (id: number) => {
    const target = get().notifications.find((n) => n.id === id);
    if (target?.isRead) return;
    try {
      await notificationApi.markAsRead(id);
      set((state) => {
        const current = state.notifications.find((n) => n.id === id);
        if (current?.isRead) return state;
        return {
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          ),
          unreadCount: Math.max(0, state.unreadCount - 1),
        };
      });
    } catch (err) {
      console.error("[NotificationStore] markAsRead error:", err);
    }
  },

  markAllAsRead: async () => {
    try {
      await notificationApi.markAllAsRead();
      set((state) => ({
        notifications: state.notifications.map((n) => ({
          ...n,
          isRead: true,
        })),
        unreadCount: 0,
      }));
    } catch (err) {
      console.error("[NotificationStore] markAllAsRead error:", err);
    }
  },

  markReadLocally: (id: number) => {
    set((state) => {
      const current = state.notifications.find((n) => n.id === id);
      if (!current || current.isRead) return state;
      return {
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      };
    });
  },

  addRealtimeNotification: (notification: NotificationDto) => {
    set((state) => {
      // Prevent duplicates
      const exists = state.notifications.some((n) => n.id === notification.id);
      if (exists) return state;

      return {
        notifications: [notification, ...state.notifications],
        unreadCount: notification.isRead ? state.unreadCount : state.unreadCount + 1,
      };
    });
  },

  incrementUnread: () => {
    set((state) => ({ unreadCount: state.unreadCount + 1 }));
  },
}));
