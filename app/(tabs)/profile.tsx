import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ScrollView,
  useColorScheme,
  ActivityIndicator,
  Platform,
  Alert,
  TextInput,
  Modal,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { PostCard } from "@/components/PostCard";
import { Avatar } from "@/components/Avatar";
import { useAuth } from "@/context/AuthContext";
import Colors from "@/constants/colors";

const AVATAR_COLORS = [
  "#7C6EFF", "#FF6B9D", "#FF8C42", "#4FC3F7",
  "#66BB6A", "#EF5350", "#AB47BC", "#26C6DA",
];

type ProfileTab = "posts" | "saved";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = isDark ? Colors.dark : Colors.light;
  const A = isDark ? Colors.accentDark : Colors.accent;
  const { user, logout, updateProfile } = useAuth();
  const qc = useQueryClient();

  const [tab, setTab] = useState<ProfileTab>("posts");
  const [showEdit, setShowEdit] = useState(false);
  const [editBio, setEditBio] = useState(user?.bio ?? "");
  const [editColor, setEditColor] = useState(user?.avatarColor ?? AVATAR_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  const { data: myPosts = [], isLoading: postsLoading, refetch: refetchPosts } = useQuery<any[]>({
    queryKey: ["/api/profile", user?.id, "posts"],
    queryFn: async () => {
      const { getApiUrl } = await import("@/lib/query-client");
      const { fetch } = await import("expo/fetch");
      const base = getApiUrl();
      const url = new URL(`/api/profile/${user?.id}/posts`, base);
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!user,
  });

  const { data: savedPosts = [], isLoading: savedLoading, refetch: refetchSaved } = useQuery<any[]>({
    queryKey: ["/api/profile/saved"],
    enabled: !!user,
  });

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await updateProfile({ bio: editBio, avatarColor: editColor });
      setShowEdit(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => {
          logout();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const currentPosts = tab === "posts" ? myPosts : savedPosts;
  const isLoading = tab === "posts" ? postsLoading : savedLoading;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: C.background, borderBottomColor: C.border }]}>
        <Text style={[styles.title, { color: C.text }]}>Profile</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={() => router.push("/info")} hitSlop={8}>
            <Ionicons name="information-circle-outline" size={22} color={C.textSecondary} />
          </Pressable>
          <Pressable onPress={() => { setEditBio(user?.bio ?? ""); setEditColor(user?.avatarColor ?? AVATAR_COLORS[0]); setShowEdit(true); }} hitSlop={8}>
            <Ionicons name="create-outline" size={22} color={A} />
          </Pressable>
          <Pressable onPress={handleLogout} hitSlop={8}>
            <Ionicons name="log-out-outline" size={22} color={C.textSecondary} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={currentPosts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingBottom: botPad }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => { refetchPosts(); refetchSaved(); }}
            tintColor={A}
          />
        }
        ListHeaderComponent={
          <>
            <View style={[styles.profileCard, { backgroundColor: C.card, borderColor: C.border }]}>
              <Avatar username={user?.username ?? ""} color={user?.avatarColor ?? "#7C6EFF"} size={72} />
              <Text style={[styles.username, { color: C.text }]}>{user?.username}</Text>
              {user?.bio ? (
                <Text style={[styles.bio, { color: C.textSecondary }]}>{user.bio}</Text>
              ) : null}
              <View style={styles.stats}>
                <View style={styles.statItem}>
                  <Text style={[styles.statNum, { color: C.text }]}>{myPosts.length}</Text>
                  <Text style={[styles.statLabel, { color: C.textSecondary }]}>Posts</Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: C.border }]} />
                <View style={styles.statItem}>
                  <Text style={[styles.statNum, { color: C.text }]}>{savedPosts.length}</Text>
                  <Text style={[styles.statLabel, { color: C.textSecondary }]}>Saved</Text>
                </View>
              </View>
            </View>

            <View style={[styles.tabBar, { borderBottomColor: C.border }]}>
              {(["posts", "saved"] as const).map((t) => (
                <Pressable
                  key={t}
                  style={[styles.tabBtn, tab === t && { borderBottomColor: A, borderBottomWidth: 2 }]}
                  onPress={() => setTab(t)}
                >
                  <Ionicons
                    name={t === "posts" ? "grid-outline" : "bookmark-outline"}
                    size={20}
                    color={tab === t ? A : C.textSecondary}
                  />
                  <Text style={[styles.tabLabel, { color: tab === t ? A : C.textSecondary }]}>
                    {t === "posts" ? "Posts" : "Saved"}
                  </Text>
                </Pressable>
              ))}
            </View>

            {isLoading && (
              <View style={styles.center}>
                <ActivityIndicator color={A} />
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <PostCard
            post={item}
            currentUserId={user?.id}
            onDelete={() => {
              qc.invalidateQueries({ queryKey: ["/api/profile", user?.id, "posts"] });
              qc.invalidateQueries({ queryKey: ["/api/posts/feed"] });
            }}
          />
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <Ionicons
                name={tab === "posts" ? "camera-outline" : "bookmark-outline"}
                size={48}
                color={C.textSecondary}
              />
              <Text style={[styles.emptyTitle, { color: C.text }]}>
                {tab === "posts" ? "No posts yet" : "No saved posts"}
              </Text>
              <Text style={[styles.emptyText, { color: C.textSecondary }]}>
                {tab === "posts"
                  ? "Share your first post from the home feed"
                  : "Save posts by tapping the bookmark icon"}
              </Text>
            </View>
          ) : null
        }
      />

      <Modal visible={showEdit} animationType="slide" presentationStyle="formSheet">
        <View style={[styles.editSheet, { backgroundColor: C.background }]}>
          <View style={[styles.sheetHeader, { borderBottomColor: C.border }]}>
            <Pressable onPress={() => setShowEdit(false)} hitSlop={8}>
              <Ionicons name="close" size={24} color={C.text} />
            </Pressable>
            <Text style={[styles.sheetTitle, { color: C.text }]}>Edit Profile</Text>
            <Pressable
              onPress={handleSaveProfile}
              disabled={saving}
              style={[styles.saveBtn, { backgroundColor: A }]}
            >
              {saving ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.saveBtnText}>Save</Text>
              )}
            </Pressable>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.editContent}>
            <View style={styles.editAvatarRow}>
              <Avatar username={user?.username ?? ""} color={editColor} size={72} />
            </View>

            <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Avatar Color</Text>
            <View style={styles.colorRow}>
              {AVATAR_COLORS.map((c) => (
                <Pressable
                  key={c}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    editColor === c && styles.colorDotSelected,
                  ]}
                  onPress={() => setEditColor(c)}
                />
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Bio</Text>
            <View style={[styles.bioInput, { borderColor: C.border, backgroundColor: C.card }]}>
              <TextInput
                style={[styles.bioInputText, { color: C.text }]}
                value={editBio}
                onChangeText={setEditBio}
                placeholder="Write something about yourself..."
                placeholderTextColor={C.textSecondary}
                multiline
                maxLength={160}
              />
            </View>
            <Text style={[styles.charCount, { color: C.textSecondary }]}>{editBio.length}/160</Text>
          </ScrollView>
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
  title: { fontFamily: "Inter_700Bold", fontSize: 24, letterSpacing: -0.5 },
  headerActions: { flexDirection: "row", gap: 16, alignItems: "center" },
  profileCard: {
    margin: 16,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
  },
  username: { fontFamily: "Inter_700Bold", fontSize: 20 },
  bio: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 2,
  },
  stats: { flexDirection: "row", alignItems: "center", marginTop: 8, gap: 24 },
  statItem: { alignItems: "center", gap: 4 },
  statNum: { fontFamily: "Inter_700Bold", fontSize: 20 },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 12 },
  statDivider: { width: 1, height: 32 },
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
  },
  tabLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  center: { paddingTop: 40, alignItems: "center" },
  empty: { alignItems: "center", paddingTop: 60, gap: 12, paddingHorizontal: 40 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 18 },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  editSheet: { flex: 1 },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 56,
    alignItems: "center",
  },
  saveBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#FFF" },
  editContent: { padding: 24, gap: 12 },
  editAvatarRow: { alignItems: "center", marginBottom: 8 },
  fieldLabel: { fontFamily: "Inter_500Medium", fontSize: 13, marginBottom: 4 },
  colorRow: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginBottom: 8 },
  colorDot: { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: { borderWidth: 3, borderColor: "#FFF", transform: [{ scale: 1.15 }] },
  bioInput: { borderWidth: 1, borderRadius: 12, padding: 14, minHeight: 100 },
  bioInputText: { fontFamily: "Inter_400Regular", fontSize: 15, textAlignVertical: "top" },
  charCount: { fontFamily: "Inter_400Regular", fontSize: 12, textAlign: "right" },
});
