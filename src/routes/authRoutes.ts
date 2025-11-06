import { Router } from "express";
import { register, login, me, logout } from "../controllers/authController";
import { validate } from "../middleware/validate";
import { registerSchema, loginSchema } from "../validator/authValidator";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

// tanpa verify email
router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.get("/me", authMiddleware, me);
router.post("/logout", authMiddleware, logout);

export default router;