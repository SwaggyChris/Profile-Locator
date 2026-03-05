import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Modal,
  useColorScheme,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { apiRequest } from "@/lib/query-client";
import { PostCard } from "@/components/PostCard";
import { useAuth } from "@/context/AuthContext";
import Colors from "@/constants/colors";

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = isDark ? Colors.dark : Colors.light;
  const A = isDark ? Colors.accentDark : Colors.accent;
  const { user } = useAuth();
  const qc = useQueryClient();

  const [showCompose, setShowCompose] = useState(false);
  const [postText, setPostText] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  const { data: posts = [], isLoading, refetch, isRefetching } = useQuery<any[]>({
    queryKey: ["/api/posts/feed"],
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/posts", { text: postText }),
    onSuccess: () => {
      setPostText("");
      setShowCompose(false);
      qc.invalidateQueries({ queryKey: ["/api/posts/feed"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const handlePost = () => {
    if (!postText.trim()) return;
    createMutation.mutate();
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: C.background, borderBottomColor: C.border }]}>
        <Text style={[styles.logo, { color: C.text }]}>Connext</Text>
        <Pressable
          style={[styles.composeBtn, { backgroundColor: A }]}
          onPress={() => { setShowCompose(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        >
          <Ionicons name="add" size={20} color="#FFF" />
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={A} />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <PostCard post={item} currentUserId={user?.id} />
          )}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: botPad }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={A}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="newspaper-outline" size={48} color={C.textSecondary} />
              <Text style={[styles.emptyTitle, { color: C.text }]}>No posts yet</Text>
              <Text style={[styles.emptyText, { color: C.textSecondary }]}>
                Be the first to share something
              </Text>
            </View>
          }
        />
      )}

      <Modal visible={showCompose} animationType="slide" presentationStyle="formSheet">
        <View style={[styles.compose, { backgroundColor: C.background }]}>
          <View style={[styles.composeHeader, { borderBottomColor: C.border }]}>
            <Pressable onPress={() => setShowCompose(false)} hitSlop={8}>
              <Ionicons name="close" size={24} color={C.text} />
            </Pressable>
            <Text style={[styles.composeTitle, { color: C.text }]}>New Post</Text>
            <Pressable
              onPress={handlePost}
              disabled={!postText.trim() || createMutation.isPending}
              style={[
                styles.postBtn,
                { backgroundColor: postText.trim() ? A : C.border },
              ]}
            >
              <Text style={[styles.postBtnText, { color: postText.trim() ? "#FFF" : C.textSecondary }]}>
                Post
              </Text>
            </Pressable>
          </View>
          <TextInput
            style={[styles.composeInput, { color: C.text }]}
            placeholder="What's on your mind?"
            placeholderTextColor={C.textSecondary}
            value={postText}
            onChangeText={setPostText}
            multiline
            autoFocus
            maxLength={500}
          />
          <Text style={[styles.charCount, { color: C.textSecondary }]}>
            {postText.length}/500
          </Text>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  logo: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    letterSpacing: -0.5,
  },
  composeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 18 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14 },
  compose: { flex: 1 },
  composeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  composeTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
  },
  postBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  postBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  composeInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    padding: 20,
    textAlignVertical: "top",
    lineHeight: 24,
  },
  charCount: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    textAlign: "right",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
});
