import { API_BASE_URL } from "./client";

export async function fetchDecisionHistory(token: string) {
  const res = await fetch(`${API_BASE_URL}/decisions`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch decision history");
  }

  return res.json();
}
