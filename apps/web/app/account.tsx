import { useState } from "react";
import { api, type User } from "./shared";
export default function Account({
  user,
  login,
  update,
}: {
  user: User | null;
  login: boolean;
  update: (u: User | null) => void;
}) {
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  const p = user?.profile;
  async function submit(path: string, data: object = {}) {
    wait(true);
    set("");
    try {
      const result = await api(path, data);
      update(result);
      location.hash = result && !result.profile ? "profile" : "home";
    } catch (e) {
      set((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel narrow">
      <div className="tag">LevelUp Universe AI</div>
      <h2>
        {user
          ? p
            ? "Your profile"
            : "Choose your path"
          : login
            ? "Log in"
            : "Create account"}
      </h2>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(
            user ? "profile" : login ? "login" : "register",
            Object.fromEntries(new FormData(e.currentTarget)),
          );
        }}
      >
        {user ? (
          <>
            <label>
              Display name
              <input
                required
                name="name"
                maxLength={40}
                defaultValue={p?.name}
              />
            </label>
            {(
              [
                ["avatar", "Avatar", ["Nova", "Orbit", "Luna"]],
                [
                  "interest",
                  "Favorite subject",
                  ["Science", "Business", "Technology"],
                ],
                [
                  "knowledge",
                  "Experience",
                  ["Beginner", "Intermediate", "Advanced"],
                ],
              ] as const
            ).map(([name, label, options]) => (
              <label key={name}>
                {label}
                <select name={name} defaultValue={p?.[name]}>
                  {options.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Learning goal
              <input name="goal" maxLength={120} defaultValue={p?.goal} />
            </label>
            <label>
              Preferred language (lessons currently in English)
              <input
                name="language"
                maxLength={40}
                defaultValue={p?.language || "English"}
              />
            </label>
            <label>
              Daily minutes (0 disables target)
              <input
                name="target"
                type="number"
                required
                min="0"
                max="180"
                defaultValue={p?.target ?? 0}
              />
            </label>
          </>
        ) : (
          <>
            <label>
              Email
              <input required type="email" name="email" autoComplete="email" />
            </label>
            <label>
              Password · 10+ characters
              <input
                required
                type="password"
                minLength={10}
                maxLength={128}
                name="password"
                autoComplete={login ? "current-password" : "new-password"}
              />
            </label>
          </>
        )}
        {error && <div role="alert">{error}</div>}
        <button type="submit" disabled={busy} className="primary">
          {user ? "Save profile" : login ? "Sign in" : "Register"}
        </button>
      </form>
      {user ? (
        <div className="row wrap mt-5">
          <button
            type="button"
            disabled={busy}
            onClick={() => submit("logout")}
          >
            Log out
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              confirm("Permanently erase your account and all progress?") &&
              submit("delete")
            }
          >
            Delete account
          </button>
        </div>
      ) : (
        <p>
          <a href={login ? "#profile" : "#login"}>
            {login ? "Create an account" : "Already registered? Log in"}
          </a>
        </p>
      )}
    </section>
  );
}
