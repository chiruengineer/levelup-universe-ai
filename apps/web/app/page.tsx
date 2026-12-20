"use client";
import { useState, useEffect, useRef } from "react";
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
import Lens from "./lens";
import Health, { HealthCard } from "./health";
import Rescue, { RescueCard } from "./rescue";
import { labs, api, type User } from "./shared";
import Lab from "./lab";
import Campaign, { Expedition, nextMission } from "./campaign";
import Arcade from "./arcade";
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
                {i === 2
                  ? (user?.clears.length || 0) + " / 1,000"
                  : "12 stages"}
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
      <p>
        Clear each lab’s introductory challenge to unlock Explorer. Ten campaign
        clears also unlock the SQL branch.
      </p>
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
        {selected === 2 ? (
          <p>{user?.clears.length || 0} / 1,000 SQL missions</p>
        ) : selected < 2 ? (
          <p>
            {user?.arcade.filter((k) =>
              k.startsWith(selected ? "venture/" : "flight/"),
            ).length || 0}{" "}
            / 12 arcade stages
          </p>
        ) : null}
        <p>{l.description}</p>
        {selected < 3 ? (
          <>
            <p>
              Intro ·{" "}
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
  const surface = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Restart the entrance motion on navigation.
  useEffect(() => {
    if (!surface.current?.animate) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;
    const transition = surface.current.animate(
      [
        { opacity: 0.65, translate: "0 7px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 230, easing: "cubic-bezier(.2,.75,.3,1)" },
    );
    const cancel = () => transition.cancel();
    preference.addEventListener("change", cancel);
    return () => {
      cancel();
      preference.removeEventListener("change", cancel);
    };
  }, [page]);
  const [route, variant] = page.split("/");
  const lab = labs.find((l) => l.id === route);
  const number =
    /^\d{1,4}$/.test(variant) && +variant > 0 && +variant <= 1000
      ? +variant
      : nextMission(user);
  const sql = route === "sql";
  const tutorial = sql && variant === "tutorial";
  useEffect(() => {
    if (ready && sql && !tutorial && variant !== String(number)) {
      history.replaceState(null, "", "#sql/" + number);
      setPage("sql/" + number);
    }
  }, [ready, sql, tutorial, variant, number]);
  const arcade = !sql && variant === "arcade";
  const shareRoute = sql
    ? tutorial
      ? "sql/tutorial"
      : "sql/" + number
    : route + (arcade ? "/arcade" : "");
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
      <header className="appHeader">
        <a href="#home" className="logo">
          <span className="mark">Λ</span>
          <span>
            LevelUp <em>Universe</em>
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
      <nav className="appNav" aria-label="Main navigation">
        {nav.map(([key, title, Icon]) => (
          <a
            key={key}
            href={"#" + (key === "play" ? "sql/" + nextMission(user) : key)}
            aria-current={
              key === page ||
              (key === "play" &&
                (lab ||
                  route === "rescue" ||
                  (route === "lens" && Boolean(variant)))) ||
              (key === "explore" &&
                (route === "health" || (route === "lens" && !variant))) ||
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
      <main className="appMain" ref={surface}>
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
        ) : route === "health" ? (
          <Health />
        ) : route === "lens" ? (
          <Lens key={page} entry={variant} />
        ) : route === "rescue" ? (
          <Rescue key={page} route={page} />
        ) : lab ? (
          <>
            <div className="row justify-between">
              <a href="#explore">← Explore</a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const url = new URL("/#" + shareRoute, location.origin)
                      .href;
                    if (navigator.share) await navigator.share({ url });
                    else {
                      await navigator.clipboard.writeText(url);
                      msg("Link copied");
                    }
                  } catch {
                    msg("Lab link: " + location.origin + "/#" + shareRoute);
                  }
                }}
              >
                <Share2 size={16} /> Share lab
              </button>
            </div>
            {sql && !tutorial ? (
              <Campaign
                key={page}
                number={number}
                user={user}
                update={setUser}
              />
            ) : (
              <>
                <div className="modeBar">
                  {sql ? (
                    <a className="link" href="#sql">
                      ← Back to campaign
                    </a>
                  ) : (
                    <>
                      <a
                        href={"#" + route}
                        aria-current={!arcade ? "page" : undefined}
                      >
                        Experiment
                      </a>
                      <a
                        href={"#" + route + "/arcade"}
                        aria-current={arcade ? "page" : undefined}
                      >
                        {route === "gravity" ? "Last burn" : "Market rush"} · 12
                        stages
                      </a>
                    </>
                  )}
                </div>
                {arcade ? (
                  <Arcade key={page} id={route} user={user} update={setUser} />
                ) : (
                  <Lab key={page} id={route} user={user} update={setUser} />
                )}
              </>
            )}
          </>
        ) : page === "skills" ? (
          <Skills user={user} />
        ) : (
          <>
            {page === "home" && !user ? (
              <section className="hero">
                <OrbitDemo />
                <div className="copy">
                  <div className="tag heroLabel">
                    <Orbit size={16} /> Interactive learning
                  </div>
                  <h1>
                    Learn by doing.
                    <br />
                    <strong>Play with data.</strong>
                  </h1>
                  <p>
                    Investigate a business mystery, run SQL on a scanned table,
                    or fly a rescue mission through a gravity field.
                  </p>
                  <div className="row wrap heroActions">
                    <a href={"#sql/" + nextMission(user)} className="primary">
                      <Gamepad2 size={18} /> Play SQL campaign
                    </a>
                    <a href="#health" className="pill">
                      <ChartNoAxesCombined size={16} /> Health Check
                    </a>
                    <a href="#lens" className="pill">
                      <Database size={16} /> Scan to SQL
                    </a>

                    <a className="pill" href="#gravity">
                      <Play size={15} /> Try a Simulation
                    </a>
                  </div>
                  <a className="heroAccount link" href="#profile">
                    Start Your Adventure <ArrowRight size={15} />
                  </a>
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
                        <p>
                          {user.done.length === labs.length
                            ? "Explorer unlocked"
                            : "Intro challenges"}
                        </p>
                      </div>
                      <div>
                        <b>
                          {100 -
                            (user.xp % 100) +
                            " XP to level " +
                            (user.level + 1)}
                        </b>
                        <progress
                          aria-label="Level progress"
                          max={100}
                          value={user.xp % 100}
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
                    const match = /window|lag\b|lead\b/i.test(q)
                      ? "sql/801"
                      : /join/i.test(q)
                        ? "sql/501"
                        : /group by/i.test(q)
                          ? "sql/401"
                          : /sql|data|table/i.test(q)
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
            <div className="row justify-between sectionTitle">
              <h2>Learning worlds</h2>
              {page === "home" && (
                <a className="link" href="#explore">
                  Explore all →
                </a>
              )}
            </div>
            <Expedition user={user} />
            <HealthCard />
            <div className="arcadeLinks labShortcuts">
              <a href="#lens">
                <Database size={22} aria-hidden="true" />
                <span>Camera　/　CSV</span>Data Lens ↗
                <small>
                  Lift tables off the page. Run SQL and get Excel or DAX
                  formulas.
                </small>
              </a>
              <a href="#lens/cases">
                <ChartNoAxesCombined size={22} aria-hidden="true" />
                <span>Story　/　SQL</span>Analyst files ↗
                <small>Five days to diagnose a revenue collapse.</small>
              </a>
              <a href="#lens/vault">
                <LockKeyhole size={22} aria-hidden="true" />
                <span>Speed run　/　45s</span>Vault Breach ↗
                <small>Crack three locks using real data.</small>
              </a>
            </div>
            <RescueCard />
            <Library user={user} />
            <div className="arcadeLinks">
              <a href="#gravity/arcade">
                <span>01　/　Precision</span>Last burn ↗
                <small>Brake a falling spacecraft before impact.</small>
              </a>
              <a href="#business/arcade">
                <span>02　/　Strategy</span>Market rush ↗
                <small>Manage five days of stock, ads and cash.</small>
              </a>
            </div>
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
