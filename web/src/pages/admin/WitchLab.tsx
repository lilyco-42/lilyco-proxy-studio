import {
  lazy,
  Suspense,
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
} from "react";
import {
  MagicBoxStage,
  RadialOrbStage,
  LightBeamStage,
} from "@lyco-team/lilyco-ui";
import "@lyco-team/lilyco-ui/styles.css";
import { Emblem } from "./AdminLabs";
import "./witch.css";
const ExactWitch = lazy(() => import("./ExactWitch"));
const preciseNames = [
  "序幕",
  "星环旋转",
  "月光折射",
  "魔盒初启",
  "四象碰撞",
  "跃动色彩",
  "分屏快门",
  "终章",
];
const originalNames = ["魔盒初启", "星环旋转", "月光折射", "星夜落幕"];
const btn =
  "rounded-xl border border-white/15 px-3 py-2 text-sm hover:bg-white/10";
export default function WitchLab() {
  const frame = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLDivElement>(null);
  const [exact, mode] = useState(true);
  const names = exact ? preciseNames : originalNames;
  const [stage, set] = useState(2),
    [take, replay] = useState(0),
    [paused, pause] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [full, expand] = useState(false),
    [loop, repeat] = useState(false);
  const [single, hold] = useState(true);
  useLayoutEffect(() => {
    const el = frame.current!;
    const resize = () =>
      el.style.setProperty(
        "--scale",
        String(Math.min(el.clientWidth / 820, el.clientHeight / 480)),
      );
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const sync = () => expand(document.fullscreenElement === player.current);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  function play(n: number) {
    set(n);
    replay((t) => t + 1);
    pause(false);
  }
  function next() {
    if (exact && single) {
      replay((t) => t + 1);
      return;
    }
    if (exact && stage === 6 && loop) {
      set(0);
      return;
    }
    set(stage + 1);
  }
  const face = (
    <div style={{ width: 146, height: 132 }}>
      <Emblem />
    </div>
  );
  return (
    <div className="space-y-4">
      <a href="#/admin/labs" className="text-sm text-[#a0e7ce]">
        ← 灰度测试中心
      </a>
      <div
        ref={player}
        className={
          (full
            ? "fixed inset-0 z-[90] flex flex-col overflow-auto "
            : "rounded-2xl ") +
          "overflow-hidden border border-white/10 bg-[#19171f] text-white"
        }
      >
        <div
          ref={frame}
          data-paused={paused}
          className={
            "witch-frame relative overflow-hidden bg-[#291f41] " +
            (full ? "min-h-44 flex-1" : "aspect-[820/480]")
          }
        >
          {exact ? (
            <div className="witch-canvas">
              <Suspense fallback={<p role="status">正在加载精确版…</p>}>
                <ExactWitch
                  index={stage}
                  take={take}
                  paused={paused}
                  next={next}
                  skip={() => play(7)}
                />
              </Suspense>
            </div>
          ) : (
            <div key={stage + "-" + take} className="witch-canvas" aria-hidden>
              {stage === 0 ? (
                <MagicBoxStage
                  boxColor="#e87b61"
                  backgroundColor="#433061"
                  title="MOON MAIL"
                  subtitle="LILYCO  /  01"
                  onComplete={next}
                >
                  {face}
                </MagicBoxStage>
              ) : stage === 1 ? (
                <RadialOrbStage
                  orbColor="#9371cc"
                  canvasColor="#ffedcc"
                  kineticWord="MOONLILY"
                  onComplete={next}
                >
                  {face}
                </RadialOrbStage>
              ) : stage === 2 ? (
                <LightBeamStage
                  title="夜航"
                  stage2Title="MOONLILY"
                  subtitle="LILYCO  /  03"
                  beamColor="#9ae0ca"
                  backgroundColor="#322451"
                  onComplete={next}
                >
                  {face}
                </LightBeamStage>
              ) : (
                <div
                  className="witch-end"
                  key={String(loop)}
                  onAnimationEnd={(e) => {
                    if (e.target === e.currentTarget && loop) play(0);
                  }}
                >
                  <div style={{ width: 262, height: 236 }}>
                    <Emblem />
                  </div>
                  <strong className="text-5xl tracking-widest">月夜来信</strong>
                  <span className="mt-4 tracking-[0.5em]">LILYCO UI</span>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2 items-center">
            {["精确版", "简化版"].map((label, i) => (
              <button
                key={label}
                aria-pressed={exact === (i === 0)}
                className={
                  btn +
                  (exact === (i === 0)
                    ? " bg-[#a0e7ce] text-[#142920] hover:text-white"
                    : "")
                }
                onClick={() => {
                  mode(i === 0);
                  hold(true);
                  repeat(false);
                  play(2);
                }}
              >
                {label}
              </button>
            ))}
            {exact && (
              <button
                className={btn}
                aria-pressed={single}
                onClick={() => {
                  hold(!single);
                  repeat(false);
                  if (stage === 7) play(2);
                }}
              >
                {single ? "单段循环 · 切换连播" : "章节连播 · 切换单段"}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <strong className="mr-auto text-sm" aria-live="polite">
              0{stage + 1} / 0{names.length} · {names[stage]}
            </strong>
            <button className={btn} onClick={() => pause(!paused)}>
              {paused ? "继续播放" : "暂停"}
            </button>
            <button
              className={btn}
              onClick={() => {
                hold(false);
                play(0);
              }}
            >
              从头重播
            </button>
            <button
              className={btn}
              aria-pressed={loop}
              onClick={() => {
                hold(false);
                repeat(!loop);
                if (exact && stage === 7) play(0);
              }}
            >
              {exact
                ? loop
                  ? "关闭全片循环"
                  : "全片循环"
                : loop
                  ? "关闭循环"
                  : "循环播放"}
            </button>
            <button
              className={btn}
              onClick={async () => {
                if (full) {
                  if (document.fullscreenElement)
                    await document.exitFullscreen();
                  expand(false);
                } else {
                  try {
                    await player.current!.requestFullscreen();
                  } catch {
                    expand(true);
                  }
                }
              }}
            >
              {full ? "退出全屏" : "全屏"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {names.map((n, i) => (
              <button
                key={n}
                aria-pressed={stage === i}
                className={
                  btn +
                  (stage === i
                    ? " bg-[#f7d695] text-[#311f52] hover:text-white"
                    : "")
                }
                onClick={() => {
                  if (exact && i === 7) {
                    hold(false);
                    repeat(false);
                  }
                  play(i);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="text-sm text-slate-400">
        含快速转场和闪光。点击章节可从该段重播，按 Esc 退出全屏。
      </p>
    </div>
  );
}
