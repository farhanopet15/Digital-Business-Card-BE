import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { error } from "../utils/response";

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = req.cookies?.token || (authHeader ? authHeader.split(" ")[1] : null);

    if (!token) {
      return res.status(401).json(error("Unauthorized — no token provided", []));
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: number };
    (req as any).userId = payload.userId;
    next();
  } catch (err) {
    console.error("AUTH ERROR:", err);
    return res.status(401).json(error("Unauthorized or invalid token", []));
  }
};
