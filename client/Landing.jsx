import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowDown,
  ArrowRight,
  Menu,
  X,
  CirclePlay,
  Pause,
  Play,
} from "lucide-react";
import { Boundary, Brand } from "./shared";
import { motion } from "./creative/motion";
import "./landing.css";
const Scene = lazy(() => import("./creative/Scene"));
const Demo = lazy(() => import("./editor/Demo"));
function canAnimate() {
  return (
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !!document.createElement("canvas").getContext("webgl2")
  );
}
function Start() {
  return (
    <Link className="pill" to="/register">
      Get started <ArrowUpRight size={17} />
    </Link>
  );
}
export default function Landing() {
  const [menu, toggle] = useState(false),
    [enabled] = useState(canAnimate),
    [moving, set] = useState(enabled),
    [demo, load] = useState(false);
  useEffect(motion, []);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          load(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px" },
    );
    observer.observe(document.querySelector(".show"));
    return () => observer.disconnect();
  }, []);
  return (
    <main className="landing">
      <section className="hero">
        <header>
          <Brand />
          <nav className={menu ? "open" : ""} onClick={() => toggle(false)}>
            <a href="#product">Product</a>
            <a href="#features">Features</a>
            <Link className="mobile" to="/login">
              Sign in
            </Link>
          </nav>
          <div className="row">
            <Link className="signin" to="/login">
              Sign in
            </Link>
            <Start />
            <button
              className="mobile"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </header>
        <div className="art" aria-hidden="true">
          {moving && (
            <Boundary fallback={null}>
              <Suspense fallback={null}>
                <Scene />
              </Suspense>
            </Boundary>
          )}
        </div>
        <div className="pitch">
          <div className="micro">
            <i /> Collaborative workspace
          </div>
          <h1>
            Ideas take
            <br />
            <em>
              Forma<span>.</span>
            </em>
          </h1>
          <p>
            Write together in real time. Shape every draft with AI, all in one
            shared workspace.
          </p>
          <div className="row">
            <Link to="/register" className="pill blue">
              Start writing <ArrowRight size={19} />
            </Link>
            <a className="tour" href="#product">
              <CirclePlay size={21} strokeWidth={1.4} /> Explore Forma
            </a>
          </div>
        </div>
        <div className="rail micro">
          <a href="#product">
            <ArrowDown size={16} />
            Scroll to explore
          </a>
          <div className="row">
            {enabled && (
              <button
                className="pause"
                onClick={() => set(!moving)}
                aria-label={moving ? "Pause sculpture" : "Play sculpture"}
              >
                {moving ? <Pause size={13} /> : <Play size={13} />}
              </button>
            )}
            Fig. 01 <b /> The Fold
          </div>
        </div>
      </section>
      <div className="story">
        <section id="product">
          <div className="micro">01 / Product tour</div>
          <h2>
            One page. <em>Many hands.</em>
          </h2>
          <div className="show">
            {demo && (
              <Suspense fallback="Opening demo…">
                <Demo />
              </Suspense>
            )}
          </div>
        </section>
        <section id="features">
          <div className="micro">02 / Features</div>
          <h2>
            From first thought
            <br /> to <em>final draft.</em>
          </h2>
          {[
            [
              "Write in sync",
              "See who’s here and follow each cursor as edits merge on the page.",
            ],
            [
              "Refine with AI",
              "Draft from a prompt, change the tone, fix grammar or pull out the key points. Review every suggestion before it goes in.",
            ],
            [
              "Share on your terms",
              "Invite a reader or an editor by email. Change their access whenever you need to.",
            ],
          ].map(([title, copy], i) => (
            <article key={title}>
              <small>0{i + 1}</small>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </section>
        <section className="end">
          <h2>
            Make it <em>yours.</em>
          </h2>
          <Start />
        </section>
      </div>
      <footer>
        <Brand />
        <a href="#product">Product</a>
        <a href="#features">Features</a>
        <Link to="/login">Sign in</Link>
        <small>© Forma 2027</small>
      </footer>
    </main>
  );
}
