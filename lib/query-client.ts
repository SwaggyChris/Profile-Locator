import { fetch } from "expo/fetch";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { QueryClient, QueryFunction } from "@tanstack/react-query";

/**
 * Gets the base URL for the Express API server (e.g., "http://localhost:3000")
 * @returns {string} The API base URL
 */
export function getApiUrl(): string {
  // 1) Explicit full URL wins.
  const explicitUrl = process.env.EXPO_PUBLIC_API_URL;
  if (explicitUrl) {
    const url = new URL(explicitUrl);
    return url.href.endsWith("/") ? url.href : url.href + "/";
  }


  const host = process.env.EXPO_PUBLIC_DOMAIN;
  if (host) {
    const isLikelyLocal =
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      /^\d{1,3}(?:\.\d{1,3}){3}/.test(host);
    const scheme = isLikelyLocal ? "http" : "https";
    const url = new URL(`${scheme}://${host}`);
    return url.href.endsWith("/") ? url.href : url.href + "/";
  }

  // 3) Local development fallback (Expo Go / dev build).
  // Expo hostUri looks like: "192.168.1.5:8081". We reuse the host and assume API runs on :5000.
  const hostUri =
    (Constants.expoConfig as any)?.hostUri ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
    (Constants as any).manifest?.hostUri;

  if (typeof hostUri === "string" && hostUri.length > 0) {
    const hostOnly = hostUri.split(":")[0];
    const url = new URL(`http://${hostOnly}:5000/`);
    return url.href;
  }

  // 4) Emulator-friendly defaults.
  if (Platform.OS === "android") return "http://10.0.2.2:5000/";
  return "http://localhost:5000/";
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  route: string,
  data?: unknown | undefined,
): Promise<Response> {
  const baseUrl = getApiUrl();
  const url = new URL(route, baseUrl);

  const res = await fetch(url.toString(), {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const baseUrl = getApiUrl();
    const url = new URL(queryKey.join("/") as string, baseUrl);

    const res = await fetch(url.toString(), {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
