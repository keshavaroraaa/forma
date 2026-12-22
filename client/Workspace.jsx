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
        <nav>
          {[
            ["workspace", Clock3, "Recently edited"],
            ["mine", Files, "My documents"],
            ["shared", Users, "Shared with me"],
            ["profile", UserRound, "Profile & settings"],
          ].map(([url, Icon, name]) => (
            <NavLink key={url} to={"/" + url}>
              <Icon size={17} />
              {name}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => logout.mutate()}>
          <LogOut size={17} />
          Sign out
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
      <h1>{title}</h1>
      {register && (
        <label>
          Full name
          <input autoComplete="name" name="name" maxLength={70} required />
        </label>
      )}
      {user ? (
        <label>
          Current password
          <input
            autoComplete="current-password"
            type="password"
            required
            name="current"
          />
        </label>
      ) : (
        <label>
          Email address
          <input type="email" autoComplete="email" name="email" required />
        </label>
      )}
      <label>
        {user ? "New password" : "Password"}
        <input
          autoComplete={user || register ? "new-password" : "current-password"}
          type="password"
          name="password"
          placeholder="At least 8 characters"
          minLength={8}
          required
        />
      </label>
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
      <button disabled={mutation.isPending} className="pill w-full">
        {mutation.isPending
          ? "Please wait…"
          : user
            ? title
            : register
              ? "Create account"
              : "Sign in"}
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
      <h1>Profile & settings</h1>
      <h2>{user.name}</h2>
      <p>{user.email}</p>
      {form}
    </div>
  ) : (
    <main className="account">
      <div>
        <Brand />
        <img className="still" alt="" src="/fold.png" />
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
      <div className="row justify-between flex-wrap">
        <h1>
          {
            {
              "/workspace": "Recently edited",
              "/mine": "My documents",
              "/shared": "Shared with me",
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
      </div>
      {docs.isPending ? (
        "Loading documents…"
      ) : docs.error ? (
        <p role="alert">{docs.error.message}</p>
      ) : !filtered.length ? (
        <div className="empty">
          <Files size={36} />
          <h2>
            {search
              ? "No matches"
              : path === "/shared"
                ? "Nothing shared yet"
                : "Start with a blank page"}
          </h2>
          <p>
            {search
              ? "Try a different title."
              : path === "/shared"
                ? "Documents shared with your email will appear here."
                : "Choose New document to begin writing."}
          </p>
        </div>
      ) : (
        filtered.map((doc) => (
          <div className="entry" key={doc.id}>
            <Link to={"/document/" + doc.id}>
              <FileText size={20} />
              <strong>{doc.title}</strong>
            </Link>
            <span>{doc.role}</span>
            <time>{new Date(doc.updatedAt).toLocaleString()}</time>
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
