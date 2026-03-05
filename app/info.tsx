import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useColorScheme,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Colors from "@/constants/colors";

type Section = "about" | "faq";

const FAQ_ITEMS = [
  {
    q: "What is Connext?",
    a: "Connext is a social networking app that helps you discover and connect with other users who are geographically close to you. Share posts, find nearby people, and build local connections.",
  },
  {
    q: "How does the Nearby feature work?",
    a: "When you tap 'Share Location' in the Nearby tab, the app requests your device's GPS coordinates. These are stored on our server and used to calculate distances between registered users. Only users within 100 km of you are shown.",
  },
  {
    q: "Is my location always being tracked?",
    a: "No. Your location is only updated when you manually tap 'Share Location' or 'Update My Location'. The app never tracks you in the background.",
  },
  {
    q: "How do I create a post?",
    a: "On the Feed tab, tap the '+' button in the top-right corner. Type your message (up to 500 characters) and tap 'Post'. Your post will appear in the global feed for all users to see.",
  },
  {
    q: "How do I save a post to my collection?",
    a: "Tap the bookmark icon on any post card. Saved posts appear in your Profile under the 'Saved' tab. Tapping the bookmark again removes it from your collection.",
  },
  {
    q: "How do notifications work?",
    a: "Connext uses in-app notifications only. When another user likes your post, you'll see a notification in the Alerts tab. A badge shows the number of unread alerts.",
  },
  {
    q: "Can I delete my posts?",
    a: "Yes. On any post you authored, tap the trash icon in the top-right of the post card. You'll be asked to confirm before the post is permanently deleted.",
  },
  {
    q: "How do I edit my profile?",
    a: "Go to the Profile tab and tap the edit (pencil) icon in the header. You can update your bio and choose a different avatar colour. Tap Save when done.",
  },
  {
    q: "Is my password stored securely?",
    a: "Passwords are stored in the database as plain text in this academic prototype. This is intentional for simplicity of demonstration — a production app would use hashing (bcrypt).",
  },
  {
    q: "Who can see my posts?",
    a: "All registered users can see all posts in the Feed. There are no private accounts or follower restrictions in this version of the app.",
  },
];

export default function InfoScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const C = isDark ? Colors.dark : Colors.light;
  const A = isDark ? Colors.accentDark : Colors.accent;

  const [section, setSection] = useState<Section>("about");
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 12, backgroundColor: C.background, borderBottomColor: C.border },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={C.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: C.text }]}>Info</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.segmentRow, { backgroundColor: C.background }]}>
        {(["about", "faq"] as const).map((s) => (
          <Pressable
            key={s}
            style={[
              styles.segmentBtn,
              section === s && { backgroundColor: A },
            ]}
            onPress={() => setSection(s)}
          >
            <Text
              style={[
                styles.segmentText,
                { color: section === s ? "#FFF" : C.textSecondary },
              ]}
            >
              {s === "about" ? "About Us" : "FAQ"}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {section === "about" ? (
          <View style={styles.aboutContent}>
            <View style={[styles.logoBlock, { backgroundColor: A }]}> 
              <Ionicons name="people" size={40} color="#FFF" />
            </View>
            <Text style={[styles.appName, { color: C.text }]}>Connext</Text>
            <Text style={[styles.version, { color: C.textSecondary }]}>Version 1.0.0</Text>

            <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="school" size={20} color={A} />
                <Text style={[styles.cardTitle, { color: C.text }]}>Academic Project</Text>
              </View>
              <Text style={[styles.cardBody, { color: C.textSecondary }]}>
                Connext is a web and mobile development project created as part of the coursework for the{" "}
                <Text style={[styles.bold, { color: C.text }]}>University of London</Text> degree programme.
                {"\n\n"}
                The project demonstrates full-stack mobile application development using modern technologies
                including React Native (Expo), Express.js, PostgreSQL, and real-time geolocation services.
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="person-circle" size={20} color={A} />
                <Text style={[styles.cardTitle, { color: C.text }]}>Credits</Text>
              </View>
              <View style={styles.creditRow}>
                <View style={[styles.creditAvatar, { backgroundColor: A }]}> 
                  <Text style={styles.creditInitial}>C</Text>
                </View>
                <View style={styles.creditInfo}>
                  <Text style={[styles.creditName, { color: C.text }]}>
                    Christoforos Lianopoulos
                  </Text>
                  <Text style={[styles.creditRole, { color: C.textSecondary }]}>
                    Developer & Designer
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="layers" size={20} color={A} />
                <Text style={[styles.cardTitle, { color: C.text }]}>Tech Stack</Text>
              </View>
              {[
                { icon: "phone-portrait-outline", label: "Frontend", value: "React Native · Expo Router" },
                { icon: "server-outline", label: "Backend", value: "Express.js · TypeScript" },
                { icon: "cylinder-outline", label: "Database", value: "PostgreSQL · Drizzle ORM" },
                { icon: "location-outline", label: "Geolocation", value: "Expo Location API" },
              ].map((item) => (
                <View key={item.label} style={styles.techRow}>
                  <Ionicons name={item.icon as any} size={16} color={C.textSecondary} />
                  <Text style={[styles.techLabel, { color: C.textSecondary }]}>{item.label}</Text>
                  <Text style={[styles.techValue, { color: C.text }]}>{item.value}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.faqContent}>
            <Text style={[styles.faqIntro, { color: C.textSecondary }]}>
              Frequently asked questions about Connext.
            </Text>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = expandedFaq === idx;
              return (
                <Pressable
                  key={idx}
                  style={[styles.faqItem, { backgroundColor: C.card, borderColor: C.border }]}
                  onPress={() => setExpandedFaq(isOpen ? null : idx)}
                >
                  <View style={styles.faqRow}>
                    <Text style={[styles.faqQ, { color: C.text, flex: 1 }]}>{item.q}</Text>
                    <Ionicons
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={18}
                      color={C.textSecondary}
                    />
                  </View>
                  {isOpen && (
                    <Text style={[styles.faqA, { color: C.textSecondary }]}>{item.a}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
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
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  segmentRow: {
    flexDirection: "row",
    margin: 16,
    borderRadius: 12,
    padding: 4,
    backgroundColor: "rgba(124,110,255,0.1)",
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: "center",
  },
  segmentText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  scroll: { paddingHorizontal: 16 },
  aboutContent: { alignItems: "center", gap: 16 },
  logoBlock: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  appName: { fontFamily: "Inter_700Bold", fontSize: 28, letterSpacing: -0.5 },
  version: { fontFamily: "Inter_400Regular", fontSize: 13 },
  card: {
    width: "100%",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    gap: 12,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  cardBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 22,
  },
  bold: { fontFamily: "Inter_700Bold" },
  creditRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  creditAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  creditInitial: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: "#FFF",
  },
  creditInfo: { gap: 4 },
  creditName: { fontFamily: "Inter_700Bold", fontSize: 16 },
  creditRole: { fontFamily: "Inter_400Regular", fontSize: 13 },
  techRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  techLabel: { fontFamily: "Inter_500Medium", fontSize: 13, width: 80 },
  techValue: { fontFamily: "Inter_400Regular", fontSize: 13, flex: 1 },
  faqContent: { gap: 10 },
  faqIntro: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  faqItem: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    gap: 0,
  },
  faqRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  faqQ: { fontFamily: "Inter_600SemiBold", fontSize: 14, lineHeight: 20 },
  faqA: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },
});
