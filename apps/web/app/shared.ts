export const labs = [
  {
    id: "gravity",
    title: "Gravity Lab",
    subject: "Science",
    description: "Drop a probe across four worlds.",
  },
  {
    id: "business",
    title: "Business Tycoon",
    subject: "Business",
    description: "Turn a small factory into a profit.",
  },
  {
    id: "sql",
    title: "SQL Playground",
    subject: "Technology",
    description: "Find the story inside two tables.",
  },
];
export type User = {
  profile: null | {
    name: string;
    avatar: string;
    interest: string;
    knowledge: string;
    language: string;
    goal: string;
    target: number;
  };
  xp: number;
  level: number;
  done: string[];
};
export async function api(path: string, data?: object) {
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Levelup": "1" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  if (res.status === 401 && path !== "login")
    window.dispatchEvent(new Event("session-expired"));
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Service unavailable. Please retry.");
  const value = await res.json();
  if (!res.ok)
    throw Error(
      typeof value.detail === "string"
        ? value.detail
        : "Check your entries and try again.",
    );
  return value;
}
