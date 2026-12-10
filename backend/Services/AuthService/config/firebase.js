import { cert, initializeApp } from "firebase-admin";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const loadServiceAccount = () => {
  // Production (ECS): credentials are injected from Secrets Manager.
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  }
  // Local development: fall back to the gitignored JSON file.
  const keyPath = fileURLToPath(
    new URL("../serviceAccountKey.json", import.meta.url)
  );
  return JSON.parse(fs.readFileSync(keyPath, "utf8"));
};

export const app = initializeApp({
  credential: cert(loadServiceAccount()),
});
