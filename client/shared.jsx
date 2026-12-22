import { Component, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/mark.svg" alt="" />
      Forma
    </Link>
  );
}
export class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
export function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close} data-lenis-prevent>
      <div className="row justify-between">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function notify(message) {
  window.dispatchEvent(new CustomEvent("notice", { detail: message }));
}
export function Toast() {
  const [message, set] = useState("");
  useEffect(() => {
    let timer;
    function show(event) {
      clearTimeout(timer);
      set(event.detail);
      timer = setTimeout(() => set(""), 4000);
    }
    window.addEventListener("notice", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("notice", show);
    };
  }, []);
  return (
    message && (
      <div className="toast" role="status">
        {message}
      </div>
    )
  );
}
