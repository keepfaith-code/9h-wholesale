import { cookies } from "next/headers";
import { readDb } from "./db";
import { User } from "./types";

const SESSION_COOKIE = "9h_session";

export async function getCurrentUser(): Promise<Omit<User, "password"> | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const db = readDb();

  // 开发与演示阶段免登录：默认以管理员身份访问，无需账号密码
  const user =
    (token ? db.users.find((u) => u.id === token) : null) ||
    db.users.find((u) => u.role === "admin") ||
    db.users[0];

  if (!user) return null;

  const { password: _, ...safeUser } = user;
  return safeUser;
}

export { SESSION_COOKIE };
