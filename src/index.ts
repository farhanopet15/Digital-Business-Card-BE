import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes";
import profileRoutes from "./routes/profileRoute";
import personalRoutes from "./routes/personalRoute";

dotenv.config();
const app = express();

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(cookieParser());
app.use("/uploads", express.static("uploads"));

app.use((req, _res, next) => {
  console.log(`[REQ] ${req.method} ${req.originalUrl}`);
  next();
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/profile", profileRoutes);
app.use("/api/v1/personal", personalRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[UNCAUGHT ERROR]", {
    name: err?.name,
    message: err?.message,
    stack: err?.stack,
  });
  res.status(500).json({ status: false, message: "Internal Server Error", errors: [err?.message] });
});

app.get("/", (_, res) => res.send("Backend aktif ✅"));

const PORT = process.env.PORT || 8081;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log("✅ Active routes:");
  console.log("  - /api/v1/auth");
  console.log("  - /api/v1/profile");
  console.log("  - /api/v1/personal");
});
