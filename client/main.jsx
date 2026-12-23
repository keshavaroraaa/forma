import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { Brand, Boundary, Toast } from "./shared";
import "@fontsource-variable/inter";
import "@fontsource-variable/newsreader/wght-italic.css";
import "./base.css";
const Landing = lazy(() => import("./Landing"));
const Workspace = lazy(() => import("./Workspace"));
function Missing() {
  return (
    <main className="center missing">
      <Brand />
      <em>404</em>
      <h1>Page not found</h1>
      <Link className="pill" to="/">Back home</Link>
    </main>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Boundary
      fallback={
        <main className="center">
          Unable to open Forma. <a href="/">Reload home</a>
        </main>
      }
    >
      <Suspense fallback={<div className="center">Opening Forma…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          {[
            "login",
            "register",
            "workspace",
            "mine",
            "shared",
            "profile",
            "document/:id",
          ].map((path) => (
            <Route key={path} path={path} element={<Workspace />} />
          ))}
          <Route path="*" element={<Missing />} />
        </Routes>
      </Suspense>
    </Boundary>
    <Toast />
  </BrowserRouter>,
);
