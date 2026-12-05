import { Hono } from "hono";
import { cors } from "hono/cors";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: (origin) => {
      const allowed = process.env.ALLOWED_ORIGIN ?? "http://localhost:3000";
      return origin === allowed ? allowed : null;
    },
  }),
);

app.get("/", (c) => {
  return c.json({ service: "api", health: "/health" });
});

app.get("/health", (c) => {
  return c.json({ ok: true, service: "api" });
});

export default app;
