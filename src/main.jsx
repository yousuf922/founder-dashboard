import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as I from "lucide-react";
import "./styles.css";
import {
  cloudConfigured,
  pullCloudData,
  pushCloudData,
  supabase,
} from "./lib/cloud";
import {
  askClaude,
  automaticAnswer,
  loadClaudeSettings,
  saveClaudeSettings,
  testClaudeConnection,
} from "./lib/claude";

const iso = (plus = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + plus);
  return d.toISOString().slice(0, 10);
};
const uid = () => Math.random().toString(36).slice(2, 10);
const dateLong = (d) =>
  new Date(`${d}T12:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const typeColors = {
  "LinkedIn Post": "#6ea8ff",
  "App Building": "#9b8cff",
  Internship: "#f8bb5b",
  Meeting: "#ed7e9e",
  Learning: "#60d6ac",
  Personal: "#ff9866",
};
const seed = {
  version: "1.2",
  name: "Yousuf",
  theme: "dark",
  claudeKey: "",
  claudeModel: "claude-3-5-haiku-latest",
  claudeConnected: false,
  connections: 12,
  comments: 8,
  folders: [
    { id: "f1", name: "Launch" },
    { id: "f2", name: "Operations" },
    { id: "f3", name: "Personal" },
  ],
  tasks: [
    {
      id: "t1",
      folderId: "f1",
      title: "Finalize onboarding flow",
      description:
        "Review the final screens and tighten the activation moment.",
      status: "In Progress",
      due: iso(),
      priority: "High",
      createdAt: iso(-4),
    },
    {
      id: "t2",
      folderId: "f1",
      title: "Publish landing page",
      description: "Ship the updated copy and customer logos.",
      status: "Pending",
      due: iso(2),
      priority: "High",
      createdAt: iso(-3),
    },
    {
      id: "t3",
      folderId: "f2",
      title: "Review weekly metrics",
      description: "Update the founder memo with key learnings.",
      status: "Done",
      due: iso(-1),
      priority: "Medium",
      createdAt: iso(-5),
      completedAt: iso(-1),
    },
    {
      id: "t4",
      folderId: "f3",
      title: "Plan the week",
      description: "Block deep work and recovery time.",
      status: "Pending",
      due: iso(4),
      priority: "Low",
      createdAt: iso(-2),
    },
  ],
  events: [
    {
      id: "e1",
      title: "Product deep work",
      date: iso(),
      time: "09:30",
      notes: "No meetings. Ship the new flow.",
      type: "App Building",
    },
    {
      id: "e2",
      title: "Founder sync",
      date: iso(1),
      time: "14:00",
      notes: "Discuss launch plan and blockers.",
      type: "Meeting",
    },
    {
      id: "e3",
      title: "Write & publish",
      date: iso(3),
      time: "11:00",
      notes: "Finalize the behind-the-scenes post.",
      type: "LinkedIn Post",
    },
    {
      id: "e4",
      title: "Course module",
      date: iso(6),
      time: "18:30",
      notes: "Complete the analytics section.",
      type: "Learning",
    },
  ],
  posts: [
    {
      id: "p1",
      title: "What shipping taught me",
      text: "The best product decisions rarely arrive fully formed. They emerge when you put real work in front of real people…",
      date: iso(1),
      posted: false,
      attachment: "",
      attachmentType: "",
      createdAt: iso(-2),
    },
    {
      id: "p2",
      title: "Building in public: week 4",
      text: "A short look at the small systems that helped me stay consistent while building this week.",
      date: iso(4),
      posted: false,
      attachment: "",
      attachmentType: "",
      createdAt: iso(-1),
    },
    {
      id: "p3",
      title: "The unglamorous side of momentum",
      text: "Consistency is less about motivation and more about making the next action obvious.",
      date: iso(-2),
      posted: true,
      attachment: "",
      attachmentType: "",
      createdAt: iso(-4),
      postedAt: iso(-2),
    },
  ],
  activity: [...Array(5)].flatMap((_, i) => [
    { id: uid(), kind: "build", date: iso(-i) },
    { id: uid(), kind: "comments", date: iso(-i) },
    { id: uid(), kind: "connections", date: iso(-i) },
  ]),
  reflections: [],
  streaks: [],
  weeklyReviews: [],
  aiChats: [],
};
const load = () => {
  try {
    const old = JSON.parse(localStorage.getItem("founder-dashboard") || "{}");
    const ai = loadClaudeSettings({
      apiKey: old.claudeKey,
      model: old.claudeModel,
      connected: old.claudeConnected,
    });
    const arrayOr = (value, fallback = []) =>
      Array.isArray(value) ? value.filter(Boolean) : fallback;
    return {
      ...seed,
      ...old,
      version: "1.2",
      folders: arrayOr(old.folders, seed.folders),
      events: arrayOr(old.events, seed.events),
      activity: arrayOr(old.activity, seed.activity),
      reflections: arrayOr(old.reflections),
      streaks: arrayOr(old.streaks),
      weeklyReviews: arrayOr(old.weeklyReviews),
      aiChats: arrayOr(old.aiChats),
      claudeKey: ai.apiKey,
      claudeModel: ai.model,
      claudeConnected: ai.connected,
      tasks: arrayOr(old.tasks, seed.tasks).map((t) => ({
        ...t,
        createdAt: t.createdAt || iso(),
      })),
      posts: arrayOr(old.posts, seed.posts).map((p) => ({
        ...p,
        createdAt: p.createdAt || iso(),
        attachmentType: p.attachmentType || "",
      })),
    };
  } catch {
    return seed;
  }
};
const toast = (message, tone = "success") =>
  window.dispatchEvent(
    new CustomEvent("founder-toast", { detail: { message, tone } }),
  );
const startOfWeek = () => {
  const d = new Date();
  const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return d.toISOString().slice(0, 10);
};
const streak = (dates = []) => {
  const set = new Set(Array.isArray(dates) ? dates.filter(Boolean) : []);
  let n = 0,
    d = new Date();
  if (!set.has(iso()) && set.has(iso(-1))) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
};
const formatText = (text) =>
  text
    .split("\n")
    .filter(Boolean)
    .map((line, i) => (
      <React.Fragment key={i}>
        {line.startsWith("• ") ? (
          <span className="preview-line bullet">{line.slice(2)}</span>
        ) : /^\d+\. /.test(line) ? (
          <span className="preview-line numbered">{line}</span>
        ) : (
          <span className="preview-line">{line}</span>
        )}
      </React.Fragment>
    ));

function App() {
  const [data, setData] = useState(load),
    [page, setPage] = useState("Dashboard"),
    [mobile, setMobile] = useState(false),
    [modal, setModal] = useState(null),
    [editor, setEditor] = useState(null),
    [session, setSession] = useState(null),
    [authLoading, setAuthLoading] = useState(cloudConfigured),
    [cloudReady, setCloudReady] = useState(false),
    [welcome, setWelcome] = useState(
      () => sessionStorage.getItem("founder-welcomed") !== "1",
    );
  useEffect(() => {
    if (!cloudConfigured) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setAuthLoading(false);
      setCloudReady(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) return;
    let active = true;
    (async () => {
      try {
        const cloud = await pullCloudData(session.user.id);
        if (!active) return;
        if (cloud.hasData) {
          const localAI = loadClaudeSettings(),
            mergedAI = saveClaudeSettings({
              apiKey: localAI.apiKey,
              model: cloud.data.claudeModel || localAI.model,
              connected: localAI.connected,
            });
          setData((local) => ({
            ...local,
            ...cloud.data,
            claudeKey: mergedAI.apiKey,
            claudeModel: mergedAI.model,
            claudeConnected: mergedAI.connected,
          }));
          // Ensure localStorage is updated with the preserved API key
          localStorage.setItem("founder-dashboard", JSON.stringify({
            ...JSON.parse(localStorage.getItem("founder-dashboard") || "{}"),
            claudeKey: mergedAI.apiKey,
            claudeModel: mergedAI.model,
            claudeConnected: mergedAI.connected,
          }));
        } else await pushCloudData(session.user.id, data);
        setCloudReady(true);
        toast(
          cloud.hasData ? "Cloud data loaded" : "Local data synced to cloud",
        );
      } catch {
        setCloudReady(false);
        toast("Working locally — cloud sync will retry", "neutral");
      }
    })();
    return () => {
      active = false;
    };
  }, [session?.user?.id]);
  useEffect(() => {
    localStorage.setItem("founder-dashboard", JSON.stringify(data));
    if (!session || !cloudReady) return;
    const timer = setTimeout(
      () => pushCloudData(session.user.id, data).catch(() => {}),
      900,
    );
    return () => clearTimeout(timer);
  }, [data, session?.user?.id, cloudReady]);
  useEffect(() => {
    document.documentElement.dataset.theme = data.theme;
  }, [data.theme]);
  useEffect(() => {
    if (!welcome || authLoading || (cloudConfigured && !session)) return;
    const timer = setTimeout(() => {
      setWelcome(false);
      sessionStorage.setItem("founder-welcomed", "1");
    }, 1050);
    return () => clearTimeout(timer);
  }, [welcome, authLoading, session]);
  const patch = (p) => setData((d) => ({ ...d, ...p }));
  const openEditor = (item) =>
    setEditor(
      item || {
        title: "",
        text: "",
        date: iso(1),
        posted: false,
        attachment: "",
        attachmentType: "",
        createdAt: iso(),
      },
    );
  if (authLoading) return <AppLoader />;
  if (cloudConfigured && !session) return <AuthScreen />;
  if (editor)
    return (
      <>
        <PostEditor
          item={editor}
          data={data}
          save={(post) => {
            setData((d) => ({
              ...d,
              posts: d.posts.some((p) => p.id === post.id)
                ? d.posts.map((p) => (p.id === post.id ? post : p))
                : [...d.posts, { ...post, id: uid() }],
              activity: post.posted
                ? [...d.activity, { id: uid(), kind: "linkedin", date: iso() }]
                : d.activity,
            }));
            toast("Draft saved");
            setEditor(null);
            setPage("LinkedIn Posts");
          }}
          back={() => setEditor(null)}
        />
        <ToastHost />
      </>
    );
  const nav = [
    ["Dashboard", I.LayoutDashboard],
    ["Tasks", I.CircleCheckBig],
    ["Calendar", I.CalendarDays],
    ["LinkedIn Posts", I.Send],
    ["Weekly Review", I.ChartNoAxesColumnIncreasing],
    ["Settings", I.Settings],
  ];
  return (
    <>
      <div className="shell">
        <aside className={mobile ? "sidebar open" : "sidebar"}>
          <div className="brand">
            <span className="brandmark">
              <I.Sparkles size={17} />
            </span>
            <span>
              Founder<span className="muted">.</span>
            </span>
            <small>v1.2</small>
          </div>
          <nav>
            {nav.map(([n, Icon]) => (
              <button
                key={n}
                className={page === n ? "active" : ""}
                onClick={() => {
                  setPage(n);
                  setMobile(false);
                }}
              >
                <Icon size={18} />
                <span>{n}</span>
                {n === "Tasks" && (
                  <em>
                    {data.tasks.filter((t) => t.status !== "Done").length}
                  </em>
                )}
              </button>
            ))}
          </nav>
          <SideBottom data={data} />
        </aside>
        {mobile && <div className="scrim" onClick={() => setMobile(false)} />}
        <main>
          <Header
            page={page}
            data={data}
            patch={patch}
            menu={() => setMobile(true)}
            session={session}
            cloudReady={cloudReady}
          />
          <div className="page">
            {page === "Dashboard" && (
              <Dashboard
                data={data}
                setData={setData}
                setPage={setPage}
                setModal={setModal}
              />
            )}{" "}
            {page === "Tasks" && (
              <Tasks data={data} setData={setData} setModal={setModal} />
            )}{" "}
            {page === "Calendar" && (
              <Calendar data={data} setData={setData} setModal={setModal} />
            )}{" "}
            {page === "LinkedIn Posts" && (
              <Posts data={data} setData={setData} openEditor={openEditor} />
            )}{" "}
            {page === "Weekly Review" && <WeeklyReviewV12 data={data} />}{" "}
            {page === "Settings" && (
              <SettingsV12
                data={data}
                patch={patch}
                reset={() => {
                  setData(seed);
                  localStorage.removeItem("founder-dashboard");
                }}
              />
            )}
          </div>
        </main>
        {modal && (
          <Modal
            type={modal.type}
            item={modal.item}
            data={data}
            setData={setData}
            close={() => setModal(null)}
          />
        )}
      </div>
      {welcome && <WelcomeScreen name={data.name} />}
      <ToastHost />
    </>
  );
}
function AppLoader() {
  return (
    <div className="app-loader">
      <span className="brandmark">
        <I.Sparkles />
      </span>
      <i />
    </div>
  );
}
function WelcomeScreen({ name }) {
  return (
    <div className="welcome-screen">
      <div className="welcome-orb" />
      <div className="welcome-copy">
        <strong>Founder.</strong>
        <span>
          Welcome back,
          <br />
          <b>{name} 👋</b>
        </span>
      </div>
    </div>
  );
}
function ToastHost() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const handler = (e) => {
      const id = uid();
      setItems((x) => [...x, { id, ...e.detail }]);
      setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 2600);
    };
    window.addEventListener("founder-toast", handler);
    return () => window.removeEventListener("founder-toast", handler);
  }, []);
  return (
    <div className="toast-host">
      {items.map((t) => (
        <div className={`toast ${t.tone}`} key={t.id}>
          <I.CheckCircle2 />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
function AuthScreen() {
  const [mode, setMode] = useState("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNote("");
    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (result.error) setNote("Please check your details and try again.");
    else if (mode === "signup" && !result.data.session)
      setNote("Check your email to confirm your account.");
  };
  return (
    <div className="auth-screen">
      <div className="auth-glow" />
      <section className="auth-card">
        <div className="brand">
          <span className="brandmark">
            <I.Sparkles />
          </span>
          <span>Founder.</span>
        </div>
        <span className="eyebrow">YOUR PERSONAL OPERATING SYSTEM</span>
        <h1>{mode === "login" ? "Welcome back" : "Create your workspace"}</h1>
        <p>
          {mode === "login"
            ? "Sign in to sync your work across every device."
            : "One private workspace, available wherever you build."}
        </p>
        <form onSubmit={submit}>
          <Field label="Email">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              minLength="6"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </Field>
          {note && <div className="auth-note">{note}</div>}
          <button className="primary auth-submit" disabled={busy}>
            {busy ? (
              <I.LoaderCircle className="spin" />
            ) : mode === "login" ? (
              <I.LogIn />
            ) : (
              <I.UserPlus />
            )}
            {busy
              ? "Just a moment…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
        <button
          className="auth-switch"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setNote("");
          }}
        >
          {mode === "login"
            ? "New here? Create an account"
            : "Already have an account? Sign in"}
        </button>
      </section>
    </div>
  );
}
function SideBottom({ data }) {
  const pct = Math.round(
    (data.tasks.filter((t) => t.status === "Done").length /
      Math.max(data.tasks.length, 1)) *
      100,
  );
  return (
    <div className="side-bottom">
      <div className="focus">
        <div>
          <I.Zap size={15} /> Weekly focus
        </div>
        <strong>{pct}%</strong>
        <div className="track">
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>
      <button className="profile">
        <span>{data.name[0]}</span>
        <div>
          <b>{data.name}</b>
          <small>Solo founder</small>
        </div>
        <I.ChevronsUpDown size={15} />
      </button>
    </div>
  );
}
function Header({ page, data, patch, menu, session, cloudReady }) {
  return (
    <header>
      <button className="mobile-menu" onClick={menu}>
        <I.Menu />
      </button>
      <div className="crumb">
        <span>Workspace</span>
        <I.ChevronRight size={14} />
        <b>{page}</b>
        {cloudConfigured && (
          <em className={`sync-state ${cloudReady ? "ready" : ""}`}>
            <I.Cloud size={12} />
            {cloudReady ? "Synced" : "Local"}
          </em>
        )}
      </div>
      <div className="header-actions">
        <button
          className="icon-btn"
          onClick={() =>
            patch({ theme: data.theme === "dark" ? "light" : "dark" })
          }
        >
          {data.theme === "dark" ? <I.Sun /> : <I.Moon />}
        </button>
        {session && (
          <button
            className="icon-btn"
            title="Log out"
            onClick={() => supabase.auth.signOut()}
          >
            <I.LogOut />
          </button>
        )}
        <button className="avatar">{data.name[0]}</button>
      </div>
    </header>
  );
}
function PageHead({ eyebrow, title, desc, action }) {
  return (
    <div className="pagehead">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action}
    </div>
  );
}
function CardTitle({ icon: Icon, title, link, click }) {
  return (
    <div className="card-title">
      <div>
        <Icon size={17} />
        <b>{title}</b>
      </div>
      {link && (
        <button onClick={click}>
          {link}
          <I.ArrowRight size={14} />
        </button>
      )}
    </div>
  );
}

function Dashboard({ data, setData, setPage, setModal }) {
  const hour = new Date().getHours(),
    greeting =
      hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening",
    upcoming = data.events
      .filter((e) => e.date >= iso())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3),
    posts = data.posts
      .filter((p) => !p.posted && p.date >= iso())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3),
    done = data.tasks.filter((t) => t.status === "Done").length,
    pct = Math.round((done / Math.max(data.tasks.length, 1)) * 100);
  const streaks = [
    [
      "Build",
      I.Hammer,
      streak(
        data.activity.filter((a) => a.kind === "build").map((a) => a.date),
      ),
    ],
    [
      "Posting",
      I.Send,
      streak(
        data.posts.filter((p) => p.posted).map((p) => p.postedAt || p.date),
      ),
    ],
    [
      "Comments",
      I.MessageCircle,
      streak(
        data.activity.filter((a) => a.kind === "comments").map((a) => a.date),
      ),
    ],
    [
      "Connections",
      I.UserPlus,
      streak(
        data.activity
          .filter((a) => a.kind === "connections")
          .map((a) => a.date),
      ),
    ],
  ];
  return (
    <>
      <div className="dash-hero">
        <div>
          <span className="eyebrow">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </span>
          <h1>
            {greeting}, {data.name} 👋
          </h1>
          <p>Here’s what’s moving today. Keep the important things simple.</p>
        </div>
        <div className="hero-quote">
          <I.Quote />
          <span>Clarity comes from engagement, not thought.</span>
        </div>
      </div>
      <div className="quick-row four">
        <button onClick={() => setModal({ type: "task" })}>
          <span className="quick-icon purple">
            <I.Plus />
          </span>
          <span>
            <b>Add task</b>
            <small>Capture what’s next</small>
          </span>
          <I.ArrowUpRight />
        </button>
        <button onClick={() => setPage("LinkedIn Posts")}>
          <span className="quick-icon blue">
            <I.PenLine />
          </span>
          <span>
            <b>Create post</b>
            <small>Share an idea</small>
          </span>
          <I.ArrowUpRight />
        </button>
        <button onClick={() => setModal({ type: "event" })}>
          <span className="quick-icon orange">
            <I.CalendarPlus />
          </span>
          <span>
            <b>Add event</b>
            <small>Block your time</small>
          </span>
          <I.ArrowUpRight />
        </button>
        <button
          className="reflection-action"
          onClick={() => setModal({ type: "chat" })}
        >
          <span className="quick-icon greenish">
            <I.MessageCircleMore />
          </span>
          <span>
            <b>Ask AI</b>
            <small>Reflect on today</small>
          </span>
          <I.ArrowUpRight />
        </button>
      </div>
      <div className="streak-card card">
        <CardTitle icon={I.Flame} title="Streaks" />
        {streaks.map(([n, Icon, v]) => (
          <div key={n}>
            <span>
              <Icon />
            </span>
            <b>{v}</b>
            <small>{n} days</small>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <section className="card span2">
          <CardTitle
            icon={I.CalendarDays}
            title="Upcoming events"
            link="View calendar"
            click={() => setPage("Calendar")}
          />
          <div className="event-list">
            {upcoming.map((e) => (
              <div className="event-row" key={e.id}>
                <span className="date-tile">
                  <b>{new Date(e.date + "T12:00").getDate()}</b>
                  <small>
                    {new Date(e.date + "T12:00").toLocaleDateString("en", {
                      month: "short",
                    })}
                  </small>
                </span>
                <i style={{ background: typeColors[e.type] }} />
                <div>
                  <b>{e.title}</b>
                  <small>
                    {e.time} · {e.type}
                  </small>
                </div>
                <I.MoreHorizontal />
              </div>
            ))}
          </div>
        </section>
        <section className="card progress-card">
          <CardTitle icon={I.Target} title="Weekly progress" />
          <div className="progress-ring" style={{ "--p": `${pct * 3.6}deg` }}>
            <div>
              <strong>{pct}%</strong>
              <small>complete</small>
            </div>
          </div>
          <p>
            <b>
              {done} of {data.tasks.length}
            </b>{" "}
            tasks completed
          </p>
          <div className="mini-stats">
            <span>
              <i className="dot purple-dot" />
              {data.tasks.filter((t) => t.status === "In Progress").length} in
              progress
            </span>
            <span>
              <i className="dot green-dot" />
              {done} done
            </span>
          </div>
        </section>
        <section className="card full">
          <CardTitle
            icon={I.Send}
            title="Upcoming posts"
            link="View posts"
            click={() => setPage("LinkedIn Posts")}
          />
          <div className="post-mini-list horizontal">
            {posts.map((p) => (
              <div key={p.id}>
                <span className="li-icon">
                  <I.Send size={17} />
                </span>
                <div>
                  <b>{p.title}</b>
                  <small>{p.text}</small>
                </div>
                <time>
                  <I.Calendar size={13} />
                  {dateLong(p.date)}
                </time>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
function Tasks({ data, setData, setModal }) {
  const [q, setQ] = useState(""),
    [folder, setFolder] = useState("all"),
    [status, setStatus] = useState("all"),
    [priority, setPriority] = useState("all");
  const filtered = data.tasks.filter(
    (t) =>
      (t.title + t.description).toLowerCase().includes(q.toLowerCase()) &&
      (folder === "all" || t.folderId === folder) &&
      (status === "all" || t.status === status) &&
      (priority === "all" || t.priority === priority),
  );
  const deleteFolder = (id) => {
    if (confirm("Delete this folder and its tasks?")) {
      setData((d) => ({
        ...d,
        folders: d.folders.filter((f) => f.id !== id),
        tasks: d.tasks.filter((t) => t.folderId !== id),
      }));
      if (folder === id) setFolder("all");
      toast("Folder deleted", "neutral");
    }
  };
  return (
    <>
      <PageHead
        eyebrow="Organize & execute"
        title="Tasks"
        desc="A calm place for everything that needs your attention."
        action={
          <button
            className="primary"
            onClick={() =>
              setModal({
                type: "task",
                item: {
                  folderId: folder === "all" ? data.folders[0]?.id : folder,
                },
              })
            }
          >
            <I.Plus />
            Add task
          </button>
        }
      />
      <div className="toolbar">
        <label className="search">
          <I.Search />
          <input
            placeholder="Search tasks…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <Select
          value={folder}
          set={setFolder}
          opts={[
            ["all", "All folders"],
            ...data.folders.map((f) => [f.id, f.name]),
          ]}
          icon={I.Folder}
        />
        <Select
          value={status}
          set={setStatus}
          opts={["all", "Pending", "In Progress", "Done"]}
          icon={I.ListFilter}
        />
        <Select
          value={priority}
          set={setPriority}
          opts={["all", "Low", "Medium", "High"]}
          icon={I.Flag}
        />
      </div>
      <div className="folder-strip">
        <button
          className={`folder-card all-folders ${folder === "all" ? "selected" : ""}`}
          onClick={() => setFolder("all")}
        >
          <div>
            <span>
              <I.Layers3 size={16} />
            </span>
          </div>
          <b>All tasks</b>
          <small>{data.tasks.length} tasks across workspace</small>
          <div className="track">
            <i
              style={{
                width: `${Math.round((data.tasks.filter((t) => t.status === "Done").length / Math.max(data.tasks.length, 1)) * 100)}%`,
              }}
            />
          </div>
        </button>
        {data.folders.map((f) => {
          const ts = data.tasks.filter((t) => t.folderId === f.id),
            pc = Math.round(
              (ts.filter((t) => t.status === "Done").length /
                Math.max(ts.length, 1)) *
                100,
            );
          return (
            <button
              className={`folder-card ${folder === f.id ? "selected" : ""}`}
              key={f.id}
              onClick={() => setFolder(f.id)}
            >
              <div>
                <span>
                  <I.Folder size={16} />
                </span>
                <i
                  className="folder-edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    const n = prompt("Rename folder", f.name);
                    if (n) {
                      setData((d) => ({
                        ...d,
                        folders: d.folders.map((x) =>
                          x.id === f.id ? { ...x, name: n } : x,
                        ),
                      }));
                      toast("Folder renamed");
                    }
                  }}
                >
                  <I.Pencil size={13} />
                </i>
                <i
                  className="folder-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteFolder(f.id);
                  }}
                >
                  <I.Trash2 size={13} />
                </i>
              </div>
              <b>{f.name}</b>
              <small>
                {ts.length} tasks · {pc}% done
              </small>
              <div className="track">
                <i style={{ width: pc + "%" }} />
              </div>
            </button>
          );
        })}
        <button
          className="add-folder"
          onClick={() => {
            const n = prompt("Folder name");
            if (n) {
              const id = uid();
              setData((d) => ({
                ...d,
                folders: [...d.folders, { id, name: n }],
              }));
              setFolder(id);
              toast("Folder created");
            }
          }}
        >
          <I.FolderPlus />
          <span>New folder</span>
        </button>
      </div>
      <div className="task-context">
        <span>
          {folder === "all"
            ? "All tasks"
            : data.folders.find((f) => f.id === folder)?.name}
        </span>
        <small>{filtered.length} shown</small>
      </div>
      <TaskTable
        tasks={filtered}
        data={data}
        setData={setData}
        setModal={setModal}
      />
    </>
  );
}
function TaskTable({ tasks, data, setData, setModal }) {
  const toggle = (t) =>
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((x) =>
        x.id === t.id
          ? {
              ...x,
              status: x.status === "Done" ? "Pending" : "Done",
              completedAt: x.status === "Done" ? null : iso(),
            }
          : x,
      ),
      activity:
        t.status === "Done"
          ? d.activity
          : [...d.activity, { id: uid(), kind: "build", date: iso() }],
    }));
  return (
    <div className="task-table card">
      <div className="task-head">
        <span>Task</span>
        <span>Folder</span>
        <span>Due date</span>
        <span>Priority</span>
        <span>Status</span>
        <span />
      </div>
      {tasks.length ? (
        tasks.map((t) => (
          <div className="task-row" key={t.id}>
            <button
              className={`check ${t.status === "Done" ? "checked" : ""}`}
              onClick={() => toggle(t)}
            >
              {t.status === "Done" && <I.Check />}
            </button>
            <div className="task-name">
              <b>{t.title}</b>
              <small>{t.description}</small>
            </div>
            <span className="folder-pill">
              <I.Folder size={13} />
              {data.folders.find((f) => f.id === t.folderId)?.name}
            </span>
            <span>{dateLong(t.due)}</span>
            <span className={`priority ${t.priority.toLowerCase()}`}>
              <i />
              {t.priority}
            </span>
            <span
              className={`status ${t.status.toLowerCase().replace(" ", "-")}`}
            >
              {t.status}
            </span>
            <span className="row-actions">
              <button onClick={() => setModal({ type: "task", item: t })}>
                <I.Pencil />
              </button>
              <button
                onClick={() => {
                  if (confirm(`Delete “${t.title}”?`)) {
                    setData((d) => ({
                      ...d,
                      tasks: d.tasks.filter((x) => x.id !== t.id),
                    }));
                    toast("Task deleted", "neutral");
                  }
                }}
              >
                <I.Trash2 />
              </button>
            </span>
          </div>
        ))
      ) : (
        <Empty icon={I.SearchX} text="No tasks in this view" />
      )}
    </div>
  );
}
function Select({ value, set, opts, icon: Icon }) {
  return (
    <label className="select">
      <Icon />
      <select value={value} onChange={(e) => set(e.target.value)}>
        {opts.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o === "all" ? "All" : o];
          return (
            <option value={v} key={v}>
              {l}
            </option>
          );
        })}
      </select>
      <I.ChevronDown />
    </label>
  );
}

function Calendar({ data, setData, setModal }) {
  const [cursor, setCursor] = useState(new Date()),
    y = cursor.getFullYear(),
    m = cursor.getMonth(),
    first = new Date(y, m, 1).getDay(),
    days = new Date(y, m + 1, 0).getDate(),
    cells = [
      ...Array(first).fill(null),
      ...Array.from({ length: days }, (_, i) => i + 1),
    ],
    key = (d) =>
      `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    upcoming = data.events
      .filter((e) => e.date >= iso())
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return (
    <>
      <PageHead
        eyebrow="Make time visible"
        title="Calendar"
        desc="Plan intentionally, then protect the time that matters."
        action={
          <button
            className="primary"
            onClick={() => setModal({ type: "event" })}
          >
            <I.Plus />
            Add event
          </button>
        }
      />
      <div className="calendar-layout">
        <section className="calendar card">
          <div className="cal-top">
            <h2>
              {cursor.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <div>
              <button onClick={() => setCursor(new Date())}>Today</button>
              <button onClick={() => setCursor(new Date(y, m - 1))}>
                <I.ChevronLeft />
              </button>
              <button onClick={() => setCursor(new Date(y, m + 1))}>
                <I.ChevronRight />
              </button>
            </div>
          </div>
          <div className="week">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
          <div className="month-grid">
            {cells.map((d, i) => (
              <div
                key={i}
                className={!d ? "blank" : key(d) === iso() ? "today" : ""}
              >
                {d && (
                  <>
                    <span>{d}</span>
                    {data.events
                      .filter((e) => e.date === key(d))
                      .slice(0, 2)
                      .map((e) => (
                        <button
                          key={e.id}
                          onClick={() => setModal({ type: "event", item: e })}
                          style={{ "--event": typeColors[e.type] }}
                        >
                          <i />
                          {e.title}
                        </button>
                      ))}
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
        <aside className="upcoming card">
          <CardTitle icon={I.Clock3} title="Upcoming" />
          {upcoming.slice(0, 7).map((e, i) => (
            <div className="upcoming-item" key={e.id}>
              <div className="timeline">
                <i style={{ background: typeColors[e.type] }} />
                {i < upcoming.length - 1 && <span />}
              </div>
              <div>
                <small>
                  {dateLong(e.date)} · {e.time}
                </small>
                <b>{e.title}</b>
                <em style={{ color: typeColors[e.type] }}>{e.type}</em>
              </div>
              <button onClick={() => setModal({ type: "event", item: e })}>
                <I.MoreHorizontal />
              </button>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}

function Posts({ data, setData, openEditor }) {
  const addActivity = (kind, n) =>
    setData((d) => ({
      ...d,
      [kind]: Math.max(0, n),
      activity:
        n > d[kind]
          ? [...d.activity, { id: uid(), kind, date: iso() }]
          : d.activity,
    }));
  return (
    <>
      <PageHead
        eyebrow="Build your voice"
        title="LinkedIn Posts"
        desc="Create consistently and keep your conversations moving."
        action={
          <button className="primary" onClick={() => openEditor()}>
            <I.PenLine />
            Create post
          </button>
        }
      />
      <div className="counter-grid">
        <Counter
          icon={I.UserPlus}
          color="purple"
          title="Connections sent today"
          n={data.connections}
          set={(n) => addActivity("connections", n)}
        />
        <Counter
          icon={I.MessageCircleMore}
          color="blue"
          title="Comments made today"
          n={data.comments}
          set={(n) => addActivity("comments", n)}
        />
      </div>
      <div className="posts-head">
        <div>
          <h2>Content pipeline</h2>
          <span>
            {data.posts.filter((p) => !p.posted).length} posts in progress
          </span>
        </div>
        <div className="legend">
          <i />
          Drafts <i className="green-dot" />
          Posted
        </div>
      </div>
      <div className="post-grid">
        {data.posts.map((p) => (
          <article className="post-card card" key={p.id}>
            <div className="post-card-top">
              <span className={p.posted ? "posted-badge" : "draft-badge"}>
                {p.posted ? <I.CheckCircle2 /> : <I.FileEdit />}
                {p.posted ? "Posted" : "Not Posted"}
              </span>
              <span className="row-actions">
                <button
                  aria-label={`Edit ${p.title}`}
                  onClick={() => openEditor(p)}
                >
                  <I.Pencil />
                </button>
                <button
                  aria-label={`Delete ${p.title}`}
                  onClick={() => {
                    if (confirm(`Delete “${p.title}”?`)) {
                      setData((d) => ({
                        ...d,
                        posts: d.posts.filter((x) => x.id !== p.id),
                      }));
                      toast("Post deleted", "neutral");
                    }
                  }}
                >
                  <I.Trash2 />
                </button>
              </span>
            </div>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
            {p.attachment && (
              <div className="attachment">
                <I.Paperclip />
                {p.attachmentType === "video" ? "Video" : "Image"} attached
              </div>
            )}
            <div className="post-foot">
              <span>
                <I.Calendar /> {dateLong(p.date)}
              </span>
              <label className="toggle-row">
                <small>{p.posted ? "Posted" : "Not posted"}</small>
                <input
                  type="checkbox"
                  checked={p.posted}
                  onChange={() =>
                    setData((d) => ({
                      ...d,
                      posts: d.posts.map((x) =>
                        x.id === p.id
                          ? {
                              ...x,
                              posted: !x.posted,
                              postedAt: !x.posted ? iso() : null,
                            }
                          : x,
                      ),
                      activity: !p.posted
                        ? [
                            ...d.activity,
                            { id: uid(), kind: "linkedin", date: iso() },
                          ]
                        : d.activity,
                    }))
                  }
                />
                <i />
              </label>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
function Counter({ icon: Icon, color, title, n, set }) {
  return (
    <div className="counter card">
      <span className={`counter-icon ${color}`}>
        <Icon />
      </span>
      <div>
        <small>{title}</small>
        <strong>{n}</strong>
      </div>
      <div>
        <button onClick={() => set(n - 1)}>
          <I.Minus />
        </button>
        <button onClick={() => set(n + 1)}>
          <I.Plus />
        </button>
      </div>
    </div>
  );
}

function PostEditor({ item, data, save, back }) {
  const [form, setForm] = useState(item),
    fileRef = useRef(),
    videoRef = useRef();
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const insert = (token) => {
    const el = document.getElementById("post-body"),
      s = el?.selectionStart ?? form.text.length,
      e = el?.selectionEnd ?? s,
      selected = form.text.slice(s, e),
      map = {
        bold: `**${selected || "bold text"}**`,
        italic: `_${selected || "italic text"}_`,
        bullet: `\n• ${selected || "List item"}`,
        number: `\n1. ${selected || "List item"}`,
      };
    update("text", form.text.slice(0, s) + map[token] + form.text.slice(e));
  };
  const media = (file, type) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateMedia(reader.result, type, file.name);
    reader.readAsDataURL(file);
  };
  const updateMedia = (url, type, name) =>
    setForm((f) => ({
      ...f,
      attachment: url,
      attachmentType: type,
      attachmentName: name,
    }));
  return (
    <div className="editor-shell">
      <div className="editor-topbar">
        <button onClick={back}>
          <I.ArrowLeft />
          Back to posts
        </button>
        <div className="brand">
          <span className="brandmark">
            <I.Sparkles />
          </span>
          Founder.
        </div>
        <div>
          <label className="editor-posted">
            <input
              type="checkbox"
              checked={form.posted}
              onChange={(e) => update("posted", e.target.checked)}
            />
            <span>{form.posted ? "Posted" : "Not posted"}</span>
          </label>
          <button
            className="primary"
            onClick={() =>
              save({
                ...form,
                postedAt: form.posted ? form.postedAt || iso() : null,
              })
            }
          >
            <I.Save />
            Save draft
          </button>
        </div>
      </div>
      <main className="editor-workspace">
        <section className="writing-pane">
          <div className="editor-intro">
            <span className="eyebrow">LinkedIn workspace</span>
            <h1>
              {item.id ? "Edit your post" : "Write something worth sharing"}
            </h1>
            <p>Turn a clear idea into a useful conversation.</p>
          </div>
          <div className="editor-meta">
            <label>
              <span>Post title / topic</span>
              <input
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                placeholder="Give this idea a name"
              />
            </label>
            <label>
              <span>Planned date</span>
              <input
                type="date"
                value={form.date}
                onChange={(e) => update("date", e.target.value)}
              />
            </label>
          </div>
          <div className="writer card">
            <div className="writer-toolbar">
              <button onClick={() => insert("bold")} title="Bold">
                <I.Bold />
              </button>
              <button onClick={() => insert("italic")} title="Italic">
                <I.Italic />
              </button>
              <i />
              <button onClick={() => insert("bullet")} title="Bullets">
                <I.List />
              </button>
              <button onClick={() => insert("number")} title="Numbered list">
                <I.ListOrdered />
              </button>
              <i />
              <button onClick={() => fileRef.current.click()}>
                <I.ImagePlus />
                Image
              </button>
              <button onClick={() => videoRef.current.click()}>
                <I.Video />
                Video
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => media(e.target.files[0], "image")}
              />
              <input
                ref={videoRef}
                type="file"
                accept="video/*"
                hidden
                onChange={(e) => media(e.target.files[0], "video")}
              />
              <span>{form.text.length} characters</span>
            </div>
            <textarea
              id="post-body"
              value={form.text}
              onChange={(e) => update("text", e.target.value)}
              placeholder="Start with the thing you keep thinking about…"
            />
            {form.attachment && (
              <MediaPreview
                form={form}
                remove={() => updateMedia("", "", "")}
              />
            )}
          </div>
        </section>
        <aside className="live-preview">
          <div className="preview-label">
            <span>Live preview</span>
            <small>LinkedIn feed</small>
          </div>
          <article className="linkedin-card">
            <div className="linkedin-profile">
              <span>YS</span>
              <div>
                <b>Yousuf Siddique</b>
                <small>Solo founder</small>
                <em>
                  Now · <I.Globe2 />
                </em>
              </div>
              <I.MoreHorizontal />
            </div>
            <div className="linkedin-copy">
              {form.text ? (
                formatText(form.text)
              ) : (
                <span className="preview-placeholder">
                  Your post will appear here as you write…
                </span>
              )}
            </div>
            {form.attachment && (
              <div className="linkedin-media">
                {form.attachmentType === "video" ? (
                  <video src={form.attachment} controls />
                ) : (
                  <img src={form.attachment} alt="Post attachment" />
                )}
              </div>
            )}
            <div className="fake-social">
              <span>
                <I.ThumbsUp />
                Like
              </span>
              <span>
                <I.MessageSquare />
                Comment
              </span>
              <span>
                <I.Repeat2 />
                Repost
              </span>
              <span>
                <I.Send />
                Send
              </span>
            </div>
          </article>
        </aside>
      </main>
    </div>
  );
}
function MediaPreview({ form, remove }) {
  return (
    <div className="media-preview">
      <button onClick={remove}>
        <I.X />
      </button>
      {form.attachmentType === "video" ? (
        <video src={form.attachment} controls />
      ) : (
        <img src={form.attachment} alt="Upload preview" />
      )}
      <span>{form.attachmentName || "Attachment preview"}</span>
    </div>
  );
}

function WeeklyReview({ data }) {
  const start = startOfWeek(),
    tasks = data.tasks.filter(
      (t) => t.status === "Done" && (t.completedAt || t.due) >= start,
    ),
    created = data.posts.filter((p) => (p.createdAt || p.date) >= start),
    posted = data.posts.filter(
      (p) => p.posted && (p.postedAt || p.date) >= start,
    ),
    connections = data.activity.filter(
      (a) => a.kind === "connections" && a.date >= start,
    ).length,
    comments = data.activity.filter(
      (a) => a.kind === "comments" && a.date >= start,
    ).length;
  const byDay = {};
  tasks.forEach((t) => {
    const d = t.completedAt || t.due;
    byDay[d] = (byDay[d] || 0) + 1;
  });
  data.events
    .filter((e) => e.date >= start && e.date <= iso())
    .forEach((e) => (byDay[e.date] = (byDay[e.date] || 0) + 1));
  const best = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0],
    automatic = `You completed ${tasks.length} tasks and published ${posted.length} post${posted.length === 1 ? "" : "s"} this week. Your outreach stayed active with ${connections} connection touchpoint${connections === 1 ? "" : "s"} and ${comments} commenting touchpoint${comments === 1 ? "" : "s"}.`,
    [summary, setSummary] = useState(automatic),
    [ai, setAi] = useState(false);
  const recommendation =
    tasks.length < 3
      ? "Choose three high-impact outcomes before Monday and protect time for the first one."
      : posted.length === 0
        ? "Carry your build momentum into one honest LinkedIn post next week."
        : "Keep the same rhythm, but leave one open block for the unexpected.";
  return (
    <>
      <PageHead
        eyebrow="Learn from the week"
        title="Weekly Review"
        desc={`Your signal, without the noise · Since ${dateLong(start)}`}
      />
      <div className="review-metrics">
        <Metric
          icon={I.CircleCheckBig}
          value={tasks.length}
          label="Tasks completed"
          tone="purple"
        />
        <Metric
          icon={I.Send}
          value={`${created.length} / ${posted.length}`}
          label="Posts created / posted"
          tone="blue"
        />
        <Metric
          icon={I.UserPlus}
          value={connections}
          label="Connections sent"
          tone="orange"
        />
        <Metric
          icon={I.MessageCircle}
          value={comments}
          label="Comments made"
          tone="green"
        />
      </div>
      <div className="review-grid">
        <section className="review-summary card">
          <span className="review-icon">
            <I.Sparkles />
          </span>
          <small>WEEKLY SUMMARY {ai && "· AI ENHANCED"}</small>
          <h2>A steady week of forward motion.</h2>
          <p>{summary}</p>
          <div className="review-recommend">
            <I.Compass />
            <div>
              <b>Next week recommendation</b>
              <span>{recommendation}</span>
            </div>
          </div>
        </section>
        <section className="best-day card">
          <CardTitle icon={I.Trophy} title="Best productivity day" />
          <strong>
            {best
              ? new Date(best[0] + "T12:00").toLocaleDateString("en-US", {
                  weekday: "long",
                })
              : "No data yet"}
          </strong>
          <span>
            {best ? dateLong(best[0]) : "Complete something to begin"}
          </span>
          <div className="best-bars">
            {[...Array(7)].map((_, i) => {
              const d = new Date(start + "T12:00");
              d.setDate(d.getDate() + i);
              const k = d.toISOString().slice(0, 10),
                v = byDay[k] || 0;
              return (
                <div key={k}>
                  <i style={{ height: `${Math.max(8, v * 22)}px` }} />
                  <small>
                    {d.toLocaleDateString("en", { weekday: "narrow" })}
                  </small>
                </div>
              );
            })}
          </div>
        </section>
        <section className="reflection-history card">
          <CardTitle icon={I.BookOpenText} title="Daily reflections" />
          {data.reflections.length ? (
            data.reflections
              .slice()
              .reverse()
              .slice(0, 4)
              .map((r) => (
                <div key={r.id}>
                  <span>
                    {dateLong(r.date)}
                    {r.ai && <em>AI</em>}
                  </span>
                  <p>{r.summary}</p>
                </div>
              ))
          ) : (
            <Empty icon={I.NotebookPen} text="No reflections yet" />
          )}
        </section>
      </div>
    </>
  );
}
function WeeklyReviewV12({ data }) {
  const start = startOfWeek(),
    tasks = data.tasks.filter(
      (t) => t.status === "Done" && (t.completedAt || t.due) >= start,
    ),
    created = data.posts.filter((p) => (p.createdAt || p.date) >= start),
    posted = data.posts.filter(
      (p) => p.posted && (p.postedAt || p.date) >= start,
    ),
    connections = data.activity.filter(
      (a) => a.kind === "connections" && a.date >= start,
    ).length,
    comments = data.activity.filter(
      (a) => a.kind === "comments" && a.date >= start,
    ).length,
    automatic = `You completed ${tasks.length} tasks, created ${created.length} posts, and published ${posted.length} this week. You also kept your public momentum moving with ${connections} connection touchpoints and ${comments} comment touchpoints.`;
  const [summary, setSummary] = useState(automatic),
    [ai, setAi] = useState(false),
    byDay = {};
  tasks.forEach((t) => {
    const d = t.completedAt || t.due;
    byDay[d] = (byDay[d] || 0) + 1;
  });
  data.events
    .filter((e) => e.date >= start && e.date <= iso())
    .forEach((e) => (byDay[e.date] = (byDay[e.date] || 0) + 1));
  const best = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  useEffect(() => {
    const claudeSettings = loadClaudeSettings({
      apiKey: data.claudeKey,
      model: data.claudeModel,
      connected: data.claudeConnected,
    });
    if (!claudeSettings.apiKey) return;
    let active = true;
    askClaude({
      apiKey: claudeSettings.apiKey,
      model: claudeSettings.model,
      question:
        "Write my weekly summary and one practical recommendation for next week.",
      context: {
        completedTasks: tasks.map((t) => t.title),
        events: data.events
          .filter((e) => e.date >= start && e.date <= iso())
          .map((e) => e.title),
        drafts: data.posts.filter((p) => !p.posted).map((p) => p.title),
        posts: posted.map((p) => p.title),
        connections,
        comments,
        streaks: [],
      },
    }).then((text) => {
      if (active && text) {
        setSummary(text);
        setAi(true);
      }
    });
    return () => {
      active = false;
    };
  }, [data.claudeKey, data.claudeModel, start]);
  const recommendation =
    tasks.length < 3
      ? "Choose three high-impact outcomes before Monday and protect time for the first one."
      : posted.length === 0
        ? "Carry your build momentum into one honest LinkedIn post next week."
        : "Keep the same rhythm, but leave one open block for the unexpected.";
  return (
    <>
      <PageHead
        eyebrow="Learn from the week"
        title="Weekly Review"
        desc={`Your signal, without the noise · Since ${dateLong(start)}`}
      />
      <div className="review-metrics">
        <Metric
          icon={I.CircleCheckBig}
          value={tasks.length}
          label="Tasks completed"
          tone="purple"
        />
        <Metric
          icon={I.FilePlus2}
          value={created.length}
          label="Posts created"
          tone="blue"
        />
        <Metric
          icon={I.Send}
          value={posted.length}
          label="Posts published"
          tone="green"
        />
        <Metric
          icon={I.UserPlus}
          value={connections}
          label="Connections sent"
          tone="orange"
        />
        <Metric
          icon={I.MessageCircle}
          value={comments}
          label="Comments made"
          tone="purple"
        />
      </div>
      <div className="review-grid">
        <section className="review-summary card">
          <span className="review-icon">
            <I.Sparkles />
          </span>
          <small>WEEKLY SUMMARY {ai && "· CLAUDE"}</small>
          <h2>A clear look at your week.</h2>
          <p>{summary}</p>
          <div className="review-recommend">
            <I.Compass />
            <div>
              <b>Recommendation for next week</b>
              <span>{recommendation}</span>
            </div>
          </div>
        </section>
        <section className="best-day card">
          <CardTitle icon={I.Trophy} title="Most productive day" />
          <strong>
            {best
              ? new Date(best[0] + "T12:00").toLocaleDateString("en-US", {
                  weekday: "long",
                })
              : "No data yet"}
          </strong>
          <span>
            {best ? dateLong(best[0]) : "Complete something to begin"}
          </span>
          <div className="best-bars">
            {[...Array(7)].map((_, i) => {
              const d = new Date(start + "T12:00");
              d.setDate(d.getDate() + i);
              const k = d.toISOString().slice(0, 10),
                v = byDay[k] || 0;
              return (
                <div key={k}>
                  <i style={{ height: `${Math.max(8, v * 22)}px` }} />
                  <small>
                    {d.toLocaleDateString("en", { weekday: "narrow" })}
                  </small>
                </div>
              );
            })}
          </div>
        </section>
        <section className="reflection-history card">
          <CardTitle icon={I.BookOpenText} title="Daily reflections" />
          {data.reflections.length ? (
            data.reflections
              .slice()
              .reverse()
              .slice(0, 4)
              .map((r) => (
                <div key={r.id}>
                  <span>
                    {dateLong(r.date)}
                    {r.ai && <em>AI</em>}
                  </span>
                  <p>{r.summary}</p>
                </div>
              ))
          ) : (
            <Empty icon={I.NotebookPen} text="No reflections yet" />
          )}
        </section>
      </div>
    </>
  );
}
function Metric({ icon: Icon, value, label, tone }) {
  return (
    <div className="metric card">
      <span className={tone}>
        <Icon />
      </span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </div>
  );
}

function SettingsV12({ data, patch, reset }) {
  const initialClaude = loadClaudeSettings({
    apiKey: data.claudeKey,
    model: data.claudeModel,
    connected: data.claudeConnected,
  });
  const [name, setName] = useState(data.name),
    [key, setKey] = useState(""),
    [model, setModel] = useState(initialClaude.model),
    [saved, setSaved] = useState(Boolean(initialClaude.apiKey)),
    [connected, setConnected] = useState(
      Boolean(initialClaude.apiKey && initialClaude.connected),
    ),
    [testing, setTesting] = useState(false),
    [connectionMessage, setConnectionMessage] = useState("");
  const saveAISettings = () => {
    const current = loadClaudeSettings({
        apiKey: data.claudeKey,
        model: data.claudeModel,
      }),
      next = saveClaudeSettings({
        apiKey: key.trim() || current.apiKey,
        model: model.trim() || "claude-haiku-4-5",
        connected: key.trim() ? false : connected,
      });
    patch({
      claudeKey: next.apiKey,
      claudeModel: next.model,
      claudeConnected: next.connected,
    });
    setKey("");
    setSaved(Boolean(next.apiKey));
    setConnected(next.connected);
    setConnectionMessage("");
    toast("AI settings saved");
  };
  const testConnection = async () => {
    const current = loadClaudeSettings({
        apiKey: data.claudeKey,
        model: data.claudeModel,
      }),
      apiKey = key.trim() || current.apiKey,
      selectedModel = model.trim() || "claude-haiku-4-5";
    if (!apiKey) {
      setConnected(false);
      setConnectionMessage("Save a Claude API key first.");
      return;
    }
    setTesting(true);
    setConnectionMessage("");
    try {
      const result = await testClaudeConnection({
        apiKey,
        model: selectedModel,
      });
      setConnected(result.ok);
      setConnectionMessage(result.message);
      const savedSettings = saveClaudeSettings({
        apiKey,
        model: selectedModel,
        connected: result.ok,
      });
      patch({
        claudeKey: savedSettings.apiKey,
        claudeModel: savedSettings.model,
        claudeConnected: savedSettings.connected,
      });
      setSaved(true);
      setKey("");
    } catch (error) {
      console.error("Claude connection test error", error);
      setConnected(false);
      setConnectionMessage("Claude could not connect. Please try again.");
    } finally {
      setTesting(false);
    }
  };
  return (
    <>
      <PageHead
        eyebrow="Make it yours"
        title="Settings"
        desc="A few quiet controls for your personal workspace."
      />
      <div className="settings-wrap">
        <section className="settings-card card">
          <div className="settings-title">
            <span>
              <I.UserRound />
            </span>
            <div>
              <h3>Profile</h3>
              <p>Update how your name appears across the workspace.</p>
            </div>
          </div>
          <Field label="Display name">
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <button
            className="primary small"
            onClick={() => {
              patch({ name: name.trim() || "Yousuf" });
              toast("Profile updated");
            }}
          >
            Save changes
          </button>
        </section>
        <section className="settings-card card">
          <div className="settings-title">
            <span>
              <I.Bot />
            </span>
            <div>
              <h3>AI Settings</h3>
              <p>
                Optional Claude support for chat and weekly summaries. The key
                stays only in this browser.
              </p>
            </div>
            <span
              className={`ai-connection-status ${connected ? "connected" : ""}`}
            >
              <i /> {connected ? "Connected" : "Not connected"}
            </span>
          </div>
          <Field label="Claude API Key">
            <div className="key-field">
              <input
                type="password"
                autoComplete="off"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder={
                  saved ? "••••••••••••••••••••••••  Saved" : "sk-ant-…"
                }
              />
              {saved && <I.CheckCircle2 />}
            </div>
          </Field>
          <Field label="Claude Model">
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="claude-haiku-4-5"
            />
          </Field>
          <div className="key-actions">
            <button
              className="primary small"
              disabled={!key.trim() && !saved}
              onClick={saveAISettings}
            >
              {saved ? "Update settings" : "Save settings"}
            </button>
            {saved && (
              <button
                onClick={() => {
                  saveClaudeSettings({
                    apiKey: "",
                    model,
                    connected: false,
                  });
                  patch({ claudeKey: "", claudeConnected: false });
                  setSaved(false);
                  setConnected(false);
                  setConnectionMessage("");
                  toast("Claude key removed", "neutral");
                }}
              >
                Remove key
              </button>
            )}
          </div>
          <div className="connection-test-row">
            <button
              className="secondary"
              disabled={testing || (!saved && !key.trim())}
              onClick={testConnection}
            >
              {testing ? <I.LoaderCircle className="spin" /> : <I.PlugZap />}
              {testing ? "Testing…" : "Test Claude Connection"}
            </button>
            {connectionMessage && (
              <span className={connected ? "success" : "error"}>
                {connectionMessage}
              </span>
            )}
          </div>
          <div className="privacy-note">
            <I.LockKeyhole />
            <span>
              Only minimal daily activity is sent when you ask a question. API
              errors silently fall back to the built-in summary.
            </span>
          </div>
        </section>
        <section className="settings-card card">
          <div className="settings-title">
            <span>
              <I.Palette />
            </span>
            <div>
              <h3>Appearance</h3>
              <p>Choose the theme that helps you focus.</p>
            </div>
          </div>
          <div className="theme-choices">
            <button
              className={data.theme === "dark" ? "selected" : ""}
              onClick={() => patch({ theme: "dark" })}
            >
              <span className="theme-preview dark-preview">
                <i />
                <i />
                <i />
              </span>
              <b>
                <I.Moon />
                Dark
              </b>
            </button>
            <button
              className={data.theme === "light" ? "selected" : ""}
              onClick={() => patch({ theme: "light" })}
            >
              <span className="theme-preview light-preview">
                <i />
                <i />
                <i />
              </span>
              <b>
                <I.Sun />
                Light
              </b>
            </button>
          </div>
        </section>
        <section className="settings-card card danger-zone">
          <div className="settings-title">
            <span>
              <I.RotateCcw />
            </span>
            <div>
              <h3>Reset workspace</h3>
              <p>
                Restore the original demo tasks, posts, events and counters.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (confirm("Reset all workspace data? This cannot be undone.")) {
                reset();
                toast("Demo data restored");
              }
            }}
          >
            Reset demo data
          </button>
        </section>
      </div>
    </>
  );
}

function Settings({ data, patch, reset }) {
  const [name, setName] = useState(data.name),
    [key, setKey] = useState(""),
    [saved, setSaved] = useState(Boolean(data.apiKey));
  return (
    <>
      <PageHead
        eyebrow="Make it yours"
        title="Settings"
        desc="Tune your workspace to feel just right."
      />
      <div className="settings-wrap">
        <section className="settings-card card">
          <div className="settings-title">
            <span>
              <I.UserRound />
            </span>
            <div>
              <h3>Profile</h3>
              <p>Update how your name appears across the workspace.</p>
            </div>
          </div>
          <label className="field">
            <span>Display name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button
            className="primary small"
            onClick={() => patch({ name: name.trim() || "Founder" })}
          >
            Save changes
          </button>
        </section>
        <section className="settings-card card">
          <div className="settings-title">
            <span>
              <I.KeyRound />
            </span>
            <div>
              <h3>AI reflections</h3>
              <p>
                Optional. Your key is stored only in this browser and hidden
                after saving.
              </p>
            </div>
          </div>
          <label className="field">
            <span>OpenAI API key</span>
            <div className="key-field">
              <input
                type="password"
                autoComplete="off"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder={saved ? "••••••••••••••••••••••••  Saved" : "sk-…"}
              />
              {saved && <I.CheckCircle2 />}
            </div>
          </label>
          <div className="key-actions">
            <button
              className="primary small"
              disabled={!key.trim()}
              onClick={() => {
                patch({ apiKey: key.trim() });
                setKey("");
                setSaved(true);
              }}
            >
              {saved ? "Replace key" : "Save key"}
            </button>
            {saved && (
              <button
                onClick={() => {
                  patch({ apiKey: "" });
                  setSaved(false);
                }}
              >
                Remove
              </button>
            )}
          </div>
        </section>
        <section className="settings-card card">
          <div className="settings-title">
            <span>
              <I.Palette />
            </span>
            <div>
              <h3>Appearance</h3>
              <p>Choose the theme that helps you focus.</p>
            </div>
          </div>
          <div className="theme-choices">
            <button
              className={data.theme === "dark" ? "selected" : ""}
              onClick={() => patch({ theme: "dark" })}
            >
              <span className="theme-preview dark-preview">
                <i />
                <i />
                <i />
              </span>
              <b>
                <I.Moon />
                Dark
              </b>
            </button>
            <button
              className={data.theme === "light" ? "selected" : ""}
              onClick={() => patch({ theme: "light" })}
            >
              <span className="theme-preview light-preview">
                <i />
                <i />
                <i />
              </span>
              <b>
                <I.Sun />
                Light
              </b>
            </button>
          </div>
        </section>
        <section className="settings-card card danger-zone">
          <div className="settings-title">
            <span>
              <I.RotateCcw />
            </span>
            <div>
              <h3>Reset workspace</h3>
              <p>
                Restore the original demo tasks, posts, events and counters.
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              confirm("Reset all data to the demo workspace?") && reset()
            }
          >
            Reset demo data
          </button>
        </section>
      </div>
    </>
  );
}

function Modal({ type, item, data, setData, close }) {
  if (type === "chat")
    return <ChatModal data={data} setData={setData} close={close} />;
  if (type === "reflection")
    return (
      <div className="modal-backdrop">
        <div className="modal reflection-modal">
          <div className="modal-head">
            <div>
              <span>{item.ai ? "AI-ENHANCED" : "AUTOMATIC"} REFLECTION</span>
              <h2>Today, in perspective</h2>
            </div>
            <button onClick={close}>
              <I.X />
            </button>
          </div>
          <div className="reflection-content">
            <span>
              <I.Sunset />
            </span>
            <p>{item.summary}</p>
            <small>{dateLong(item.date)} · Saved to Weekly Review</small>
          </div>
          <div className="modal-foot">
            <span />
            <button className="primary" onClick={close}>
              Done
            </button>
          </div>
        </div>
      </div>
    );
  const isTask = type === "task",
    blank = isTask
      ? {
          title: "",
          description: "",
          folderId: data.folders[0]?.id,
          status: "Pending",
          due: iso(),
          priority: "Medium",
          createdAt: iso(),
        }
      : { title: "", date: iso(), time: "09:00", notes: "", type: "Meeting" },
    [form, setForm] = useState({ ...blank, ...item }),
    update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const save = (e) => {
    e.preventDefault();
    const key = isTask ? "tasks" : "events";
    setData((d) => ({
      ...d,
      [key]: item?.id
        ? d[key].map((x) => (x.id === item.id ? { ...form, id: item.id } : x))
        : [...d[key], { ...form, id: uid() }],
    }));
    toast(`${isTask ? "Task" : "Event"} ${item?.id ? "updated" : "created"}`);
    close();
  };
  const remove = () => {
    const key = isTask ? "tasks" : "events";
    if (!confirm(`Delete this ${isTask ? "task" : "event"}?`)) return;
    setData((d) => ({ ...d, [key]: d[key].filter((x) => x.id !== item.id) }));
    toast(`${isTask ? "Task" : "Event"} deleted`, "neutral");
    close();
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <form className="modal" onSubmit={save}>
        <div className="modal-head">
          <div>
            <span>
              {item?.id ? "EDIT" : "NEW"} {type.toUpperCase()}
            </span>
            <h2>
              {item?.id
                ? "Make an update"
                : isTask
                  ? "Add something worth doing"
                  : "Block time with intention"}
            </h2>
          </div>
          <button type="button" onClick={close}>
            <I.X />
          </button>
        </div>
        <div className="modal-body">
          {isTask ? (
            <>
              <Field label="Task title">
                <input
                  required
                  autoFocus
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                  placeholder="What needs to happen?"
                />
              </Field>
              <Field label="Description">
                <textarea
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Add a little context…"
                />
              </Field>
              <div className="form-grid">
                <Field label="Folder">
                  <select
                    value={form.folderId}
                    onChange={(e) => update("folderId", e.target.value)}
                  >
                    {data.folders.map((f) => (
                      <option value={f.id} key={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Status">
                  <select
                    value={form.status}
                    onChange={(e) => update("status", e.target.value)}
                  >
                    {["Pending", "In Progress", "Done"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Due date">
                  <input
                    type="date"
                    value={form.due}
                    onChange={(e) => update("due", e.target.value)}
                  />
                </Field>
                <Field label="Priority">
                  <select
                    value={form.priority}
                    onChange={(e) => update("priority", e.target.value)}
                  >
                    {["Low", "Medium", "High"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </>
          ) : (
            <>
              <Field label="Event title">
                <input
                  required
                  autoFocus
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                  placeholder="What’s happening?"
                />
              </Field>
              <div className="form-grid">
                <Field label="Date">
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => update("date", e.target.value)}
                  />
                </Field>
                <Field label="Time">
                  <input
                    type="time"
                    value={form.time}
                    onChange={(e) => update("time", e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Event type">
                <select
                  value={form.type}
                  onChange={(e) => update("type", e.target.value)}
                >
                  {Object.keys(typeColors).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="Notes">
                <textarea
                  value={form.notes}
                  onChange={(e) => update("notes", e.target.value)}
                  placeholder="Anything useful to remember…"
                />
              </Field>
            </>
          )}
        </div>
        <div className="modal-foot">
          {item?.id ? (
            <button type="button" className="delete" onClick={remove}>
              <I.Trash2 />
              Delete
            </button>
          ) : (
            <span />
          )}
          <div>
            <button type="button" className="secondary" onClick={close}>
              Cancel
            </button>
            <button className="primary">
              <I.Check />
              Save
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Empty({ icon: Icon, text }) {
  return (
    <div className="empty">
      <Icon />
      <b>{text}</b>
      <small>There’s room for the next meaningful thing.</small>
    </div>
  );
}
function ChatModal({ data, setData, close }) {
  const safeData = data && typeof data === "object" ? data : {},
    tasks = Array.isArray(safeData.tasks) ? safeData.tasks : [],
    events = Array.isArray(safeData.events) ? safeData.events : [],
    posts = Array.isArray(safeData.posts) ? safeData.posts : [],
    activity = Array.isArray(safeData.activity) ? safeData.activity : [],
    reflections = Array.isArray(safeData.reflections)
      ? safeData.reflections
      : [],
    chats = Array.isArray(safeData.aiChats) ? safeData.aiChats : [];
  const suggestions = [
      "What did I do today?",
      "Summarize my day.",
      "Biggest achievement?",
      "How productive was I?",
      "What should I focus on tomorrow?",
      "Give me feedback on today’s work.",
    ],
    saved = chats.filter((m) => m && m.date === iso()),
    [messages, setMessages] = useState(saved),
    [input, setInput] = useState(""),
    [thinking, setThinking] = useState(false),
    endRef = useRef();
  const context = useMemo(() => {
    const build = streak(
        activity.filter((a) => a?.kind === "build").map((a) => a.date),
      ),
      posting = streak(
        posts.filter((p) => p?.posted).map((p) => p.postedAt || p.date),
      ),
      commenting = streak(
        activity.filter((a) => a?.kind === "comments").map((a) => a.date),
      ),
      connectionsStreak = streak(
        activity.filter((a) => a?.kind === "connections").map((a) => a.date),
      );
    return {
      completedTasks: tasks
        .filter(
          (t) => t?.status === "Done" && (t.completedAt || t.due) === iso(),
        )
        .map((t) => t.title || "Untitled task"),
      events: events
        .filter((e) => e?.date === iso())
        .map((e) => e.title || "Untitled event"),
      drafts: posts
        .filter((p) => p && !p.posted)
        .map((p) => p.title || "Untitled draft"),
      posts: posts
        .filter((p) => p?.posted && (p.postedAt || p.date) === iso())
        .map((p) => p.title || "Untitled post"),
      connections: Number(safeData.connections) || 0,
      comments: Number(safeData.comments) || 0,
      streaks: [
        `Build ${build}`,
        `Posting ${posting}`,
        `Comments ${commenting}`,
        `Connections ${connectionsStreak}`,
      ],
    };
  }, [tasks, events, posts, activity, safeData.connections, safeData.comments]);
  useEffect(() => {
    try {
      if (endRef.current?.scrollIntoView)
        endRef.current.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      console.error("Chat scroll error", error);
    }
  }, [messages, thinking]);
  const send = async (text) => {
    const question = String(text || input || "").trim();
    if (!question || thinking) return;
    const user = { id: uid(), date: iso(), role: "user", text: question },
      currentMessages = Array.isArray(messages) ? messages : [],
      next = [...currentMessages, user];
    setMessages(next);
    setInput("");
    setThinking(true);
    try {
      const claudeSettings = loadClaudeSettings({
        apiKey: safeData.claudeKey,
        model: safeData.claudeModel,
        connected: safeData.claudeConnected,
      });
      console.log("Claude settings loaded:", {
        hasApiKey: Boolean(claudeSettings.apiKey),
        model: claudeSettings.model,
        connected: claudeSettings.connected,
      });
      const claudeAnswer = await askClaude({
          apiKey: claudeSettings.apiKey,
          model: claudeSettings.model,
          question,
          context,
        }),
        fallback = automaticAnswer(question, context),
        answer = claudeAnswer || fallback,
        notice = !claudeAnswer
          ? claudeSettings.apiKey
            ? `Claude is unavailable right now, so I used the built-in reflection instead.\n\n`
            : "Claude isn't connected, so I used the built-in reflection.\n\n"
          : "",
        assistant = {
          id: uid(),
          date: iso(),
          role: "assistant",
          text: `${notice}${answer}`,
        },
        complete = [...next, assistant];
      saveClaudeSettings({
        ...claudeSettings,
        connected: Boolean(claudeAnswer),
      });
      setMessages(complete);
      setData((current) => {
        const state = current && typeof current === "object" ? current : {},
          currentChats = Array.isArray(state.aiChats) ? state.aiChats : [],
          currentReflections = Array.isArray(state.reflections)
            ? state.reflections
            : [];
        return {
          ...state,
          claudeKey: claudeSettings.apiKey,
          claudeModel: claudeSettings.model,
          claudeConnected: Boolean(claudeAnswer),
          tasks: Array.isArray(state.tasks) ? state.tasks : [],
          events: Array.isArray(state.events) ? state.events : [],
          posts: Array.isArray(state.posts) ? state.posts : [],
          activity: Array.isArray(state.activity) ? state.activity : [],
          streaks: Array.isArray(state.streaks) ? state.streaks : [],
          aiChats: [
            ...currentChats.filter((m) => m?.date !== iso()),
            ...complete,
          ],
          reflections: [
            ...currentReflections.filter((r) => r?.date !== iso()),
            {
              id: `reflection-${iso()}`,
              date: iso(),
              summary: answer,
              ai: Boolean(claudeAnswer),
              createdAt: new Date().toISOString(),
            },
          ],
        };
      });
    } catch (error) {
      console.error("Ask AI send message error", error);
      const safeFallback = automaticAnswer(question, context),
        errorMessage = {
          id: uid(),
          date: iso(),
          role: "assistant",
          text: `I couldn’t reach Claude, but your dashboard is safe. Here’s the built-in reflection instead.\n\n${safeFallback}`,
        };
      setMessages([...next, errorMessage]);
    } finally {
      setThinking(false);
    }
  };
  return (
    <div className="chat-backdrop">
      <section className="chat-panel">
        <header className="chat-head">
          <div>
            <span className="ai-avatar">
              <I.Sparkles />
            </span>
            <div>
              <b>Founder Reflection</b>
              <small>
                <i /> Knows today’s activity
              </small>
            </div>
          </div>
          <button onClick={close}>
            <I.X />
          </button>
        </header>
        <div className="chat-context">
          <I.ShieldCheck />
          <span>
            Only today’s tasks, events, LinkedIn activity and streaks are used.
          </span>
        </div>
        <div className="chat-body">
          {(Array.isArray(messages) ? messages : []).length === 0 && (
            <div className="chat-welcome">
              <span>
                <I.MessageCircleMore />
              </span>
              <h2>How did today feel?</h2>
              <p>
                I already have the shape of your day. Ask for a reflection, a
                clear takeaway, or tomorrow’s focus.
              </p>
              <div>
                {suggestions.map((s) => (
                  <button key={s} onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {(Array.isArray(messages) ? messages : [])
            .filter((m) => m && typeof m === "object")
            .map((m) => (
              <div className={`chat-message ${m.role}`} key={m.id}>
                {m.role === "assistant" && (
                  <span>
                    <I.Sparkles />
                  </span>
                )}
                <p>{String(m.text || "")}</p>
              </div>
            ))}
          {thinking && (
            <div className="chat-message assistant">
              <span>
                <I.Sparkles />
              </span>
              <p className="typing">
                <i />
                <i />
                <i />
              </p>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="chat-input">
          <textarea
            rows="1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask about today…"
          />
          <button disabled={!input.trim() || thinking} onClick={() => send()}>
            <I.ArrowUp />
          </button>
        </div>
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
