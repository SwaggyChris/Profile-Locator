import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import {
  createUser,
  getUserByUsername,
  getUserById,
  updateUserLocation,
  updateUserProfile,
  getNearbyUsers,
  createPost,
  getFeedPosts,
  getUserPosts,
  deletePost,
  toggleLike,
  toggleSave,
  getSavedPosts,
  getNotifications,
  markNotificationsRead,
  getUnreadNotificationCount,
} from "./storage";

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

function requireAuth(req: Request, res: Response, next: Function) {
  if (!req.session.userId) return res.status(401).json({ error: "Not authenticated" });
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  const PgStore = connectPgSimple(session);

  // Local dev (Expo Go / localhost) usually runs on plain HTTP.
  // Cookies marked as `secure: true` will be dropped, which breaks login.
  const isProd = process.env.NODE_ENV === "production";

  const sessionOptions: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "fallback-secret-please-set",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    },
  };

  // If DATABASE_URL isn't set (common locally), fall back to the default in-memory store.
  // This is NOT for production, but makes the project run out-of-the-box.
  if (process.env.DATABASE_URL) {
    sessionOptions.store = new PgStore({
      conString: process.env.DATABASE_URL,
      tableName: "user_sessions",
      createTableIfMissing: true,
    });
  }

  app.use(session(sessionOptions));

  app.post("/api/auth/register", async (req, res) => {
    try {
      const { username, password, bio, avatarColor } = req.body;
      if (!username || !password) return res.status(400).json({ error: "Username and password required" });
      const existing = await getUserByUsername(username);
      if (existing) return res.status(400).json({ error: "Username taken" });
      const user = await createUser({ username, password, bio, avatarColor });
      req.session.userId = user.id;
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await getUserByUsername(username);
      if (!user || user.password !== password) return res.status(401).json({ error: "Invalid credentials" });
      req.session.userId = user.id;
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: "Not authenticated" });
    const user = await getUserById(req.session.userId);
    if (!user) return res.status(401).json({ error: "User not found" });
    const { password: _, ...safe } = user;
    res.json(safe);
  });

  app.put("/api/auth/location", requireAuth, async (req, res) => {
    const { lat, lng } = req.body;
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return res.status(400).json({ error: "Invalid lat/lng" });
    }
    await updateUserLocation(req.session.userId!, latNum, lngNum);
    res.json({ ok: true });
  });

  app.put("/api/auth/profile", requireAuth, async (req, res) => {
    const { bio, avatarColor } = req.body;
    await updateUserProfile(req.session.userId!, { bio, avatarColor });
    const user = await getUserById(req.session.userId!);
    const { password: _, ...safe } = user!;
    res.json(safe);
  });

  app.get("/api/users/nearby", requireAuth, async (req, res) => {
    const { lat, lng, radius } = req.query;
    const latNum = Number(lat);
    const lngNum = Number(lng);
    const radiusNum = Number(radius);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return res.status(400).json({ error: "lat and lng are required" });
    }
    const users = await getNearbyUsers(
      req.session.userId!,
      latNum,
      lngNum,
      Number.isFinite(radiusNum) && radiusNum > 0 ? radiusNum : 50
    );
    res.json(users.map(({ password: _, ...u }) => u));
  });

  app.get("/api/users/:id", requireAuth, async (req, res) => {
    const user = await getUserById(req.params.id);
    if (!user) return res.status(404).json({ error: "Not found" });
    const { password: _, ...safe } = user;
    res.json(safe);
  });

  app.get("/api/posts/feed", requireAuth, async (req, res) => {
    const posts = await getFeedPosts(req.session.userId!);
    res.json(posts);
  });

  app.post("/api/posts", requireAuth, async (req, res) => {
    const { text, imageUrl } = req.body;
    if (!text) return res.status(400).json({ error: "Text required" });
    const post = await createPost(req.session.userId!, { text, imageUrl });
    res.json(post);
  });

  app.delete("/api/posts/:id", requireAuth, async (req, res) => {
    await deletePost(req.params.id, req.session.userId!);
    res.json({ ok: true });
  });

  app.post("/api/posts/:id/like", requireAuth, async (req, res) => {
    const liked = await toggleLike(req.session.userId!, req.params.id);
    res.json({ liked });
  });

  app.post("/api/posts/:id/save", requireAuth, async (req, res) => {
    const saved = await toggleSave(req.session.userId!, req.params.id);
    res.json({ saved });
  });

  app.get("/api/profile/:id/posts", requireAuth, async (req, res) => {
    const posts = await getUserPosts(req.params.id, req.session.userId!);
    res.json(posts);
  });

  app.get("/api/profile/saved", requireAuth, async (req, res) => {
    const posts = await getSavedPosts(req.session.userId!);
    res.json(posts);
  });

  app.get("/api/notifications", requireAuth, async (req, res) => {
    const notifs = await getNotifications(req.session.userId!);
    res.json(notifs);
  });

  app.post("/api/notifications/read", requireAuth, async (req, res) => {
    await markNotificationsRead(req.session.userId!);
    res.json({ ok: true });
  });

  app.get("/api/notifications/unread-count", requireAuth, async (req, res) => {
    const count = await getUnreadNotificationCount(req.session.userId!);
    res.json({ count });
  });

  const httpServer = createServer(app);
  return httpServer;
}
