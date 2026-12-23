import { useEffect, useState, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LiveblocksProvider,
  RoomProvider,
  useStatus,
  useSyncStatus,
  useOthers,
  useSelf,
  useErrorListener,
  useBroadcastEvent,
  useEventListener,
} from "@liveblocks/react";
import {
  useIsEditorReady,
  useLiveblocksExtension,
} from "@liveblocks/react-tiptap";
import "@liveblocks/react-tiptap/styles.css";
import { useEditor, EditorContent } from "@tiptap/react";
import { ArrowLeft } from "lucide-react";
import { api } from "../api";
import { Boundary, Dialog, notify } from "../shared";
import { extensions, Tools } from "./Tools";
import Assistant from "./Assistant";

export default function Document({ id, user }) {
  const path = "/documents/" + id;
  const query = useQuery({
    queryKey: [path],
    queryFn: () => api(path),
    staleTime: 0,
  });
  const doc = query.data;
  const auth = useMemo(
    () => async (room) => api(path + "/authorize", "POST", { room }),
    [path],
  );
  if (query.isPending) return <div className="center">Opening document…</div>;
  const fallback = (
    <div className="center">
      {query.error?.message || "Unable to connect to the editor."}
      <Link to="/workspace">Return to workspace</Link>
    </div>
  );
  if (!doc || [401, 403, 404].includes(query.error?.status)) return fallback;
  return (
    <Boundary fallback={fallback}>
      <LiveblocksProvider
        key={doc.room}
        authEndpoint={auth}
        preventUnsavedChanges
      >
        <RoomProvider id={doc.room}>
          <Editor doc={doc} path={path} user={user} />
        </RoomProvider>
      </LiveblocksProvider>
    </Boundary>
  );
}
function Editor({ doc, path, user }) {
  const status = useStatus(),
    sync = useSyncStatus(),
    others = useOthers(),
    self = useSelf();
  const live = useLiveblocksExtension({
    collaborationMode: "yjs",
    comments: false,
    mentions: false,
    ai: false,
  });
  const ready = useIsEditorReady(),
    owner = doc.role === "owner",
    editable = doc.role !== "viewer";
  const [modal, open] = useState(""),
    [issue, report] = useState("");
  const cache = useQueryClient();
  const broadcast = useBroadcastEvent();
  const wasConnected = useRef(false);
  // Events only invalidate metadata. The API remains authoritative for titles.
  useEventListener(({ event }) => {
    if (event?.type === "title-changed") {
      cache.invalidateQueries({ queryKey: [path] });
      cache.invalidateQueries({ queryKey: ["documents"] });
    }
  });
  const timer = useRef(null);
  function touch() {
    api(path + "/touch", "POST").catch(() =>
      notify("Could not update the recent list."),
    );
    timer.current = null;
  }
  const editor = useEditor({
    extensions: extensions(live),
    editable: false,
    onUpdate: ({ transaction }) => {
      if (editable && !transaction.getMeta("y-sync$") && !timer.current)
        timer.current = setTimeout(touch, 2500);
    },
  });
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        touch();
      }
    },
    [],
  );
  useEffect(() => {
    editor?.setEditable(ready && editable && status === "connected", false);
  }, [ready, editable, status, editor]);
  useErrorListener(() => {
    report("Connection interrupted. Checking access…");
    cache.invalidateQueries({ queryKey: [path] });
  });
  useEffect(() => {
    if (status === "connected") {
      if (wasConnected.current) cache.invalidateQueries({ queryKey: [path] });
      wasConnected.current = true;
      report("");
      return;
    }
    const handle = setTimeout(() => {
      report("Unable to connect. Check access and Liveblocks settings.");
      cache.invalidateQueries({ queryKey: [path] });
    }, 7000);
    return () => clearTimeout(handle);
  }, [status, path, cache]);
  function update(data) {
    cache.setQueryData([path], data);
    cache.invalidateQueries({ queryKey: ["documents"] });
  }
  const rename = useMutation({
    mutationFn: (title) => api(path, "PATCH", { title }),
    onSuccess: (data) => {
      update(data);
      broadcast({ type: "title-changed" });
    },
    onError: (e) => notify(e.message),
  });
  const close = () => open("");
  return (
    <main className="studio">
      <div className="bar">
        <Link
          className="row"
          to="/workspace"
          onClick={(e) => {
            if (
              sync === "synchronizing" &&
              !confirm(
                "Changes are still syncing. Leave and risk losing recent edits?",
              )
            )
              e.preventDefault();
          }}
        >
          <img alt="" width="25" src="/mark.svg" />
          <ArrowLeft size={16} />
          Workspace
        </Link>
        <small role="status" data-connected={status === "connected" && ready}>
          {status} ·{" "}
          {status === "connected" && ready
            ? sync === "synchronized"
              ? "Synced"
              : "Syncing…"
            : "Waiting for sync"}{" "}
          · {doc.role}
        </small>
        <div className="flex flex-wrap">
          {[self, ...others].filter(Boolean).map((person) => (
            <span
              key={person.connectionId}
              className="avatar"
              title={person.info?.name}
              style={{ background: person.info?.color, color: "white" }}
            >
              {person.info?.name?.slice(0, 1)}
            </span>
          ))}
        </div>
        {owner && (
          <button
            className="pill"
            disabled={sync === "synchronizing"}
            onClick={() => open("share")}
          >
            Share
          </button>
        )}
      </div>
      {issue && (
        <p role="alert" className="p-4 text-center">
          {issue}{" "}
          <button className="inline" onClick={() => location.reload()}>
            Reconnect
          </button>
        </p>
      )}
      {editor && editable && ready && status === "connected" && (
        <Tools editor={editor} assist={() => open("ai")} />
      )}
      <div className="paper">
        <input
          className="w-full !border-0 !p-0 !text-3xl !font-semibold tracking-tight"
          aria-label="Document title"
          key={doc.title + rename.failureCount}
          defaultValue={doc.title}
          readOnly={!owner || rename.isPending}
          maxLength={120}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={(e) => {
            const title = e.target.value.trim();
            e.target.value = title || doc.title;
            if (title && title !== doc.title) rename.mutate(title);
          }}
        />
        {!ready && <p>Connecting to the shared document…</p>}
        <EditorContent className="mt-6" editor={editor} />
      </div>
      {modal === "ai" && (
        <Assistant editor={editor} path={path} close={close} />
      )}
      {modal === "share" && (
        <Share
          doc={doc}
          user={user}
          path={path}
          update={update}
          close={close}
        />
      )}
    </main>
  );
}
function Share({ doc, user, path, update, close }) {
  const mutation = useMutation({
    mutationFn: (body) => api(path + "/members", "PUT", body),
    onSuccess: (data) => {
      update(data);
      notify("Access updated");
    },
  });
  return (
    <Dialog title="Share document" close={close}>
      <p className="text-sm">
        Invite a registered user. Role changes and removals reconnect the room.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          mutation.mutate(Object.fromEntries(new FormData(form)), {
            onSuccess: () => form.reset(),
          });
        }}
      >
        <label>
          Email address
          <input type="email" name="email" required />
        </label>
        <div className="row">
          <select name="role" aria-label="Permission">
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
          </select>
          <button disabled={mutation.isPending} className="pill">
            Share
          </button>
        </div>
      </form>
      <p>{user.name} · Owner</p>
      {doc.members.map((member) => (
        <div className="row justify-between" key={member.id}>
          <span className="break-all text-sm">
            {member.name}
            <br />
            {member.email}
          </span>
          <select
            aria-label={"Permission for " + member.email}
            disabled={mutation.isPending}
            value={member.role}
            onChange={(e) =>
              mutation.mutate({ email: member.email, role: e.target.value })
            }
          >
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
            <option value="remove">Remove</option>
          </select>
        </div>
      ))}
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
    </Dialog>
  );
}
