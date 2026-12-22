import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { DoubleSide } from "three";
import { useMemo, useRef, useEffect, useState } from "react";
import { fold } from "./fold";
function Pages({ pointer }) {
  const mesh = useRef();
  const geometry = useMemo(
    () => (innerWidth < 760 ? fold(19, 150) : fold()),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime,
      k = Math.min(0.1, dt * 4);
    const r = mesh.current.rotation;
    r.y += (0.13 * Math.sin(0.51 * t) + pointer.x * 0.32 - r.y) * k;
    r.x += (pointer.y * 0.35 + 0.08 * Math.cos(0.44 * t) - r.x) * k;
    r.z += (0.065 * Math.sin(0.35 * t) - r.z) * k;
    camera.position.z += (6.5 + scrollY / innerHeight - camera.position.z) * k;
  });
  return (
    <mesh geometry={geometry} ref={mesh}>
      <meshStandardMaterial
        side={DoubleSide}
        metalness={0.89}
        roughness={0.22}
        vertexColors
      />
    </mesh>
  );
}
export default function Scene() {
  const host = useRef(),
    pointer = useRef({ x: 0, y: 0 });
  const [active, set] = useState(true),
    [lost, fail] = useState(false);
  useEffect(() => {
    function move(e) {
      pointer.current.x = e.clientX / innerWidth - 0.5;
      pointer.current.y = e.clientY / innerHeight - 0.5;
    }
    const observer = new IntersectionObserver(([entry]) =>
      set(entry.isIntersecting),
    );
    observer.observe(host.current);
    window.addEventListener("pointermove", move);
    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, []);
  return (
    <div ref={host} className="scene">
      {!lost && (
        <Canvas
          resize={{ offsetSize: true }}
          camera={{ position: [0, 0, 6.5], fov: 36 }}
          dpr={[1, innerWidth < 760 ? 1 : 1.5]}
          frameloop={active ? "always" : "never"}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener(
              "webglcontextlost",
              () => fail(true),
              { once: true },
            );
          }}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[3, 4, 4]} intensity={1} />
          <Environment resolution={128} frames={1}>
            {[
              [0, 4, 1, 12, 3, 6],
              [-4, 1, 1, 2, 9, 8],
              [3, -3, 2, 8, 1, 5],
              [1, 0, -4, 3, 10, 6],
              [4, 1, -1, 1, 8, 10],
              [-2, -4, -2, 6, 2, 3],
            ].map(([x, y, z, w, h, i], n) => (
              <Lightformer
                key={n}
                position={[x, y, z]}
                scale={[w, h, 1]}
                intensity={i * 0.48}
                color={n === 2 ? "#72aaff" : "white"}
                onUpdate={(m) => m.lookAt(0, 0, 0)}
              />
            ))}
          </Environment>
          <Pages pointer={pointer.current} />
        </Canvas>
      )}
    </div>
  );
}
