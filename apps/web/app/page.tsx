"use client";
import { useState, useEffect } from "react";
import {
  House,
  Compass,
  Gamepad2,
  Network,
  UserRound,
  ArrowRight,
  Orbit,
  Play,
  ChartNoAxesCombined,
  Database,
  LockKeyhole,
  CheckCircle2,
  Share2,
  ChevronRight,
} from "lucide-react";
import OrbitDemo from "./orbit";
import { labs, api, type User } from "./shared";
import Lab from "./lab";
import Account from "./account";

const nav = [
  ["home", "Home", House],
  ["explore", "Explore", Compass],
  ["play", "Play", Gamepad2],
  ["skills", "Skill Tree", Network],
  ["profile", "Profile", UserRound],
] as const;
const icons = [Orbit, ChartNoAxesCombined, Database];
function Library({ user }: { user: User | null }) {
  return (
    <div className="cards">
      {labs.map((l, i) => {
        const Icon = icons[i];
        return (
          <a key={l.id} href={"#" + l.id} className={"card " + l.id}>
            <div className="row justify-between">
              <Icon size={26} />
              <small>
                {user?.done.includes(l.id) ? "✓ Complete" : "+50 XP"}
              </small>
            </div>
            <div className="tag">{l.subject}</div>
            <h3>
              {l.title} <ChevronRight />
            </h3>
            <p>{l.description}</p>
          </a>
        );
      })}
    </div>
  );
}
function Skills({ user }: { user: User | null }) {
  const [selected, pick] = useState(0);
  const nodes = [
    ...labs,
    {
      title: "Universe Explorer",
      id: "explorer",
      subject: "Synthesis",
      description: "Complete all three labs to unlock this badge.",
    },
  ];
  const count = user?.done.length || 0;
  const l = nodes[selected];
  return (
    <>
      <h2>Skill tree</h2>
      <p>Master one challenge per branch. Each first clear earns 50 XP.</p>
      <section className="panel center">
        <div className="branches">
          {nodes.map((n, i) => {
            const done = i === 3 ? count === 3 : user?.done.includes(n.id);
            return (
              <button
                type="button"
                key={n.id}
                aria-pressed={i === selected}
                onClick={() => pick(i)}
              >
                {done ? (
                  <CheckCircle2 />
                ) : i === 3 ? (
                  <LockKeyhole />
                ) : (
                  <Orbit />
                )}
                {n.subject}
                <small>{i === 3 ? count + "/3" : done ? "100%" : "0%"}</small>
              </button>
            );
          })}
        </div>
        <h3>{l.title}</h3>
        <p>{l.description}</p>
        {selected < 3 ? (
          <>
            <p>
              No prerequisites ·{" "}
              {user?.done.includes(l.id)
                ? "Challenge cleared"
                : "Challenge pending"}
            </p>
            <a className="primary" href={"#" + l.id}>
              Open lab
            </a>
          </>
        ) : (
          <p>
            {count === 3 ? "Badge unlocked" : 3 - count + " more to unlock"}
          </p>
        )}
      </section>
    </>
  );
}
export default function Page() {
  const [page, setPage] = useState("home"),
    [user, setUser] = useState<User | null>(null),
    [message, msg] = useState(""),
    [ready, setReady] = useState(false);
  useEffect(() => {
    function route() {
      setPage(location.hash.slice(1) || "home");
      msg("");
      window.scrollTo(0, 0);
    }
    function expire() {
      setUser(null);
      location.hash = "login";
    }
    window.addEventListener("session-expired", expire);
    route();
    window.addEventListener("hashchange", route);
    api("me")
      .then(setUser)
      .catch(() => msg("API unavailable. Check the server and refresh."))
      .finally(() => setReady(true));
    return () => {
      window.removeEventListener("session-expired", expire);
      window.removeEventListener("hashchange", route);
    };
  }, []);
  const lab = labs.find((l) => l.id === page);
  const next =
    labs.find(
      (l) =>
        !user?.done.includes(l.id) && l.subject === user?.profile?.interest,
    ) ||
    labs.find((l) => !user?.done.includes(l.id)) ||
    labs[0];
  const account =
    page === "profile" || page === "login" || (user && !user.profile);
  return (
    <>
      <header>
        <a href="#home" className="logo">
          <span className="mark">Λ</span>
          <span>
            LevelUp <em>Universe AI</em>
          </span>
        </a>
        <div className="row">
          {user ? (
            <a href="#profile" className="pill">
              <span
                className={"avatar " + user.profile?.avatar}
                aria-label={user.profile?.avatar}
                role="img"
              />
              Lv. {user.level} · {user.xp} XP
            </a>
          ) : (
            <>
              <a href="#login">Log in</a>
              <a href="#profile" className="primary">
                Sign up <ArrowRight size={16} />
              </a>
            </>
          )}
        </div>
      </header>
      <nav>
        {nav.map(([key, title, Icon]) => (
          <a
            key={key}
            href={"#" + (key === "play" ? next.id : key)}
            aria-current={
              key === page ||
              (key === "play" && lab) ||
              (key === "profile" && account)
                ? "page"
                : undefined
            }
          >
            <Icon size={21} />
            {title}
          </a>
        ))}
        <small>Play. Learn. Evolve.</small>
      </nav>
      <main>
        {message && <p role="status">{message}</p>}
        {!ready && (account || lab) ? (
          <p role="status">Loading your session…</p>
        ) : account ? (
          <Account
            key={page + String(Boolean(user))}
            login={page === "login"}
            user={user}
            update={setUser}
          />
        ) : lab ? (
          <>
            <div className="row justify-between">
              <a href="#explore">← Explore</a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const url = new URL("/#" + lab.id, location.origin).href;
                    if (navigator.share) await navigator.share({ url });
                    else {
                      await navigator.clipboard.writeText(url);
                      msg("Link copied");
                    }
                  } catch {
                    msg("Lab link: " + location.origin + "/#" + lab.id);
                  }
                }}
              >
                <Share2 size={16} /> Share lab
              </button>
            </div>
            <Lab key={page} id={page} user={user} update={setUser} />
          </>
        ) : page === "skills" ? (
          <Skills user={user} />
        ) : (
          <>
            {page === "home" && !user ? (
              <section className="hero">
                <OrbitDemo />
                <div className="copy">
                  <div className="tag">✦　Play. Learn. Evolve.</div>
                  <h1>
                    Your curiosity.
                    <br />
                    Your universe.
                    <br />
                    <strong>Your next level.</strong>
                  </h1>
                  <p>
                    Turn anything you want to understand into interactive
                    experiences, challenges and real-world skills.
                  </p>
                  <div className="row wrap">
                    <a className="primary" href="#profile">
                      Start Your Adventure <ArrowRight size={18} />
                    </a>
                    <a className="pill" href="#gravity">
                      <Play size={15} /> Try a Simulation
                    </a>
                  </div>
                </div>
              </section>
            ) : (
              <section className="panel">
                <div className="tag">Curated library · No AI required</div>
                <h2>
                  {user?.profile && page === "home"
                    ? "Welcome, " + user.profile.name
                    : "Explore"}
                </h2>
                {user && page === "home" && (
                  <>
                    <div className="summary">
                      <div>
                        <b>Level {user.level}</b>
                        <p>{user.xp} XP earned</p>
                      </div>
                      <div>
                        <b>
                          {user.done.length} / {labs.length} labs
                        </b>
                        <p>Challenges cleared</p>
                      </div>
                      <div>
                        <b>
                          {user.done.length === labs.length
                            ? "Explorer unlocked"
                            : 100 -
                              (user.xp % 100) +
                              " XP to level " +
                              (user.level + 1)}
                        </b>
                        <progress
                          aria-label="Level progress"
                          max={100}
                          value={
                            user.done.length === labs.length
                              ? 100
                              : user.xp % 100
                          }
                        />
                      </div>
                    </div>
                    <a className="primary mb-6" href={"#" + next.id}>
                      {user.done.length === labs.length
                        ? "Replay"
                        : "Continue with"}{" "}
                      {next.title} →
                    </a>
                  </>
                )}
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = String(
                      new FormData(e.currentTarget).get("topic"),
                    );
                    const match = /sql|data|join|table/i.test(q)
                      ? "sql"
                      : /gravity|fall|moon|physics|drop/i.test(q)
                        ? "gravity"
                        : /profit|business|price|money/i.test(q)
                          ? "business"
                          : "";
                    if (match) location.hash = match;
                    else
                      msg("No matching lab yet. Try gravity, profit or SQL.");
                  }}
                >
                  <input
                    name="topic"
                    required
                    aria-label="Topic"
                    placeholder="Find a topic, e.g. SQL joins"
                  />
                  <button type="submit">Find</button>
                </form>
              </section>
            )}
            <div className="row justify-between">
              <h2>Learning worlds</h2>
              {page === "home" && (
                <a className="link" href="#explore">
                  Explore all →
                </a>
              )}
            </div>
            <Library user={user} />
            <p>
              {!user && "Experiment freely as a guest. "}
              {ready && !user && (
                <a className="link" href="#profile">
                  Create an account to save XP.{" "}
                </a>
              )}
              Solve challenges to unlock your{" "}
              <a className="link" href="#skills">
                skill tree
              </a>
              .
            </p>
          </>
        )}
      </main>
    </>
  );
}
