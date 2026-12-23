import { lazy, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import {
  Clock3,
  Files,
  Users,
  UserRound,
  LogOut,
  Plus,
  FileText,
  PenLine,
  Trash2,
  Search,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { api } from "./api";
import { Brand, Dialog, notify } from "./shared";
import "./workspace.css";
const Document = lazy(() => import("./editor/Document"));
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 5000 } },
});
export default function Workspace() {
  return (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
}
function Page() {
  const { pathname } = useLocation(),
    { id } = useParams(),
    nav = useNavigate();
  const auth = ["/login", "/register"].includes(pathname);
  const session = useQuery({
    queryKey: ["me"],
    queryFn: () => api("/me"),
    enabled: !auth,
  });
  const logout = useMutation({
    mutationFn: () => api("/logout", "POST"),
    onSuccess: () => {
      client.clear();
      nav("/login");
    },
    onError: (e) => notify(e.message),
  });
  if (auth) return <Account key={pathname} route={pathname} />;
  if (session.isPending)
    return <div className="center">Opening workspace…</div>;
  if (session.error?.status === 401) return <Navigate replace to="/login" />;
  if (session.error)
    return (
      <div className="center">
        {session.error.message}
        <button onClick={() => session.refetch()}>Retry</button>
        <Brand />
      </div>
    );
  if (id) return <Document key={id} id={id} user={session.data} />;
  return (
    <main className="workspace">
      <aside>
        <Brand />
        <nav aria-label="Workspace">
          {[
            ["workspace", Clock3, "Recent"],
            ["mine", Files, "My docs"],
            ["shared", Users, "Shared"],
            ["profile", UserRound, "Settings"],
          ].map(([url, Icon, name]) => (
            <NavLink key={url} to={"/" + url}>
              <Icon size={17} />
              {name}
            </NavLink>
          ))}
        </nav>
        <Link
          className="identity row"
          to="/profile"
          aria-label={session.data.name + " profile"}
        >
          <span>{session.data.name[0]}</span>
          <div>
            <strong>{session.data.name}</strong>
            <small>{session.data.email}</small>
          </div>
        </Link>
        <button
          aria-label="Sign out"
          title="Sign out"
          onClick={() => logout.mutate()}
        >
          <LogOut size={17} />
        </button>
      </aside>
      <section>
        {pathname === "/profile" ? (
          <Account route="/password" user={session.data} />
        ) : (
          <Library key={pathname} path={pathname} />
        )}
      </section>
    </main>
  );
}
function Password({ current = false, newAccount = false, changing = false }) {
  const [visible, show] = useState(false);
  const id = current ? "current" : "password";
  const title = current
    ? "Current password"
    : changing
      ? "New password"
      : "Password";
  return (
    <div className="password">
      <label htmlFor={id}>{title}</label>
      <input
        id={id}
        name={id}
        type={visible ? "text" : "password"}
        autoComplete={
          current || !newAccount ? "current-password" : "new-password"
        }
        placeholder={
          newAccount ? "At least 8 characters" : "Enter your password"
        }
        minLength={8}
        required
      />
      <button
        type="button"
        aria-label={(visible ? "Hide " : "Show ") + title.toLowerCase()}
        onClick={() => show(!visible)}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
function Account({ route, user }) {
  const register = route === "/register",
    nav = useNavigate();
  const mutation = useMutation({
    mutationFn: (values) => api(route, "POST", values),
    onSuccess: (data) => {
      if (!user) client.clear();
      client.setQueryData(["me"], data);
      if (user) notify("Password changed");
      else nav("/workspace");
    },
  });
  const title = user
    ? "Change password"
    : register
      ? "Create your account"
      : "Welcome back";
  const form = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        mutation.mutate(Object.fromEntries(new FormData(form)), {
          onSuccess: () => form.reset(),
        });
      }}
    >
      <div>
        {user ? <h2>{title}</h2> : <h1>{title}</h1>}
        <p className="intro">
          {user
            ? "Changing your password signs you out on other devices."
            : register
              ? "Start a draft and invite someone to write with you."
              : "Sign in to pick up where you left off."}
        </p>
      </div>
      {register && (
        <label>
          Full name
          <input
            autoComplete="name"
            name="name"
            placeholder="Your name"
            maxLength={70}
            required
          />
        </label>
      )}
      {user ? (
        <Password current />
      ) : (
        <label>
          Email address
          <input
            type="email"
            autoComplete="email"
            name="email"
            placeholder="you@example.com"
            required
          />
        </label>
      )}
      <Password changing={!!user} newAccount={!!user || register} />
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
      <button disabled={mutation.isPending} className="pill w-full">
        {mutation.isPending
          ? "Please wait…"
          : user
            ? title
            : register
              ? "Create account"
              : "Sign in"}{" "}
        <ArrowRight size={17} />
      </button>
      {!user && (
        <p>
          {register ? "Already registered?" : "New to Forma?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Sign in" : "Get started"}
          </Link>
        </p>
      )}
    </form>
  );
  return user ? (
    <div className="profile">
      <h1>
        Profile <em>& settings</em>
      </h1>
      <div className="profileCard row">
        <span>{user.name[0]}</span>
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
      </div>
      {form}
    </div>
  ) : (
    <main className="account">
      <div>
        <Brand />
        <img className="still" alt="" src="/fold.png" />
        <div className="motto">
          Ideas take <em>Forma.</em>
        </div>
      </div>
      {form}
    </main>
  );
}
function Library({ path }) {
  const [search, set] = useState(""),
    [action, open] = useState(null);
  const nav = useNavigate(),
    cache = useQueryClient();
  const docs = useQuery({
    queryKey: ["documents"],
    queryFn: () => api("/documents"),
    staleTime: 0,
  });
  const mutation = useMutation({
    mutationFn: ({ id, method, title }) =>
      api("/documents" + (id ? "/" + id : ""), method, { title }),
    onSuccess: (data, { method }) => {
      cache.invalidateQueries({ queryKey: ["documents"] });
      open(null);
      if (method === "POST") nav("/document/" + data.id);
      else
        notify(method === "DELETE" ? "Document deleted" : "Document renamed");
    },
  });
  function dialog(method, doc = {}) {
    mutation.reset();
    open({ method, ...doc });
  }
  const filtered = docs.data?.filter(
    (d) =>
      (path === "/workspace" || (path === "/mine") === (d.role === "owner")) &&
      d.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <div className="row justify-between flex-wrap libraryHead">
        <h1>
          {
            {
              "/workspace": (
                <>
                  Recently <em>edited</em>
                </>
              ),
              "/mine": (
                <>
                  My <em>documents</em>
                </>
              ),
              "/shared": (
                <>
                  Shared <em>with me</em>
                </>
              ),
            }[path]
          }
        </h1>
        <button className="pill" onClick={() => dialog("POST")}>
          <Plus size={16} />
          New document
        </button>
      </div>
      <div className="search row">
        <Search size={19} />
        <input
          aria-label="Search documents"
          placeholder="Search documents"
          value={search}
          onChange={(e) => set(e.target.value)}
        />
        {filtered && (
          <small>
            {filtered.length} {filtered.length === 1 ? "document" : "documents"}
          </small>
        )}
      </div>
      {docs.isPending ? (
        "Loading documents…"
      ) : docs.error ? (
        <p role="alert">{docs.error.message}</p>
      ) : !filtered.length ? (
        <div className="empty">
          <svg
            className="sheets"
            aria-hidden="true"
            viewBox="0 0 220 140"
            fill="none"
          >
            {Array.from({ length: 13 }, (_, i) => (
              <rect
                key={i}
                x="79"
                y="16"
                width="74"
                height="102"
                rx="5"
                stroke={i === 12 ? "#ffb48e" : "#b95631"}
                fill={i === 12 ? "#ff884f" : "#26160f"}
                transform={`rotate(${i * 4 - 34} 110 114)`}
              />
            ))}
            <g transform="rotate(14 110 114)" stroke="#401d0c" strokeWidth="2">
              <path d="M92 34h21m-21 9h48m-48 7h48m-48 7h33" />
              <path d="M92 91h18m-9-9v18" />
            </g>
          </svg>
          <h2>
            {search
              ? "No matches"
              : path === "/shared"
                ? "Nothing shared yet"
                : "Your first document"}
          </h2>
          <p>
            {search
              ? "Try a different title."
              : path === "/shared"
                ? "Documents shared with your email will appear here."
                : "Create a document to start writing or invite someone to edit."}
          </p>
          {search ? (
            <button className="pill" onClick={() => set("")}>
              Clear search
            </button>
          ) : (
            path !== "/shared" && (
              <button className="pill" onClick={() => dialog("POST")}>
                Start writing <ArrowRight size={16} />
              </button>
            )
          )}
        </div>
      ) : (
        filtered.map((doc) => (
          <div className="entry" key={doc.id}>
            <Link to={"/document/" + doc.id}>
              <FileText size={20} />
              <strong>{doc.title}</strong>
            </Link>
            <span>{doc.role}</span>
            <time dateTime={doc.updatedAt}>
              {new Date(doc.updatedAt).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </time>
            {doc.role === "owner" && (
              <>
                <button
                  aria-label={"Rename " + doc.title}
                  onClick={() => dialog("PATCH", doc)}
                >
                  <PenLine size={17} />
                </button>
                <button
                  aria-label={"Delete " + doc.title}
                  onClick={() => dialog("DELETE", doc)}
                >
                  <Trash2 size={17} />
                </button>
              </>
            )}
          </div>
        ))
      )}
      {action && (
        <Dialog
          title={
            {
              POST: "New document",
              PATCH: "Rename document",
              DELETE: "Delete document?",
            }[action.method]
          }
          close={() => open(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate({
                ...action,
                title: new FormData(e.currentTarget).get("title"),
              });
            }}
          >
            {action.method === "DELETE" ? (
              <p>
                “{action.title}” and its contents will be permanently deleted
                for everyone.
              </p>
            ) : (
              <label>
                Title
                <input
                  name="title"
                  required
                  autoFocus
                  maxLength={120}
                  defaultValue={action.title || "Untitled"}
                  onFocus={(e) => e.target.select()}
                />
              </label>
            )}
            {mutation.error && <p role="alert">{mutation.error.message}</p>}
            <div className="row">
              <button className="pill" disabled={mutation.isPending}>
                {
                  { POST: "Create", PATCH: "Rename", DELETE: "Delete" }[
                    action.method
                  ]
                }
              </button>
              <button type="button" onClick={() => open(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
