import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  useColorScheme,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/query-client";
import { Avatar } from "@/components/Avatar";
import Colors from "@/constants/colors";

interface Post {
  id: string;
  text: string;
  imageUrl?: string;
  createdAt: string;
  userId: string;
  likesCount: number;
  likedByViewer: boolean;
  savedByViewer: boolean;
  user?: {
    id: string;
    username: string;
    avatarColor?: string;
  };
}

interface Props {
  post: Post;
  currentUserId?: string;
  onDelete?: () => void;
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function PostCard({ post, currentUserId, onDelete }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = isDark ? Colors.dark : Colors.light;
  const A = isDark ? Colors.accentDark : Colors.accent;
  const qc = useQueryClient();

  const [liked, setLiked] = useState(post.likedByViewer);
  const [likeCount, setLikeCount] = useState(post.likesCount);
  const [saved, setSaved] = useState(post.savedByViewer);

  const likeMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/posts/${post.id}/like`),
    onMutate: () => {
      setLiked((prev) => {
        setLikeCount((c) => (prev ? c - 1 : c + 1));
        return !prev;
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/posts/feed"] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/posts/${post.id}/save`),
    onMutate: () => {
      setSaved((prev) => !prev);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/posts/feed"] });
      qc.invalidateQueries({ queryKey: ["/api/profile/saved"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/posts/${post.id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/posts/feed"] });
      onDelete?.();
    },
  });

  const handleDelete = () => {
    Alert.alert("Delete Post", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteMutation.mutate(),
      },
    ]);
  };

  return (
    <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
      <View style={styles.header}>
        <Avatar
          username={post.user?.username ?? "?"}
          color={post.user?.avatarColor ?? "#7C6EFF"}
          size={38}
        />
        <View style={styles.headerText}>
          <Text style={[styles.username, { color: C.text }]}>
            {post.user?.username ?? "Unknown"}
          </Text>
          <Text style={[styles.time, { color: C.textSecondary }]}>
            {timeAgo(post.createdAt)}
          </Text>
        </View>
        {currentUserId === post.userId && (
          <Pressable onPress={handleDelete} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color={C.textSecondary} />
          </Pressable>
        )}
      </View>

      <Text style={[styles.text, { color: C.text }]}>{post.text}</Text>

      <View style={styles.actions}>
        <Pressable
          style={styles.actionBtn}
          onPress={() => likeMutation.mutate()}
          hitSlop={8}
        >
          <Ionicons
            name={liked ? "heart" : "heart-outline"}
            size={22}
            color={liked ? "#FF3B5C" : C.textSecondary}
          />
          <Text style={[styles.actionText, { color: C.textSecondary }]}>
            {likeCount > 0 ? likeCount : ""}
          </Text>
        </Pressable>

        <Pressable
          style={styles.actionBtn}
          onPress={() => saveMutation.mutate()}
          hitSlop={8}
        >
          <Ionicons
            name={saved ? "bookmark" : "bookmark-outline"}
            size={22}
            color={saved ? A : C.textSecondary}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  headerText: {
    flex: 1,
  },
  username: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  time: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 1,
  },
  text: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 14,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
});
