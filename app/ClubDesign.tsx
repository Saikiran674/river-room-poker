import { Component, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Copy,
  MoreHorizontal,
  X,
  Volume2,
  VolumeX,
  BookOpen,
  History,
  LogOut,
  Settings2,
  UserRound,
} from "lucide-react";
import Online, { Full } from "./Online";
import { Account } from "./Account";
import { Experience } from "./Experience";
import { catalog } from "./night/catalog.mjs";
import "./club-design.css";

export function useClubDesign() {
  const [enabled, set] = useState(false);
  useLayoutEffect(() => {
    try {
      const query = new URLSearchParams(location.search).get("design");
      if (query === "club" || query === "classic")
        sessionStorage.chaiDesign = query;
      const on = sessionStorage.chaiDesign === "club";
      document.body.classList.toggle("clubDesign", on);
      set(on);
    } catch {}
    return () => document.body.classList.remove("clubDesign");
  }, []);
  return enabled;
}
export function exitClubPreview() {
  try {
    sessionStorage.chaiDesign = "classic";
  } catch {}
  const url = new URL(location.href);
  url.searchParams.set("design", "classic");
  location.assign(url);
}
export function ClubHeader({
  account,
  g,
  connection,
  retry,
  invite,
  copied,
  sound,
  toggleSound,
  open,
  join,
}) {
  const menu = useRef<HTMLDialogElement>(null);
  const gameName = catalog[g?.mode || "poker"]?.[0];
  function choose(fn) {
    menu.current?.close();
    fn();
  }
  return (
    <header className={"clubHeader " + (g ? "inRoom" : "")}>
      <button
        className="clubBrand"
        aria-label={
          g ? "Leave table and return to lounge" : "Chips With Chai home"
        }
        onClick={() =>
          g ? open("leave") : window.scrollTo({ top: 0, behavior: "smooth" })
        }
      >
        <img src="/favicon.svg?v=2" alt="" width="36" height="36" />
        <span>Chips With Chai</span>
      </button>
      {g ? (
        <>
          <div className="clubGameLabel">
            <b>{gameName}</b>
            <small>{g.solo ? "With Chintu" : "Private room"}</small>
          </div>
          <div id="club-room-tools" />
        </>
      ) : (
        <nav className="clubNav">
          <a href="#club-games">Games</a>
          <button
            onClick={() =>
              account.data?.me
                ? document
                    .querySelector<HTMLButtonElement>(".presenceChai")
                    ?.click()
                : account.show("Sign in")
            }
          >
            Friends
          </button>
          <button
            onClick={() => account.show(account.data?.me ? "Stats" : "Sign in")}
          >
            My club
          </button>
        </nav>
      )}
      <div className="clubHeaderRight">
        <Online {...{ account, join }} room={g?.solo ? undefined : g?.code} />
        {g && !g.solo && (
          <button
            className="clubInvite"
            onClick={invite}
            aria-label="Copy room invite"
          >
            <Copy size={16} />
            <span>{copied ? "Copied" : g.code}</span>
          </button>
        )}
        {g && <Full />}
        <div className="clubAccount">
          <Account
            {...{ account, join }}
            room={g?.solo ? undefined : g?.code}
          />
        </div>
        <button
          className="clubMore"
          aria-label="More controls"
          onClick={() => menu.current?.showModal()}
        >
          <MoreHorizontal />
        </button>
      </div>
      <div className="clubExtras">
        <Experience {...{ account, g, connection, retry }} />
      </div>
      <dialog
        ref={menu}
        className="clubMenu"
        aria-label="More controls"
        onClick={(e) => {
          if (e.target === e.currentTarget) menu.current?.close();
        }}
      >
        <div>
          <b>{g ? "Room controls" : "Your club"}</b>
          <button
            aria-label="Close controls"
            onClick={() => menu.current?.close()}
          >
            <X />
          </button>
        </div>
        <button
          onClick={() =>
            choose(() => account.show(account.data?.me ? "Stats" : "Sign in"))
          }
        >
          <UserRound />
          Your account
        </button>
        <button
          onClick={() =>
            choose(() =>
              document
                .querySelector<HTMLButtonElement>(
                  '.clubExtras [aria-label="Sound, rewards & help"]',
                )
                ?.click(),
            )
          }
        >
          <Settings2 />
          Sound, rewards & help
        </button>
        <button onClick={() => choose(toggleSound)}>
          {sound ? <Volume2 /> : <VolumeX />}
          {sound ? "Mute game effects" : "Enable game effects"}
        </button>
        {g && (!g.mode || g.mode === "poker") && (
          <>
            <button onClick={() => choose(() => open("guide"))}>
              <BookOpen />
              Hand rankings
            </button>
            <button onClick={() => choose(() => open("history"))}>
              <History />
              Hand history
            </button>
          </>
        )}
        {g && (
          <button onClick={() => choose(() => open("leave"))}>
            <LogOut />
            Leave table
          </button>
        )}
        <button onClick={exitClubPreview}>
          <ArrowLeft />
          Back to current design
        </button>
      </dialog>
    </header>
  );
}
export function RoomTools({ enabled, children }) {
  const [target, set] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    set(enabled ? document.getElementById("club-room-tools") : null);
  }, [enabled]);
  const tools = <div className="tableTools">{children}</div>;
  return target ? createPortal(tools, target) : tools;
}
export function GameLoading({ children }) {
  return (
    <div className="clubLoading" role="status">
      <img src="/favicon.svg?v=2" width="40" height="40" alt="" />
      <strong>{children}</strong>
      <span>Your seat is saved. Getting things ready.</span>
      <div aria-hidden="true" />
    </div>
  );
}
export class GameBoundary extends Component<any, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="clubLoading" role="alert">
        <h2>Let’s get you back in.</h2>
        <p>The game couldn’t load. Reload to reconnect to your room.</p>
        <button className="gold" onClick={() => location.reload()}>
          Reload game
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
