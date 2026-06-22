import { get, post } from "./client";

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  role: string;
  status: string;
}

export function login(username: string, password: string) {
  return post<{ token: string; user: AuthUser }>("/auth/login", { username, password });
}

export function fetchCurrentUser() {
  return get<{ user: AuthUser }>("/auth/me");
}
