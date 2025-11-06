import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware";
import {
  updateProfile,
  updateSocials,
  getProfile,
  getSocials,
} from "../controllers/profileController";

const router = Router();

router.get("/", authMiddleware, getProfile);
router.patch("/", authMiddleware, updateProfile);
router.get("/socials", authMiddleware, getSocials);
router.patch("/socials", authMiddleware, updateSocials);

export default router;