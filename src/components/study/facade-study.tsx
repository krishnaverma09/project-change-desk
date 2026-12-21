"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { mountFacade } from "./facade-scene";

export function FacadeStudy() {
  const [revised, setRevised] = useState(true);
  const [mode, setMode] = useState<"still" | "loading" | "interactive" | "unavailable">("still");
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof mountFacade>>(null);
  const current = useRef(true);
  const loadId = useRef(0);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      loadId.current++;
      scene.current?.dispose();
      scene.current = null;
    };
    const onPreference = () => {
      if (!preference.matches) return;
      stop();
      setMode("still");
    };
    preference.addEventListener("change", onPreference);
    return () => {
      stop();
      preference.removeEventListener("change", onPreference);
    };
  }, []);

  async function openScene() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !host.current) return;
    if (scene.current) {
      scene.current.dispose();
      scene.current = null;
      setMode("still");
      return;
    }
    const request = ++loadId.current;
    setMode("loading");
    try {
      const { mountFacade } = await import("./facade-scene");
      if (request !== loadId.current || !host.current) return;
      scene.current = mountFacade(host.current, current.current);
      setMode(scene.current ? "interactive" : "unavailable");
    } catch {
      if (request === loadId.current) setMode("unavailable");
    }
  }

  function select(next: boolean) {
    current.current = next;
    setRevised(next);
    scene.current?.update(next);
  }

  return (
    <figure className="facade-study" data-version={revised ? "revised" : "original"} aria-labelledby="study-label">
      <div className="study-header">
        <p id="study-label" className="technical">Cedar Heights / Facade study</p>
        <span className="technical">Synthetic example</span>
      </div>
      <div className="study-viewport" aria-hidden="true">
        <div className="study-canvas" ref={host} />
        <Image
          className="study-still" src={revised ? "/study/revised.webp" : "/study/original.webp"}
          alt="" fill sizes="(max-width: 700px) 94vw, 49vw" preload={revised}
        />
      </div>
      <figcaption className="study-caption">
        <div role="group" aria-label="Facade revision">
          <button type="button" aria-pressed={!revised} onClick={() => select(false)}>01 / Original</button>
          <button type="button" aria-pressed={revised} onClick={() => select(true)}>02 / Revised</button>
        </div>
        <p aria-live="polite"><span className="swatch" /> {revised ? "Terracotta facade" : "Limestone facade"}</p>
        {mode === "unavailable" ? <p role="status">3D unavailable</p> : (
          <button type="button" className="study-mode" disabled={mode === "loading"} aria-pressed={mode === "interactive"} onClick={openScene}>
            {mode === "interactive" ? "Close 3D" : mode === "loading" ? "Loading 3D…" : "Explore in 3D"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
