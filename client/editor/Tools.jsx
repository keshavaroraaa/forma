import { useEditorState } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Code,
  Table,
  Link,
  Minus,
  Undo2,
  Redo2,
  Heading1,
  Heading2,
  Pilcrow,
  Rows3,
  Columns3,
  Trash2,
} from "lucide-react";
import "./editor.css";
export function extensions(live) {
  return [
    StarterKit.configure({
      undoRedo: live ? false : {},
      link: { openOnClick: false, defaultProtocol: "https" },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit,
    ...(live ? [live] : []),
  ];
}
const actions = [
  ["Undo", Undo2, "undo"],
  ["Redo", Redo2, "redo"],
  ["Paragraph", Pilcrow, "setParagraph"],
  ["Heading 1", Heading1, "toggleHeading", { level: 1 }],
  ["Heading 2", Heading2, "toggleHeading", { level: 2 }],
  ["Bold", Bold, "toggleBold"],
  ["Italic", Italic, "toggleItalic"],
  ["Underline", Underline, "toggleUnderline"],
  ["Strike", Strikethrough, "toggleStrike"],
  ["Link", Link, "setLink"],
  ["Bullets", List, "toggleBulletList"],
  ["Numbering", ListOrdered, "toggleOrderedList"],
  ["Tasks", ListChecks, "toggleTaskList"],
  ["Quote", Quote, "toggleBlockquote"],
  ["Code block", Code, "toggleCodeBlock"],
  ["Divider", Minus, "setHorizontalRule"],
  ["Table", Table, "insertTable", { rows: 3, cols: 3 }],
  ["Add row", Rows3, "addRowAfter"],
  ["Add column", Columns3, "addColumnAfter"],
  ["Delete table", Trash2, "deleteTable"],
];
export function Tools({ editor, assist }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      table: e.isActive("table"),
      selected: !e.state.selection.empty,
      active: actions.map(([, , command, arg]) =>
        e.isActive(
          command.replace(/^(toggle|set)(.)/, (_, prefix, c) =>
            c.toLowerCase(),
          ),
          arg,
        ),
      ),
    }),
  });
  function run(command, arg) {
    const chain = editor.chain().focus();
    if (command === "setLink") {
      const href = prompt(
        "Enter a web address or clear to remove",
        editor.getAttributes("link").href || "https://",
      );
      if (href === null) return;
      chain.extendMarkRange("link");
      if (!href) return chain.unsetLink().run();
      try {
        if (!["https:", "http:"].includes(new URL(href).protocol))
          throw Error();
      } catch {
        return alert("Use a full http or https URL.");
      }
      arg = { href };
    }
    chain[command](arg).run();
  }
  return (
    <div className="tools">
      <div className="row">
        {actions
          .slice(0, state.table ? undefined : 17)
          .map(([name, Icon, command, arg], i) => (
            <button
              key={name}
              aria-label={name}
              title={name}
              aria-pressed={state.active[i]}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => run(command, arg)}
            >
              <Icon size={17} />
            </button>
          ))}
      </div>
      <button className="ai" onClick={assist}>
        {state.selected ? "Edit selection" : "Ask AI"}
      </button>
    </div>
  );
}
