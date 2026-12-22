export async function api(path, method = "GET", body) {
  const res = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-Forma": "1" },
    body: JSON.stringify(body),
  });
  const data = await res
    .json()
    .catch(() => ({ message: "Invalid server response." }));
  if (!res.ok)
    throw Object.assign(new Error(data.message || "Request failed."), {
      status: res.status,
    });
  return data;
}
