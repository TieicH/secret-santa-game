import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const createToken = () => randomBytes(24).toString("base64url");

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const matchesHash = (token: string, hash: string) =>
  timingSafeEqual(Buffer.from(hashToken(token)), Buffer.from(hash));
