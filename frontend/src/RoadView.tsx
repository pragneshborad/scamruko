import { useEffect, useRef, useState } from "react";
import type { Road } from "./road.js";
import { TOUR } from "./tour";
import type { Lang, Words } from "./words";

const asksForLess = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Old phones and data saver get a plain sky. The checker never waits for the 3D. */
function tooWeak(): boolean {
  const { connection, deviceMemory } = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return connection?.saveData === true || (deviceMemory ?? 4) < 2;
}

const limit = (x: number) => Math.min(1, Math.max(0, x));

/** Where the story stands: from 0 (not reached yet) to 4 (the gate). It rests a while at each board. */
function storyStop(story: HTMLElement): number {
  const { top, height } = story.getBoundingClientRect();
  if (top > 0) return limit(1 - top / innerHeight);
  const x = limit(-top / (height - innerHeight)) * 3.5;
  const board = Math.min(3, Math.floor(x));
  const move = limit((x - board - 0.42) / 0.58);
  return board >= 3 ? 4 : 1 + board + move * move * (3 - 2 * move);
}

interface Props {
  words: Words;
  lang: Lang;
  /** Which board to show, or -1 for none. */
  onBoard: (board: number) => void;
}

/** The 3D road behind the page. It follows the scroll, and rests when it cannot be seen. */
export function RoadView({ words, lang, onBoard }: Props) {
  const place = useRef<HTMLDivElement>(null);
  const road = useRef<Road | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (tooWeak()) return;
    let here = true;
    let cleanUp = () => {};
    const begin = async () => {
      const { createRoad } = await import("./road.js");
      if (!here || !place.current) return;
      const canvas = document.createElement("canvas");
      const made = createRoad(canvas, { still: asksForLess() });
      place.current.append(canvas);
      road.current = made;
      let width = innerWidth;
      const size = () => {
        // A phone's address bar changes only the height, and must not make the road jump.
        if (innerWidth === width && innerWidth < 900) return;
        width = innerWidth;
        made.resize(innerWidth, innerHeight);
      };
      made.resize(innerWidth, innerHeight);
      const seen = new Set<Element>();
      const run = () => made.run(seen.size > 0 && !document.hidden);
      const watch = new IntersectionObserver((all) => {
        for (const x of all) x.isIntersecting ? seen.add(x.target) : seen.delete(x.target);
        run();
      });
      document.querySelectorAll("[data-road]").forEach((x) => watch.observe(x));
      const point = (event: PointerEvent) =>
        made.point((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
      if (matchMedia("(pointer: fine)").matches) addEventListener("pointermove", point, { passive: true });
      addEventListener("resize", size);
      document.addEventListener("visibilitychange", run);
      cleanUp = () => {
        watch.disconnect();
        removeEventListener("pointermove", point);
        removeEventListener("resize", size);
        document.removeEventListener("visibilitychange", run);
        made.stop();
        canvas.remove();
        road.current = null;
      };
      setReady(true);
    };
    const wait = setTimeout(() => void begin().catch(() => {}), 300); // no 3D is not an error: the page works without it
    return () => {
      here = false;
      clearTimeout(wait);
      cleanUp();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const { stop, fear, hurry, money, caller } = TOUR[lang];
    void road.current?.words({ stop, fear, hurry, money, caller, lost: words.lost, call: words.call });
  }, [ready, lang, words]);

  useEffect(() => {
    const story = document.getElementById("trap");
    const lost = document.getElementById("lost");
    if (!story || !lost) return;
    let wasLost = false;
    const follow = () => {
      const isLost = lost.getBoundingClientRect().top < innerHeight;
      const at = storyStop(story);
      if (asksForLess()) road.current?.go(isLost ? 5 : 0);
      else road.current?.go(isLost ? 5 : at, isLost !== wasLost);
      wasLost = isLost;
      const near = Math.round(at);
      onBoard(Math.abs(at - near) < 0.3 ? near - 1 : -1);
    };
    follow();
    addEventListener("scroll", follow, { passive: true });
    return () => removeEventListener("scroll", follow);
  }, [ready, onBoard]);

  return <div className="road" ref={place} aria-hidden="true" />;
}
