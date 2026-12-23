export async function send(op: string, data: object = {}, admin = false) {
  let res: Response;
  try {
    res = await fetch(admin ? "/api/admin" : "/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, op }),
    });
  } catch {
    alert("ارتباط با سرور برقرار نشد. اینترنت خود را بررسی و دوباره تلاش کنید.");
    throw Error("Network error");
  }
  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    alert(result.error || "عملیات انجام نشد. دوباره تلاش کنید.");
    throw Error("Request failed");
  }
  return result;
}
export function fields(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
}
