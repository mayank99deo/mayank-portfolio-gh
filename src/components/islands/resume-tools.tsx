"use client";
// Print and Copy on the resume's file bar. The buttons are server-rendered and hidden until the head script marks
// the page as having JS; this wires them and owns the status line that says what happened.
import { useEffect, useState } from "react";

const CLEAR_MS = 4000;

export function ResumeTools() {
  const [said, setSaid] = useState("");

  useEffect(() => {
    const print = document.querySelector<HTMLButtonElement>("[data-js-print]");
    const copy = document.querySelector<HTMLButtonElement>("[data-js-copy]");
    let timer = 0;
    const say = (text: string) => {
      setSaid(text);
      clearTimeout(timer);
      timer = window.setTimeout(() => setSaid(""), CLEAR_MS);
    };
    const onPrint = () => window.print();
    const onCopy = async () => {
      const raw = document.getElementById("resume-raw");
      if (!raw) return;
      try {
        await navigator.clipboard.writeText(raw.textContent ?? "");
        say("Copied");
      } catch {
        // no clipboard access: select the text so the keyboard shortcut copies it
        const range = document.createRange();
        range.selectNodeContents(raw);
        const sel = getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        say("Selected: copy it with your keyboard");
      }
    };
    print?.addEventListener("click", onPrint);
    copy?.addEventListener("click", onCopy);
    return () => {
      clearTimeout(timer);
      print?.removeEventListener("click", onPrint);
      copy?.removeEventListener("click", onCopy);
    };
  }, []);

  return (
    <span className="rs-status" role="status">
      {said}
    </span>
  );
}
