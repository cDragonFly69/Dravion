import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Bookmark, MoreHorizontal } from "lucide-react";
import { useStore, type Message } from "@/state/store";
import { citationPreviewText } from "@/lib/citations";
import { splitTranscriptAttachments } from "@/lib/composer-attachments";
import { peerLine } from "@/lib/peer-message";
import { loadThroughMessage } from "@/lib/focus-message";
import { MAX_MESSAGE_BOOKMARKS } from "../../../third_party/openmausbot-ui/shared/message-bookmarks";
import { isPureLeakedSystemHarnessMessage, stripLeakedSystemHarnessMessages } from "../../../third_party/openmausbot-ui/shared/system-message-guard";
import "./message-navigation.css";

const PREVIEW_LENGTH = 240;
const CLOSE_DELAY = 150;
const EMPTY_BOOKMARKS: string[] = [];

export interface MessageNavigationEntry { id: string; title: string; preview: string }

function previewText(message: Message): string {
  const text = message.role === "bot" ? stripLeakedSystemHarnessMessages(message.text ?? "") : message.text ?? "";
  const attached = splitTranscriptAttachments(citationPreviewText(text));
  return (attached.display || message.attachments?.map(file => "name" in file ? file.name : "语音消息").join("、") ||
    [...attached.images, ...attached.files].map(file => file.name).join("、") || "附件消息")
    .replace(/\s+/g, " ").trim().slice(0, PREVIEW_LENGTH);
}

export function messageNavigationEntries(messages: readonly Message[]) {
  const entries: MessageNavigationEntry[] = [];
  const owners = new Map<string, string>();
  for (const message of messages) {
    if (message.role === "user" && message.kind === "text" && !message.reaction &&
      !message.id.startsWith("optimistic-") && !peerLine(message)) {
      const text = previewText(message);
      entries.push({ id: message.id, title: text, preview: "" });
    }
    const entry = entries.at(-1);
    if (!entry) continue;
    owners.set(message.id, entry.id);
    if (!entry.preview && message.role === "bot" && message.kind === "text" && message.text?.trim() && !isPureLeakedSystemHarnessMessage(message.text)) {
      entry.preview = previewText(message);
    }
  }
  return { entries, owners };
}

export function MessageNavigation({ threadId, messages, scrollRef, bookmarks = EMPTY_BOOKMARKS, onBookmarksChange, hasMore = false, onLoadOlder }: {
  threadId: string;
  messages: Message[];
  scrollRef: RefObject<HTMLDivElement | null>;
  bookmarks?: string[];
  onBookmarksChange?: (ids: string[]) => void;
  hasMore?: boolean;
  onLoadOlder?: () => void;
}) {
  const { state, dispatch } = useStore();
  const { entries, owners } = useMemo(() => messageNavigationEntries(messages), [messages]);
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [preview, setPreview] = useState<{ id: string; left: number; top: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const railRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const pendingJump = useRef<AbortController | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  const knownIds = useMemo(() => new Set(entries.map(entry => entry.id)), [entries]);
  const shown = onlyBookmarks ? [
    ...bookmarks.filter(id => !knownIds.has(id)).map(id => ({ id, title: "较早的书签", preview: "点击加载并跳转到原消息" })),
    ...entries.filter(entry => bookmarks.includes(entry.id)),
  ] : entries;
  const selected = shown.find(entry => entry.id === preview?.id);

  const keepPreview = () => { if (closeTimer.current) clearTimeout(closeTimer.current); };
  const closePreview = () => {
    keepPreview();
    closeTimer.current = setTimeout(() => setPreview(null), CLOSE_DELAY);
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      pendingJump.current?.abort();
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = scroller.getBoundingClientRect().top +
        (parseFloat(getComputedStyle(scroller).getPropertyValue("--glass-top")) || 0) + 16;
      let current = "";
      for (const wrapper of scroller.querySelectorAll<HTMLElement>("[data-mid]")) {
        const owner = owners.get(wrapper.dataset.mid ?? "");
        const row = wrapper.lastElementChild;
        if (!owner || !row) continue;
        const bounds = row.getBoundingClientRect();
        if (bounds.height === 0) continue;
        current = owner;
        if (bounds.bottom > top) break;
      }
      if (current) setActiveId(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    scroller.addEventListener("scroll", schedule, { passive: true });
    const resize = new ResizeObserver(schedule);
    resize.observe(scroller);
    const transcript = scroller.querySelector('[role="log"]');
    if (transcript) resize.observe(transcript);
    const mutations = new MutationObserver(schedule);
    mutations.observe(scroller, { childList: true, subtree: true });
    schedule();
    return () => {
      scroller.removeEventListener("scroll", schedule);
      resize.disconnect(); mutations.disconnect(); cancelAnimationFrame(frame);
    };
  }, [owners, scrollRef]);

  useEffect(() => {
    const rail = railRef.current;
    const tick = rail?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!rail || !tick || preview) return;
    if (tick.offsetTop < rail.scrollTop || tick.offsetTop + tick.offsetHeight > rail.scrollTop + rail.clientHeight) {
      rail.scrollTop = tick.offsetTop - rail.clientHeight / 2;
    }
  }, [activeId, onlyBookmarks, preview]);

  useEffect(() => {
    const dismiss = () => setPreview(null);
    window.addEventListener("resize", dismiss);
    window.addEventListener("blur", dismiss);
    return () => { window.removeEventListener("resize", dismiss); window.removeEventListener("blur", dismiss); };
  }, []);

  const reveal = (entry: MessageNavigationEntry, button: HTMLElement) => {
    keepPreview();
    const bounds = button.getBoundingClientRect();
    setPreview({ id: entry.id, left: Math.min(bounds.right + 6, window.innerWidth - 280),
      top: Math.max(8, Math.min(bounds.top - 12, window.innerHeight - 180)) });
  };
  const jump = async (id: string) => {
    setPreview(null); setError("");
    if (pendingJump.current) return;
    setLoading(true);
    const controller = new AbortController();
    pendingJump.current = controller;
    try {
      const found = await loadThroughMessage({ threadId, messages, hasMore }, id,
        state.transcriptGeneration[threadId] ?? 0, dispatch, controller.signal);
      if (!alive.current) return;
      if (!found) throw new Error("原消息已不可用，请取消此书签。");
      dispatch({ type: "focusMessage", threadId, messageId: id });
    } catch (cause) {
      if (alive.current) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (pendingJump.current === controller) pendingJump.current = null;
      if (alive.current) setLoading(false);
    }
  };
  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowRight") {
      event.preventDefault(); event.stopPropagation();
      cardRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      return;
    }
    const next = event.key === "Home" ? 0 : event.key === "End" ? shown.length - 1 :
      event.key === "ArrowDown" ? Math.min(shown.length - 1, index + 1) : event.key === "ArrowUp" ? Math.max(0, index - 1) : null;
    if (next === null) return;
    event.preventDefault(); event.stopPropagation();
    const button = railRef.current?.querySelectorAll<HTMLButtonElement>("[data-message-tick]")[next];
    button?.focus();
    if (button && railRef.current) railRef.current.scrollTop = button.offsetTop - railRef.current.clientHeight / 2;
  };
  const dismissOnEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault(); event.stopPropagation();
    const id = preview?.id;
    const tick = [...(railRef.current?.querySelectorAll<HTMLButtonElement>("[data-message-tick]") ?? [])]
      .find(button => button.dataset.messageTick === id);
    tick?.focus(); keepPreview(); setPreview(null);
  };
  const toggleBookmark = (id: string) => {
    const removing = bookmarks.includes(id);
    if (!removing && bookmarks.length >= MAX_MESSAGE_BOOKMARKS) {
      setError(`每个会话最多保存 ${MAX_MESSAGE_BOOKMARKS} 个书签，请先取消已有书签。`);
      return;
    }
    setError("");
    if (removing && onlyBookmarks && cardRef.current?.contains(document.activeElement)) {
      const index = shown.findIndex(entry => entry.id === id);
      const next = shown[index + 1] ?? shown[index - 1];
      const tick = [...(railRef.current?.querySelectorAll<HTMLButtonElement>("[data-message-tick]") ?? [])]
        .find(button => button.dataset.messageTick === next?.id);
      if (tick) tick.focus();
      else { filterRef.current?.focus(); setPreview(null); }
    }
    onBookmarksChange?.(removing ? bookmarks.filter(value => value !== id) : [...bookmarks, id]);
  };

  if (entries.length === 0 && bookmarks.length === 0 && !hasMore) return null;
  return <nav className="dv-message-navigation" aria-label="消息导航" onKeyDown={dismissOnEscape}>
    <button ref={filterRef} type="button" className="dv-message-nav-filter" aria-label="只看书签" aria-pressed={onlyBookmarks}
      onClick={() => { setOnlyBookmarks(value => !value); setPreview(null); }}>
      <Bookmark size={13} fill={onlyBookmarks ? "currentColor" : "none"} />
    </button>
    {hasMore && !onlyBookmarks && <button type="button" className="dv-message-nav-filter" aria-label="加载更早的消息"
      disabled={state.loadingOlder[threadId]} onClick={onLoadOlder}><MoreHorizontal size={15} /></button>}
    <div className="dv-message-nav-ticks" ref={railRef} onWheel={() => setPreview(null)}>
      {shown.map((entry, index) => <button key={entry.id} type="button" data-message-tick={entry.id}
        className="dv-message-nav-tick" data-bookmarked={bookmarks.includes(entry.id) || undefined}
        aria-label={`跳到消息：${entry.title}`} aria-current={activeId === entry.id ? "location" : undefined}
        tabIndex={index === Math.max(0, shown.findIndex(item => item.id === activeId)) ? 0 : -1}
        aria-expanded={preview?.id === entry.id} aria-controls={preview?.id === entry.id ? "message-navigation-preview" : undefined}
        onMouseEnter={event => reveal(entry, event.currentTarget)} onMouseLeave={closePreview}
        onFocus={event => reveal(entry, event.currentTarget)}
        onBlur={event => { if (!cardRef.current?.contains(event.relatedTarget as Node)) closePreview(); }}
        onKeyDown={event => moveFocus(event, index)} onClick={() => void jump(entry.id)}><span /></button>)}
    </div>
    {onlyBookmarks && !shown.length && <span className="dv-message-nav-empty" role="status">暂无书签</span>}
    {loading && <span className="dv-message-nav-status" role="status">正在定位消息…</span>}
    {error && <button type="button" className="dv-message-nav-error" role="alert" onClick={() => setError("")}>{error}</button>}
    {selected && preview && createPortal(<div ref={cardRef} id="message-navigation-preview" role="group" aria-label="消息预览"
      className="dv-message-nav-preview" style={{ left: preview.left, top: preview.top }}
      onMouseEnter={keepPreview} onMouseLeave={closePreview} onKeyDown={dismissOnEscape}
      onFocus={keepPreview} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) closePreview(); }}>
      <button type="button" className="dv-message-nav-preview-text" onClick={() => void jump(selected.id)}>
        <strong>{selected.title}</strong><span>{selected.preview || selected.title}</span>
      </button>
      {onBookmarksChange && <button type="button" className="dv-message-nav-bookmark"
        aria-label={bookmarks.includes(selected.id) ? "取消书签" : "添加书签"} aria-pressed={bookmarks.includes(selected.id)}
        onClick={() => toggleBookmark(selected.id)}>
        <Bookmark size={15} fill={bookmarks.includes(selected.id) ? "currentColor" : "none"} />
      </button>}
    </div>, document.body)}
  </nav>;
}
