import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Prologue,
  Version1,
  Version2,
  Version3,
  Version4,
  Version5,
  Version6,
  LastChapter,
} from "@lyco-team/lilyco-ui/cowardly-witch";
import css from "@lyco-team/lilyco-ui/cowardly-witch.css?inline";
const chapters = [
  Prologue,
  Version1,
  Version2,
  Version3,
  Version4,
  Version5,
  Version6,
];
export default function ExactWitch({
  index,
  take,
  paused,
  next,
  skip,
}: {
  index: number;
  take: number;
  paused: boolean;
  next: () => void;
  skip: () => void;
}) {
  const [body, ready] = useState<HTMLElement>();
  const Chapter = chapters[index];
  return (
    <>
      <iframe
        title="魔女精确版舞台"
        className="absolute inset-0 border-0"
        style={{
          width: 1312,
          height: 768,
          transform: "scale(.625)",
          transformOrigin: "top left",
          maxWidth: "none",
        }}
        srcDoc="<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>"
        onLoad={(e) => ready(e.currentTarget.contentDocument?.body)}
      />
      {body &&
        createPortal(
          <>
            <style>{css}</style>
            <style>
              {
                "html,body{margin:0;overflow:hidden;background:white}.held *,.held *::before,.held *::after{animation-play-state:paused!important}"
              }
            </style>
            <div
              key={index + "-" + take}
              className={"cowardly-witch" + (paused ? " held" : "")}
            >
              {Chapter ? (
                <Chapter onChangeChapter={next} onSkipChapter={skip} />
              ) : (
                <LastChapter />
              )}
            </div>
          </>,
          body,
        )}
    </>
  );
}
