import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  useColorScheme,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/query-client";
import { Avatar } from "@/components/Avatar";
import Colors from "@/constants/colors";

interface Notification {
  id: string;
  type: string;
  read: boolean;
  createdAt: string;
  fromUser?: {
    id: string;
    username: string;
    avatarColor?: string;
  };
  post?: { text: string } | null;
}

function timeAgo(dateStr: string) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = isDark ? Colors.dark : Colors.light;
  const A = isDark ? Colors.accentDark : Colors.accent;
  const qc = useQueryClient();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  const { data: notifs = [], isLoading } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
  });

  const markRead = useMutation({
    mutationFn: () => apiRequest("POST", "/api/notifications/read"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/notifications"] });
      qc.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
    },
  });

  useEffect(() => {
    const hasUnread = notifs.some((n) => !n.read);
    if (hasUnread && !markRead.isPending) {
      markRead.mutate();
    }
  }, [notifs, markRead.isPending]);

  const getNotifText = (n: Notification) => {
    if (n.type === "like") return "liked your post";
    return "interacted with you";
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: C.background, borderBottomColor: C.border }]}>
        <Text style={[styles.title, { color: C.text }]}>Notifications</Text>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={A} />
        </View>
      ) : (
        <FlatList
          data={notifs}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: botPad }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View
              style={[
                styles.notifRow,
                { backgroundColor: C.background, borderBottomColor: C.border },
                !item.read && { backgroundColor: A + "08" },
              ]}
            >
              <Avatar
                username={item.fromUser?.username ?? "?"}
                color={item.fromUser?.avatarColor ?? "#7C6EFF"}
                size={44}
              />
              <View style={styles.notifContent}>
                <Text style={[styles.notifText, { color: C.text }]}>
                  <Text style={styles.notifUser}>{item.fromUser?.username ?? "Someone"}</Text>
                  {" "}{getNotifText(item)}
                </Text>
                {item.post && (
                  <Text style={[styles.notifPostText, { color: C.textSecondary }]} numberOfLines={1}>
                    {item.post.text}
                  </Text>
                )}
                <Text style={[styles.notifTime, { color: C.textSecondary }]}>
                  {timeAgo(item.createdAt)}
                </Text>
              </View>
              {item.type === "like" && (
                <Ionicons name="heart" size={18} color="#FF3B5C" />
              )}
              {!item.read && (
                <View style={[styles.unreadDot, { backgroundColor: A }]} />
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-outline" size={48} color={C.textSecondary} />
              <Text style={[styles.emptyTitle, { color: C.text }]}>No notifications</Text>
              <Text style={[styles.emptyText, { color: C.textSecondary }]}>
                When someone likes your post, you'll see it here
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 24, letterSpacing: -0.5 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  notifRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  notifContent: { flex: 1 },
  notifText: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  notifUser: { fontFamily: "Inter_700Bold" },
  notifPostText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 2,
    fontStyle: "italic",
  },
  notifTime: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 4 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  empty: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 18 },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 40,
  },
});
