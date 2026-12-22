import { TextSelection } from "@tiptap/pm/state";

export function suggestionTransaction(
  state,
  source,
  selection,
  mode,
  result,
  replace,
) {
  if (!state.doc.eq(source)) return null;
  const { from, to, empty } = selection;
  if (mode === "summarize" && empty) {
    const { paragraph } = state.schema.nodes;
    return state.tr.insert(
      source.content.size,
      paragraph.create(null, state.schema.text(result)),
    );
  }
  const start = replace ? from : to;
  const before = source.resolve(start).nodeBefore;
  const space = !replace && before?.isText && !/\s$/.test(before.text);
  const text = (space ? " " : "") + result;
  const tr = state.tr.insertText(text, start, replace ? to : start);
  return tr.setSelection(
    TextSelection.near(tr.doc.resolve(tr.mapping.map(to, 1))),
  );
}
