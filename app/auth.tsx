import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  useColorScheme,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/context/AuthContext";
import Colors from "@/constants/colors";

const AVATAR_COLORS = [
  "#7C6EFF", "#FF6B9D", "#FF8C42", "#4FC3F7",
  "#66BB6A", "#EF5350", "#AB47BC", "#26C6DA",
];

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = isDark ? Colors.dark : Colors.light;
  const A = isDark ? Colors.accentDark : Colors.accent;
  const { login, register } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [bio, setBio] = useState("");
  const [selectedColor, setSelectedColor] = useState(AVATAR_COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSubmit = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert("Required", "Please enter username and password");
      return;
    }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      if (mode === "login") {
        await login(username.trim(), password);
      } else {
        await register(username.trim(), password, bio, selectedColor);
      }
    } catch (e: any) {
      Alert.alert("Error", e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + 40, paddingBottom: botPad + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoRow}>
          <View style={[styles.logoCircle, { backgroundColor: A }]}> 
            <Ionicons name="people" size={32} color={isDark ? "#000" : "#FFF"} />
          </View>
          <Text style={[styles.appName, { color: C.text }]}>Connext</Text>
          <Text style={[styles.tagline, { color: C.textSecondary }]}>
            Connect with people near you
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
          <View style={styles.modeToggle}>
            {(["login", "register"] as const).map((m) => (
              <Pressable
                key={m}
                style={[
                  styles.modeBtn,
                  mode === m && { backgroundColor: A },
                ]}
                onPress={() => setMode(m)}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    { color: mode === m ? (isDark ? "#000" : "#FFF") : C.textSecondary },
                  ]}
                >
                  {m === "login" ? "Sign In" : "Register"}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.fields}>
            <View style={[styles.inputWrap, { borderColor: C.border, backgroundColor: C.background }]}>
              <Ionicons name="person-outline" size={18} color={C.textSecondary} />
              <TextInput
                style={[styles.input, { color: C.text }]}
                placeholder="Username"
                placeholderTextColor={C.textSecondary}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={[styles.inputWrap, { borderColor: C.border, backgroundColor: C.background }]}>
              <Ionicons name="lock-closed-outline" size={18} color={C.textSecondary} />
              <TextInput
                style={[styles.input, { color: C.text }]}
                placeholder="Password"
                placeholderTextColor={C.textSecondary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
              <Pressable onPress={() => setShowPass((p) => !p)} hitSlop={8}>
                <Ionicons
                  name={showPass ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={C.textSecondary}
                />
              </Pressable>
            </View>

            {mode === "register" && (
              <>
                <View style={[styles.inputWrap, { borderColor: C.border, backgroundColor: C.background }]}>
                  <Ionicons name="chatbubble-ellipses-outline" size={18} color={C.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: C.text }]}
                    placeholder="Bio (optional)"
                    placeholderTextColor={C.textSecondary}
                    value={bio}
                    onChangeText={setBio}
                  />
                </View>

                <Text style={[styles.colorLabel, { color: C.textSecondary }]}>Choose avatar color</Text>
                <View style={styles.colorRow}>
                  {AVATAR_COLORS.map((c) => (
                    <Pressable
                      key={c}
                      style={[
                        styles.colorDot,
                        { backgroundColor: c },
                        selectedColor === c && styles.colorDotSelected,
                      ]}
                      onPress={() => setSelectedColor(c)}
                    />
                  ))}
                </View>
              </>
            )}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: A, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={isDark ? "#000" : "#FFF"} />
            ) : (
              <Text style={[styles.submitBtnText, { color: isDark ? "#000" : "#FFF" }]}>
                {mode === "login" ? "Sign In" : "Create Account"}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 24, alignItems: "center" },
  logoRow: { alignItems: "center", marginBottom: 32, gap: 12 },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  appName: {
    fontFamily: "Inter_700Bold",
    fontSize: 32,
    letterSpacing: -0.5,
  },
  tagline: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    gap: 20,
  },
  modeToggle: {
    flexDirection: "row",
    backgroundColor: "rgba(124,110,255,0.1)",
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  modeBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  fields: { gap: 12 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
  },
  colorLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginTop: 4,
  },
  colorRow: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: "#FFF",
    transform: [{ scale: 1.15 }],
  },
  submitBtn: {
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  submitBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: "#FFF",
  },
});
