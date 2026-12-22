import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
gsap.registerPlugin(ScrollTrigger);
export function motion() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const lenis = new Lenis({
    autoRaf: true,
    anchors: true,
    prevent: (el) => el.closest?.(".paper"),
  });
  lenis.on("scroll", ScrollTrigger.update);
  const action = document.querySelector(".pitch .blue");
  function attract(event) {
    const bounds = action.getBoundingClientRect();
    action.style.translate =
      event.pointerType === "mouse"
        ? (event.clientX - bounds.left - bounds.width / 2) * 0.065 +
          "px " +
          (event.clientY - bounds.top - bounds.height / 2) * 0.12 +
          "px"
        : "";
  }
  function reset() {
    action.style.translate = "";
  }
  action.addEventListener("pointermove", attract);
  action.addEventListener("pointerleave", reset);
  const context = gsap.context(() => {
    gsap.from(".pitch>*", {
      y: 24,
      opacity: 0,
      duration: 0.75,
      stagger: 0.09,
      ease: "power3.out",
    });
    gsap.to(".art", {
      yPercent: innerWidth < 760 ? 4 : 12,
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
    gsap.from(".show", {
      rotateX: 9,
      y: 65,
      scale: 0.94,
      scrollTrigger: {
        trigger: ".show",
        start: "top bottom",
        end: "center center",
        scrub: true,
      },
    });
    gsap.utils.toArray(".story h2").forEach((el) =>
      gsap.from(el, {
        y: 32,
        opacity: 0,
        duration: 0.75,
        scrollTrigger: { trigger: el, start: "top 94%" },
      }),
    );
  });
  return () => {
    action.removeEventListener("pointermove", attract);
    action.removeEventListener("pointerleave", reset);
    context.revert();
    lenis.destroy();
  };
}
