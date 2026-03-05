import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  useColorScheme,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, getApiUrl } from "@/lib/query-client";
import { Avatar } from "@/components/Avatar";
import { useAuth } from "@/context/AuthContext";
import Colors from "@/constants/colors";
import { fetch } from "expo/fetch";

interface NearbyUser {
  id: string;
  username: string;
  bio: string;
  avatarColor: string;
  distanceKm: number;
}

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = isDark ? Colors.dark : Colors.light;
  const A = isDark ? Colors.accentDark : Colors.accent;
  const { user } = useAuth();

  const [locationGranted, setLocationGranted] = useState<boolean | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [sharing, setSharing] = useState(false);

  // If the user already shared location before, reuse it so Nearby works immediately.
  useEffect(() => {
    if (
      typeof user?.latitude === "number" &&
      typeof user?.longitude === "number" &&
      Number.isFinite(user.latitude) &&
      Number.isFinite(user.longitude)
    ) {
      setCoords({ lat: user.latitude, lng: user.longitude });
      setLocationGranted(true);
    }
  }, [user?.latitude, user?.longitude]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 84;

  const requestAndGetLocation = async () => {
    setSharing(true);
    try {
      if (Platform.OS === "web") {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const { latitude, longitude } = pos.coords;
            setCoords({ lat: latitude, lng: longitude });
            setLocationGranted(true);
            await apiRequest("PUT", "/api/auth/location", { lat: latitude, lng: longitude });
            setSharing(false);
          },
          () => {
            setLocationGranted(false);
            setSharing(false);
          }
        );
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationGranted(false);
        setSharing(false);
        return;
      }
      setLocationGranted(true);
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;
      setCoords({ lat: latitude, lng: longitude });
      await apiRequest("PUT", "/api/auth/location", { lat: latitude, lng: longitude });
    } catch (e) {
      Alert.alert("Error", "Failed to get location");
    } finally {
      setSharing(false);
    }
  };

  const { data: nearbyUsers = [], isLoading, refetch } = useQuery<NearbyUser[]>({
    queryKey: ["/api/users/nearby", coords?.lat, coords?.lng],
    queryFn: async () => {
      if (!coords) return [];
      const base = getApiUrl();
      const url = new URL("/api/users/nearby", base);
      url.searchParams.set("lat", String(coords.lat));
      url.searchParams.set("lng", String(coords.lng));
      url.searchParams.set("radius", "100");
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch nearby users");
      return res.json();
    },
    enabled: !!coords,
  });

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: C.background, borderBottomColor: C.border }]}>
        <Text style={[styles.title, { color: C.text }]}>Nearby</Text>
        {coords && (
          <Pressable onPress={() => refetch()} hitSlop={8}>
            <Ionicons name="refresh" size={22} color={A} />
          </Pressable>
        )}
      </View>

      {locationGranted !== true && (
        <View style={styles.permissionBanner}>
          <View style={[styles.permCard, { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={[styles.iconCircle, { backgroundColor: A + "20" }]}>
              <Ionicons name="location" size={28} color={A} />
            </View>
            <Text style={[styles.permTitle, { color: C.text }]}>Find people near you</Text>
            <Text style={[styles.permDesc, { color: C.textSecondary }]}>
              Share your location to discover Connext users within 100 km of you
            </Text>
            <Pressable
              style={[styles.permBtn, { backgroundColor: A }]}
              onPress={requestAndGetLocation}
              disabled={sharing}
            >
              {sharing ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.permBtnText}>Share Location</Text>
              )}
            </Pressable>
          </View>
        </View>
      )}

      {locationGranted === true && (
        <>
          {isLoading || sharing ? (
            <View style={styles.center}>
              <ActivityIndicator color={A} />
              <Text style={[styles.loadingText, { color: C.textSecondary }]}>
                {sharing ? "Updating location..." : "Finding people nearby..."}
              </Text>
            </View>
          ) : (
            <FlatList
              data={nearbyUsers}
              keyExtractor={(u) => u.id}
              contentContainerStyle={{ paddingTop: 16, paddingBottom: botPad }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <View style={[styles.userCard, { backgroundColor: C.card, borderColor: C.border }]}>
                  <Avatar username={item.username} color={item.avatarColor} size={50} />
                  <View style={styles.userInfo}>
                    <Text style={[styles.userName, { color: C.text }]}>{item.username}</Text>
                    {item.bio ? (
                      <Text style={[styles.userBio, { color: C.textSecondary }]} numberOfLines={1}>
                        {item.bio}
                      </Text>
                    ) : null}
                  </View>
                  <View style={[styles.distBadge, { backgroundColor: A + "18" }]}>
                    <Ionicons name="location" size={12} color={A} />
                    <Text style={[styles.distText, { color: A }]}>
                      {item.distanceKm < 1 ? "<1 km" : `${item.distanceKm} km`}
                    </Text>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Ionicons name="people-outline" size={48} color={C.textSecondary} />
                  <Text style={[styles.emptyTitle, { color: C.text }]}>No one nearby</Text>
                  <Text style={[styles.emptyText, { color: C.textSecondary }]}>
                    No registered users found within 100 km
                  </Text>
                </View>
              }
            />
          )}
          {coords && (
            <Pressable
              style={[styles.refreshBtn, { backgroundColor: A }]}
              onPress={requestAndGetLocation}
              disabled={sharing}
            >
              <Ionicons name="location" size={16} color="#FFF" />
              <Text style={styles.refreshBtnText}>Update My Location</Text>
            </Pressable>
          )}
        </>
      )}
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
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loadingText: { fontFamily: "Inter_400Regular", fontSize: 14 },
  permissionBanner: { flex: 1, padding: 24, alignItems: "center", justifyContent: "center" },
  permCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  permTitle: { fontFamily: "Inter_700Bold", fontSize: 20, textAlign: "center" },
  permDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },
  permBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 4,
  },
  permBtnText: { fontFamily: "Inter_700Bold", fontSize: 15, color: "#FFF" },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
  },
  userInfo: { flex: 1 },
  userName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  userBio: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 2 },
  distBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  distText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  empty: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 18 },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 40,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    margin: 16,
    marginBottom: 100,
    padding: 14,
    borderRadius: 12,
    justifyContent: "center",
  },
  refreshBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#FFF" },
});
