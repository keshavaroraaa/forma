import { useState, useRef, useEffect } from "react";
import { Dialog } from "../shared";
import { api } from "../api";
import { suggestionTransaction } from "./suggestion.js";
export default function Assistant({ editor, path, close }) {
  const [{ doc, selection }] = useState(() => editor.state);
  const { from, to, empty } = selection;
  const [mode, choose] = useState(empty ? "write" : "rewrite"),
    [tone, style] = useState("improved"),
    [prompt, set] = useState(""),
    [result, preview] = useState(""),
    [busy, wait] = useState(false),
    [error, report] = useState(""),
    [copied, copy] = useState(false);
  const controller = useRef(true);
  useEffect(
    () => () => {
      controller.current = false;
    },
    [],
  );
  const text =
    mode === "write"
      ? prompt
      : empty
        ? doc.textBetween(0, doc.content.size, "\n")
        : doc.textBetween(from, to, "\n");
  async function generate(e) {
    e.preventDefault();
    wait(true);
    report("");
    try {
      const response = await api(path + "/ai", "POST", { mode, text, tone });
      if (controller.current) preview(response.text);
    } catch (err) {
      report(err.message);
    } finally {
      wait(false);
    }
  }
  function apply(replace) {
    const tr =
      !editor.isDestroyed &&
      editor.isEditable &&
      suggestionTransaction(
        editor.state,
        doc,
        selection,
        mode,
        result,
        replace,
      );
    if (!tr)
      return report(
        "The document changed. Close this preview and select the passage again.",
      );
    editor.view.dispatch(tr.scrollIntoView());
    close();
    editor.commands.focus();
  }
  return (
    <Dialog title="Writing assistant" close={close}>
      {result ? (
        <>
          <div className="whitespace-pre-wrap max-h-[45vh] overflow-auto">
            {result}
          </div>
          <div className="row flex-wrap">
            <button
              className="pill"
              onClick={() => apply(mode === "rewrite" || mode === "grammar")}
            >
              {["grammar", "rewrite"].includes(mode)
                ? "Accept & replace"
                : "Insert"}
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(result);
                  copy(true);
                } catch {
                  report("Select and copy the preview manually.");
                }
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
            <button onClick={close}>Cancel</button>
          </div>
        </>
      ) : (
        <form onSubmit={generate}>
          <label>
            Action{" "}
            <select
              disabled={busy}
              value={mode}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="write">Write</option>
              <option disabled={empty} value="rewrite">
                Rewrite
              </option>
              <option value="summarize">Summarize</option>
              <option disabled={empty} value="grammar">
                Fix grammar
              </option>
            </select>
          </label>
          {mode === "rewrite" && (
            <label>
              Style{" "}
              <select
                value={tone}
                onChange={(e) => style(e.target.value)}
                disabled={busy}
              >
                {["improved", "professional", "concise", "simple"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          )}
          {mode === "write" ? (
            <label>
              What should we draft?
              <textarea
                disabled={busy}
                required
                maxLength={2000}
                value={prompt}
                onChange={(e) => set(e.target.value)}
              />
            </label>
          ) : (
            <p>
              {empty ? "Whole document" : "Selected passage"} · {text.length} /
              12,000 characters
            </p>
          )}
          <small>
            {empty ? "Select text first for rewriting or grammar fixes. " : ""}
            This {mode === "write" ? "prompt" : "text"} will be sent to Groq.
          </small>
          <button
            className="pill"
            disabled={busy || !text.trim() || text.length > 12000}
          >
            {busy ? "Writing…" : "Generate preview"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </Dialog>
  );
}
