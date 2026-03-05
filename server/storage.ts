/*
  Storage layer
  - Production / deployed: Postgres via Drizzle (DATABASE_URL required)
  - Local quickstart: in-memory store (no DATABASE_URL)

  The in-memory mode is intentionally simple and NOT suitable for production.
*/

import { randomUUID } from "node:crypto";

// ---------- Shared types (kept lightweight to avoid coupling) ----------

type UserRow = {
  id: string;
  username: string;
  password: string;
  bio: string | null;
  avatarColor: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: Date;
};

type PostRow = {
  id: string;
  userId: string;
  text: string;
  imageUrl: string | null;
  createdAt: Date;
  user?: Pick<UserRow, "id" | "username" | "bio" | "avatarColor">;
};

type NotificationRow = {
  id: string;
  userId: string;
  fromUserId: string | null;
  type: string;
  postId: string | null;
  read: boolean;
  createdAt: Date;
  fromUser?: Pick<UserRow, "id" | "username" | "avatarColor"> | null;
  post?: Pick<PostRow, "id" | "text" | "imageUrl"> | null;
};

const hasDb = !!process.env.DATABASE_URL;

// ---------- Postgres/Drizzle implementation ----------

let drizzleImpl:
  | null
  | {
      createUser: typeof createUser;
      getUserByUsername: typeof getUserByUsername;
      getUserById: typeof getUserById;
      updateUserLocation: typeof updateUserLocation;
      updateUserProfile: typeof updateUserProfile;
      getNearbyUsers: typeof getNearbyUsers;
      createPost: typeof createPost;
      getFeedPosts: typeof getFeedPosts;
      getUserPosts: typeof getUserPosts;
      deletePost: typeof deletePost;
      toggleLike: typeof toggleLike;
      toggleSave: typeof toggleSave;
      getSavedPosts: typeof getSavedPosts;
      getNotifications: typeof getNotifications;
      markNotificationsRead: typeof markNotificationsRead;
      getUnreadNotificationCount: typeof getUnreadNotificationCount;
    } = null;

if (hasDb) {
  // Lazy import so local dev without pg deps/env doesn't crash at startup.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { drizzle } = require("drizzle-orm/node-postgres");
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Pool } = require("pg");
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { eq, desc, and, sql, not, inArray } = require("drizzle-orm");
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const schema = require("@shared/schema");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  drizzleImpl = {
    async createUser(data: { username: string; password: string; bio?: string; avatarColor?: string }) {
      const [user] = await db.insert(schema.users).values(data).returning();
      return user;
    },
    async getUserByUsername(username: string) {
      return db.query.users.findFirst({ where: eq(schema.users.username, username) });
    },
    async getUserById(id: string) {
      return db.query.users.findFirst({ where: eq(schema.users.id, id) });
    },
    async updateUserLocation(userId: string, lat: number, lng: number) {
      await db.update(schema.users).set({ latitude: lat, longitude: lng }).where(eq(schema.users.id, userId));
    },
    async updateUserProfile(userId: string, data: { bio?: string; avatarColor?: string }) {
      await db.update(schema.users).set(data).where(eq(schema.users.id, userId));
    },
    async getNearbyUsers(currentUserId: string, lat: number, lng: number, radiusKm: number = 50) {
      const users = await db.query.users.findMany({ where: not(eq(schema.users.id, currentUserId)) });
      const earthRadius = 6371;
      return users
        .filter((u: any) => u.latitude !== null && u.longitude !== null)
        .map((u: any) => {
          const dLat = ((u.latitude - lat) * Math.PI) / 180;
          const dLng = ((u.longitude - lng) * Math.PI) / 180;
          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos((lat * Math.PI) / 180) *
              Math.cos((u.latitude * Math.PI) / 180) *
              Math.sin(dLng / 2) ** 2;
          const distKm = earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          return { ...u, distanceKm: Math.round(distKm * 10) / 10 };
        })
        .filter((u: any) => u.distanceKm <= radiusKm)
        .sort((a: any, b: any) => a.distanceKm - b.distanceKm);
    },
    async createPost(userId: string, data: { text: string; imageUrl?: string }) {
      const [post] = await db.insert(schema.posts).values({ userId, ...data }).returning();
      return post;
    },
    async getFeedPosts(viewerId: string) {
      const posts = await db.query.posts.findMany({
        orderBy: desc(schema.posts.createdAt),
        limit: 50,
        with: { user: true },
      });
      const postIds = posts.map((p: any) => p.id);
      const likesList = postIds.length ? await db.query.likes.findMany({ where: inArray(schema.likes.postId, postIds) }) : [];
      const savedList = postIds.length
        ? await db.query.savedPosts.findMany({ where: and(eq(schema.savedPosts.userId, viewerId), inArray(schema.savedPosts.postId, postIds)) })
        : [];
      return posts.map((p: any) => {
        const postLikes = likesList.filter((l: any) => l.postId === p.id);
        return {
          ...p,
          likesCount: postLikes.length,
          likedByViewer: postLikes.some((l: any) => l.userId === viewerId),
          savedByViewer: savedList.some((s: any) => s.postId === p.id),
        };
      });
    },
    async getUserPosts(userId: string, viewerId: string) {
      const posts = await db.query.posts.findMany({
        where: eq(schema.posts.userId, userId),
        orderBy: desc(schema.posts.createdAt),
        with: { user: true },
      });
      const postIds = posts.map((p: any) => p.id);
      const likesList = postIds.length ? await db.query.likes.findMany({ where: inArray(schema.likes.postId, postIds) }) : [];
      const savedList = postIds.length
        ? await db.query.savedPosts.findMany({ where: and(eq(schema.savedPosts.userId, viewerId), inArray(schema.savedPosts.postId, postIds)) })
        : [];
      return posts.map((p: any) => {
        const postLikes = likesList.filter((l: any) => l.postId === p.id);
        return {
          ...p,
          likesCount: postLikes.length,
          likedByViewer: postLikes.some((l: any) => l.userId === viewerId),
          savedByViewer: savedList.some((s: any) => s.postId === p.id),
        };
      });
    },
    async deletePost(postId: string, userId: string) {
      await db.delete(schema.notifications).where(eq(schema.notifications.postId, postId));
      await db.delete(schema.likes).where(eq(schema.likes.postId, postId));
      await db.delete(schema.savedPosts).where(eq(schema.savedPosts.postId, postId));
      await db.delete(schema.posts).where(and(eq(schema.posts.id, postId), eq(schema.posts.userId, userId)));
    },
    async toggleLike(userId: string, postId: string) {
      const existing = await db.query.likes.findFirst({ where: and(eq(schema.likes.userId, userId), eq(schema.likes.postId, postId)) });
      if (existing) {
        await db.delete(schema.likes).where(eq(schema.likes.id, existing.id));
        return false;
      }
      await db.insert(schema.likes).values({ userId, postId });
      const post = await db.query.posts.findFirst({ where: eq(schema.posts.id, postId) });
      if (post && post.userId !== userId) {
        await db.insert(schema.notifications).values({ userId: post.userId, fromUserId: userId, type: "like", postId });
      }
      return true;
    },
    async toggleSave(userId: string, postId: string) {
      const existing = await db.query.savedPosts.findFirst({ where: and(eq(schema.savedPosts.userId, userId), eq(schema.savedPosts.postId, postId)) });
      if (existing) {
        await db.delete(schema.savedPosts).where(eq(schema.savedPosts.id, existing.id));
        return false;
      }
      await db.insert(schema.savedPosts).values({ userId, postId });
      return true;
    },
    async getSavedPosts(userId: string) {
      const saved = await db.query.savedPosts.findMany({
        where: eq(schema.savedPosts.userId, userId),
        orderBy: desc(schema.savedPosts.createdAt),
        with: { post: { with: { user: true } } },
      });
      const postIds = saved.map((s: any) => s.postId);
      const likesList = postIds.length ? await db.query.likes.findMany({ where: inArray(schema.likes.postId, postIds) }) : [];
      return saved.map((s: any) => {
        const postLikes = likesList.filter((l: any) => l.postId === s.postId);
        return {
          ...s.post,
          likesCount: postLikes.length,
          likedByViewer: postLikes.some((l: any) => l.userId === userId),
          savedByViewer: true,
        };
      });
    },
    async getNotifications(userId: string) {
      return db.query.notifications.findMany({
        where: eq(schema.notifications.userId, userId),
        orderBy: desc(schema.notifications.createdAt),
        limit: 50,
        with: { fromUser: true, post: true },
      });
    },
    async markNotificationsRead(userId: string) {
      await db.update(schema.notifications).set({ read: true }).where(eq(schema.notifications.userId, userId));
    },
    async getUnreadNotificationCount(userId: string) {
      const result = await db
        .select({ count: sql`count(*)` })
        .from(schema.notifications)
        .where(and(eq(schema.notifications.userId, userId), eq(schema.notifications.read, false)));
      return Number(result[0]?.count ?? 0);
    },
  };
}

// ---------- In-memory implementation ----------

const mem = {
  users: [] as UserRow[],
  posts: [] as PostRow[],
  likes: [] as { id: string; userId: string; postId: string; createdAt: Date }[],
  saved: [] as { id: string; userId: string; postId: string; createdAt: Date }[],
  notifs: [] as NotificationRow[],
};

function now() {
  return new Date();
}

function pickUserPublic(u: UserRow) {
  return {
    id: u.id,
    username: u.username,
    bio: u.bio ?? "",
    avatarColor: u.avatarColor ?? "#000000",
  };
}

// ---------- Public API (calls DB impl if available, else mem impl) ----------

export async function createUser(data: { username: string; password: string; bio?: string; avatarColor?: string }) {
  if (drizzleImpl) return drizzleImpl.createUser(data);
  const user: UserRow = {
    id: randomUUID(),
    username: data.username,
    password: data.password,
    bio: data.bio ?? "",
    avatarColor: data.avatarColor ?? "#000000",
    latitude: null,
    longitude: null,
    createdAt: now(),
  };
  mem.users.push(user);
  return user;
}

export async function getUserByUsername(username: string) {
  if (drizzleImpl) return drizzleImpl.getUserByUsername(username);
  return mem.users.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null;
}

export async function getUserById(id: string) {
  if (drizzleImpl) return drizzleImpl.getUserById(id);
  return mem.users.find((u) => u.id === id) ?? null;
}

export async function updateUserLocation(userId: string, lat: number, lng: number) {
  if (drizzleImpl) return drizzleImpl.updateUserLocation(userId, lat, lng);
  const u = mem.users.find((x) => x.id === userId);
  if (!u) return;
  u.latitude = Number.isFinite(lat) ? lat : null;
  u.longitude = Number.isFinite(lng) ? lng : null;
}

export async function updateUserProfile(userId: string, data: { bio?: string; avatarColor?: string }) {
  if (drizzleImpl) return drizzleImpl.updateUserProfile(userId, data);
  const u = mem.users.find((x) => x.id === userId);
  if (!u) return;
  if (typeof data.bio === "string") u.bio = data.bio;
  if (typeof data.avatarColor === "string") u.avatarColor = data.avatarColor;
}

export async function getNearbyUsers(currentUserId: string, lat: number, lng: number, radiusKm: number = 50) {
  if (drizzleImpl) return drizzleImpl.getNearbyUsers(currentUserId, lat, lng, radiusKm);
  const earthRadius = 6371;
  return mem.users
    .filter((u) => u.id !== currentUserId)
    .filter((u) => u.latitude !== null && u.longitude !== null)
    .map((u) => {
      const dLat = (((u.latitude as number) - lat) * Math.PI) / 180;
      const dLng = (((u.longitude as number) - lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat * Math.PI) / 180) *
          Math.cos(((u.latitude as number) * Math.PI) / 180) *
          Math.sin(dLng / 2) ** 2;
      const distKm = earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return { ...u, distanceKm: Math.round(distKm * 10) / 10 };
    })
    .filter((u) => u.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export async function createPost(userId: string, data: { text: string; imageUrl?: string }) {
  if (drizzleImpl) return drizzleImpl.createPost(userId, data);
  const post: PostRow = {
    id: randomUUID(),
    userId,
    text: data.text,
    imageUrl: data.imageUrl ?? null,
    createdAt: now(),
  };
  mem.posts.push(post);
  return post;
}

export async function getFeedPosts(viewerId: string) {
  if (drizzleImpl) return drizzleImpl.getFeedPosts(viewerId);
  const posts = [...mem.posts]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 50)
    .map((p) => ({
      ...p,
      user: pickUserPublic(mem.users.find((u) => u.id === p.userId) ?? ({} as any)),
    }));

  return posts.map((p) => {
    const postLikes = mem.likes.filter((l) => l.postId === p.id);
    const savedByViewer = mem.saved.some((s) => s.userId === viewerId && s.postId === p.id);
    return {
      ...p,
      likesCount: postLikes.length,
      likedByViewer: postLikes.some((l) => l.userId === viewerId),
      savedByViewer,
    };
  });
}

export async function getUserPosts(userId: string, viewerId: string) {
  if (drizzleImpl) return drizzleImpl.getUserPosts(userId, viewerId);
  const posts = mem.posts
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((p) => ({ ...p, user: pickUserPublic(mem.users.find((u) => u.id === p.userId) as any) }));
  return posts.map((p) => {
    const postLikes = mem.likes.filter((l) => l.postId === p.id);
    const savedByViewer = mem.saved.some((s) => s.userId === viewerId && s.postId === p.id);
    return {
      ...p,
      likesCount: postLikes.length,
      likedByViewer: postLikes.some((l) => l.userId === viewerId),
      savedByViewer,
    };
  });
}

export async function deletePost(postId: string, userId: string) {
  if (drizzleImpl) return drizzleImpl.deletePost(postId, userId);
  mem.notifs = mem.notifs.filter((n) => n.postId !== postId);
  mem.likes = mem.likes.filter((l) => l.postId !== postId);
  mem.saved = mem.saved.filter((s) => s.postId !== postId);
  mem.posts = mem.posts.filter((p) => !(p.id === postId && p.userId === userId));
}

export async function toggleLike(userId: string, postId: string) {
  if (drizzleImpl) return drizzleImpl.toggleLike(userId, postId);
  const existing = mem.likes.find((l) => l.userId === userId && l.postId === postId);
  if (existing) {
    mem.likes = mem.likes.filter((l) => l.id !== existing.id);
    return false;
  }
  mem.likes.push({ id: randomUUID(), userId, postId, createdAt: now() });
  const post = mem.posts.find((p) => p.id === postId);
  if (post && post.userId !== userId) {
    mem.notifs.push({
      id: randomUUID(),
      userId: post.userId,
      fromUserId: userId,
      type: "like",
      postId,
      read: false,
      createdAt: now(),
    });
  }
  return true;
}

export async function toggleSave(userId: string, postId: string) {
  if (drizzleImpl) return drizzleImpl.toggleSave(userId, postId);
  const existing = mem.saved.find((s) => s.userId === userId && s.postId === postId);
  if (existing) {
    mem.saved = mem.saved.filter((s) => s.id !== existing.id);
    return false;
  }
  mem.saved.push({ id: randomUUID(), userId, postId, createdAt: now() });
  return true;
}

export async function getSavedPosts(userId: string) {
  if (drizzleImpl) return drizzleImpl.getSavedPosts(userId);
  const saved = mem.saved
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return saved
    .map((s) => mem.posts.find((p) => p.id === s.postId))
    .filter(Boolean)
    .map((p) => {
      const post = p as PostRow;
      const postLikes = mem.likes.filter((l) => l.postId === post.id);
      return {
        ...post,
        user: pickUserPublic(mem.users.find((u) => u.id === post.userId) as any),
        likesCount: postLikes.length,
        likedByViewer: postLikes.some((l) => l.userId === userId),
        savedByViewer: true,
      };
    });
}

export async function getNotifications(userId: string) {
  if (drizzleImpl) return drizzleImpl.getNotifications(userId);
  return mem.notifs
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 50)
    .map((n) => {
      const fromUser = n.fromUserId ? mem.users.find((u) => u.id === n.fromUserId) : null;
      const post = n.postId ? mem.posts.find((p) => p.id === n.postId) : null;
      return {
        ...n,
        fromUser: fromUser ? pickUserPublic(fromUser) : null,
        post: post ? { id: post.id, text: post.text, imageUrl: post.imageUrl } : null,
      };
    });
}

export async function markNotificationsRead(userId: string) {
  if (drizzleImpl) return drizzleImpl.markNotificationsRead(userId);
  mem.notifs.forEach((n) => {
    if (n.userId === userId) n.read = true;
  });
}

export async function getUnreadNotificationCount(userId: string) {
  if (drizzleImpl) return drizzleImpl.getUnreadNotificationCount(userId);
  return mem.notifs.filter((n) => n.userId === userId && !n.read).length;
}
