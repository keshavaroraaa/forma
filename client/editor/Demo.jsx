import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Tools, extensions } from "./Tools";
import { Dialog } from "../shared";
import { Plus, MousePointer2 } from "lucide-react";
const sample =
  "<h1>Launch notes</h1><p>Our next collection explores the space between architecture and everyday objects.</p><h2>For the opening</h2><ul><li>Finalize the gallery layout</li><li>Send invitations to the design community</li></ul>";
export default function Demo() {
  const [panel, open] = useState(""),
    [fresh, set] = useState(false),
    [role, change] = useState("Editor");
  const editor = useEditor({ extensions: extensions(), content: sample });
  if (!editor) return null;
  return (
    <>
      <div className="bar">
        <small>Interactive demo · Sample data</small>
        <button
          onClick={() => {
            editor.commands.setContent(fresh ? sample : "");
            set(!fresh);
            editor.commands.focus();
          }}
        >
          <Plus size={16} />
          {fresh ? "Reset" : "New"}
        </button>
        <span className="avatar">K</span>
        <button className="pill" onClick={() => open("Share")}>
          Share
        </button>
      </div>
      <Tools editor={editor} assist={() => open("AI preview")} />
      <div className="relative">
        <EditorContent editor={editor} className="paper" />
        {!fresh && (
          <div className="cursor">
            <MousePointer2 size={20} fill="currentColor" />
            Keshav
          </div>
        )}
      </div>
      {panel && (
        <Dialog title={panel + " · Demo"} close={() => open("")}>
          {panel === "Share" ? (
            <>
              <p>Sample collaborator · Changes stay in this demo.</p>
              <label>
                Keshav{" "}
                <select value={role} onChange={(e) => change(e.target.value)}>
                  <option>Editor</option>
                  <option>Viewer</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <small>Example suggestion · No request sent</small>
              <p>
                Join us on opening night for a guided tour of the collection.
              </p>
              <button
                className="pill"
                onClick={() => {
                  editor
                    .chain()
                    .focus("end")
                    .insertContent(
                      "<p>Join us on opening night for a guided tour of the collection.</p>",
                    )
                    .run();
                  open("");
                }}
              >
                Insert example
              </button>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
