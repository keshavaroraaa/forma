import { test } from "node:test";
import assert from "node:assert/strict";
import { Schema } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { suggestionTransaction } from "../client/editor/suggestion.js";
const schema = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    paragraph: { content: "text*" },
    text: {},
  },
});
const doc = schema.node("doc", null, [
  schema.node("paragraph", null, schema.text("First draft")),
]);
const selection = TextSelection.create(doc, 1, 6);
const state = EditorState.create({ doc, selection });
test("AI replacement uses plain text and keeps surrounding content", () => {
  const tr = suggestionTransaction(
    state,
    doc,
    selection,
    "rewrite",
    "<b>New</b>",
    true,
  );
  assert.equal(tr.doc.textContent, "<b>New</b> draft");
  assert.equal(tr.selection.empty, true);
  assert.equal(tr.selection.from, 11);
  assert.equal(state.doc.textContent, "First draft");
});
test("remote edits invalidate an older suggestion", () => {
  const changed = state.apply(state.tr.insertText("New ", 1));
  assert.equal(
    suggestionTransaction(changed, doc, selection, "grammar", "First", true),
    null,
  );
});
test("whole-document summary appends a paragraph", () => {
  const tr = suggestionTransaction(
    state,
    doc,
    TextSelection.create(doc, 2),
    "summarize",
    "Summary",
    false,
  );
  assert.equal(tr.doc.childCount, 2);
  assert.equal(tr.doc.lastChild.textContent, "Summary");
});
