export async function fetchDecisionHistory(token: string) {
  const res = await fetch("http://127.0.0.1:8000/api/decisions", {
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
