import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen, Bot, Braces, Check, ChevronDown, ChevronRight, CircleDot, CodeXml,
  Files, FileText, Folder, FolderClosed, FolderOpen, GitBranch, Hash, Layers, ListFilter,
  MessageCircle, Monitor, Moon, PanelLeft, PanelRight, Search, SquareTerminal, Sun, Users, X,
} from "lucide-react";
import type { ModelSelection } from "@/state/store";
import { APP_RAIL_WIDTH } from "../../../../platforms/orca/src/renderer/src/components/app-rail/app-rail-layout";
import { NativeChatUserBubble } from "../../../../platforms/orca/src/renderer/src/components/native-chat/messages/rows/NativeChatUserBubble";
import { formatNativeChatDuration } from "../../../../platforms/orca/src/shared/native-chat/transcript/turns/native-chat-turn-status";
import assistantImage from "../../../../assets/brand/dravion-assistant.svg";
import codexImage from "../../../../assets/brand/providers/openai-blossom.svg";
import claudeImage from "../../../../assets/brand/providers/claude-clawd.svg";
import projectImage from "../../../../assets/brand/dravion-mark.svg";
import sources from "preview:files";
import { Composer, claudeSelection, codexSelection } from "./composer";
import "./workspace.css";

const files: Record<string, [string, number][][]> = sources.files;
const renderer = "apps/desktop-client/renderer/";
const stateFile = renderer + "conversation-tabs-state.ts";
const tabsFile = renderer + "conversation-tabs.tsx";
const report = "docs/reports/2026-11-26-bot-scoped-tabs.md";
const feature = "feat/session-tabs";
type Thread = "tabs" | "review" | "assistant" | "team";
type Sample = {
  name: string; role: string; title: string; branch?: string; image?: string;
  question: string; answer: string[]; files: string[];
};
const threads: Record<Thread, Sample> = {
  tabs: {
    name: "Codex", role: "工程师", title: "会话标签与草稿", branch: feature, image: codexImage,
    question: "打开文件，再切回员工会话，刚写了一半的草稿还在吗？",
    answer: ["还在。文件会开在独立标签里，关掉文件就能回到刚才的对话，继续写那条消息。",
      "每位员工都有自己的会话标签。切到 Claude 时，顶部会显示 Claude 的会话。切回 Codex，就会回到上次打开的位置。"],
    files: [tabsFile, stateFile],
  },
  review: {
    name: "Claude", role: "总调度", title: "员工会话验收", branch: "main", image: claudeImage,
    question: "员工会话需要验收哪些切换动作？",
    answer: ["给两位员工各留一句不同的草稿，再来回切换。每次都应该看到这位员工的标签和刚才输入的那句话。"],
    files: [report],
  },
  assistant: {
    name: "私人助手", role: "个人", title: "日常对话", image: assistantImage,
    question: "我的个人笔记要放进项目里吗？",
    answer: ["可以直接留在这里。私人助手有独立会话，在侧栏点回项目就能继续处理工作。"], files: [],
  },
  team: {
    name: "桌面项目群", role: "项目群聊", title: "桌面项目群", branch: feature,
    question: "草稿恢复这项工作，谁来做、谁来验收？",
    answer: ["Codex 负责会话标签，Claude 负责复核。两位员工都可以从项目群打开同一份验收记录。"],
    files: [report],
  },
};
const branches: Record<string, Thread> = { main: "review", [feature]: "tabs" };
const basename = (path: string) => path.split("/").at(-1)!;
const folderPaths = Object.keys(files);
const fileType = (path: string) => path.endsWith(".css") ? "CSS" : path.endsWith(".md") ? "MD" : path.endsWith(".tsx") ? "TSX" : "TS";

function FileMark({ path }: { path: string }) {
  const type = fileType(path);
  return <span className={`file-mark ${type.toLowerCase()}`} aria-hidden="true">{type === "TSX" ? <CodeXml size={13} /> : type === "CSS" ? <Hash size={12} /> : type === "MD" ? <BookOpen size={12} /> : "TS"}</span>;
}
function Avatar({ thread }: { thread: Thread }) {
  const person = threads[thread];
  return <span className={`avatar avatar-${thread}`}>{person.image ? <img src={person.image} alt="" /> : <Users size={16} />}</span>;
}
function IconAction({ name, children, onClick, active = false }: { name: string; children: ReactNode; onClick: () => void; active?: boolean }) {
  return <button className={`icon-action${active ? " active" : ""}`} aria-label={name} title={name} onClick={onClick}>{children}</button>;
}

function FileTree({ selected, openFile }: { selected?: string; openFile: (path: string) => void }) {
  const [collapsed, setCollapsed] = useState(new Set(["apps/desktop-client/shared", "docs"]));
  const [query, setQuery] = useState("");
  const matched = folderPaths.filter(path => path.toLowerCase().includes(query.trim().toLowerCase()));
  function rows(prefix: string, paths: string[], depth: number): ReactNode {
    const names = [...new Set(paths.map(path => path.slice(prefix.length).split("/")[0]))];
    return names.map(name => {
      const path = prefix + name;
      const folder = !Object.hasOwn(files, path);
      const expanded = Boolean(query) || !collapsed.has(path);
      const toggle = () => setCollapsed(previous => {
        const next = new Set(previous);
        if (next.has(path)) next.delete(path); else next.add(path);
        return next;
      });
      return <div key={path}>
        <button className={`tree-row${selected === path ? " selected" : ""}`} style={{ paddingLeft: 10 + depth * 13 }} aria-expanded={folder ? expanded : undefined}
          title={path} onClick={folder ? toggle : () => openFile(path)}>
          {folder ? <>{expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}{expanded ? <FolderOpen size={15} /> : <FolderClosed size={15} />}</> : <><span className="tree-spacer" /><FileMark path={path} /></>}
          <span>{name}</span>
        </button>
        {folder && expanded && rows(path + "/", paths.filter(candidate => candidate.startsWith(path + "/")), depth + 1)}
      </div>;
    });
  }
  return <><label className="file-search"><ListFilter size={14} /><input aria-label="查找文件" placeholder="查找文件" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <div className="tree-root"><FolderOpen size={15} /><strong>Dravion</strong></div>
    {rows("", matched, 0)}{!matched.length && <p className="empty">没有匹配的文件。</p>}</>;
}

function Chat({ thread, openFile }: { thread: Thread; openFile: (path: string) => void }) {
  const sample = threads[thread];
  const [expanded, setExpanded] = useState(false);
  return <article className="conversation" aria-label={sample.title}>
    <div className="day"><span>今天</span></div>
    <div className="user-row"><NativeChatUserBubble className="user-message">{sample.question}</NativeChatUserBubble></div>
    <div className="reply">
      <div className="author"><Avatar thread={thread} /><strong>{sample.name}</strong><span>{sample.role}</span></div>
      {sample.files.length > 0 && <>
        <button className="work-status" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>工作了 {formatNativeChatDuration(sample.files.length * 9)}<ChevronRight className={expanded ? "rotated" : ""} size={13} /></button>
        {expanded && <div className="work-detail">{sample.files.map(path => <button key={path} onClick={() => openFile(path)}><Search size={13} />读取 <code>{basename(path)}</code><Check size={13} /></button>)}</div>}
      </>}
      {sample.answer.map(line => <p key={line}>{line}</p>)}
      {sample.files.length > 0 && <div className="references"><div className="references-label"><Files size={13} />相关文件<span>{sample.files.length}</span></div>
        {sample.files.map(path => <button key={path} className="ref-row" onClick={() => openFile(path)} title={path}><FileMark path={path} /><span>{basename(path)}</span><ChevronRight size={14} /></button>)}
      </div>}
    </div>
  </article>;
}

function FileViewer({ path, close }: { path: string; close: () => void }) {
  const lines = files[path];
  return <section className="editor" aria-label="文件预览">
    <div className="editor-heading"><span><FileMark path={path} />{path}</span><small>只读</small></div>
    <div className="source"><pre>{lines.map((line, index) => <div key={index}><em>{index + 1}</em><code>{line.some(([text]) => text.length) ?
      line.map(([text, color], token) => <span key={token} style={{ color: sources.colors[color] }}>{text}</span>) : " "}</code></div>)}</pre></div>
    <div className="editor-footer"><span>{fileType(path)} · {lines.length} 行</span><button onClick={close}><MessageCircle size={13} />返回会话</button></div>
  </section>;
}

function Workspace() {
  const [thread, setThread] = useState<Thread>("tabs");
  const [file, setFile] = useState<string>();
  const [view, setView] = useState<"chat" | "file" | "terminal">("chat");
  const [left, setLeft] = useState(() => window.innerWidth >= 840);
  const [right, setRight] = useState(() => window.innerWidth >= 1100);
  const [rightTab, setRightTab] = useState<"files" | "references">("files");
  const [projects, setProjects] = useState(true);
  const [people, setPeople] = useState(true);
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(false);
  const [drafts, setDrafts] = useState<Partial<Record<Thread, string>>>({});
  const [models, setModels] = useState<Partial<Record<Thread, ModelSelection>>>({});
  const search = useRef<HTMLInputElement>(null);
  const chatTab = useRef<HTMLButtonElement>(null);
  const sample = threads[thread];
  const currentModel = models[thread] ?? (thread === "review" ? claudeSelection : codexSelection);
  function select(next: Thread) {
    setThread(next); setFile(undefined); setView("chat");
    if (window.innerWidth < 840) setLeft(false);
  }
  function openFile(path: string) {
    setFile(path); setView("file");
    if (window.innerWidth < 1100) setRight(false);
  }
  function closeFile() {
    setFile(undefined); setView("chat");
    requestAnimationFrame(() => chatTab.current?.focus());
  }
  function showSearch() {
    setLeft(true);
    requestAnimationFrame(() => search.current?.focus());
  }
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); showSearch(); }
    };
    document.addEventListener("keydown", handle); return () => document.removeEventListener("keydown", handle);
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  const matches = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase());
  const matchingBranches = Object.keys(branches).filter(branch => matches(`Dravion ${branch} ${threads[branches[branch]].title}`));
  const matchingPeople = (["review", "tabs", "assistant", "team"] as const).filter(key => matches(threads[key].name + threads[key].role));
  const toggleRight = () => { setRight(!right); if (!right && window.innerWidth < 840) setLeft(false); };
  return <div className="desktop" data-left={left} data-right={right} style={{ "--rail": APP_RAIL_WIDTH + "px" } as React.CSSProperties}>
    <header className="window-bar">
      <div className="window-brand"><div className="lights" aria-hidden="true"><i /><i /><i /></div><b>Orca</b>
        <IconAction name="切换项目侧栏" onClick={() => { setLeft(!left); if (!left && window.innerWidth < 840) setRight(false); }}><PanelLeft size={15} /></IconAction>
      </div>
      <div className="tab-strip" aria-label="工作区标签">
        <button ref={chatTab} className="workspace-tab" aria-current={view === "chat" ? "page" : undefined} onClick={() => setView("chat")}><MessageCircle size={14} />{sample.title}</button>
        {file && <div className="file-tab" data-current={view === "file"}><button className="workspace-tab" aria-current={view === "file" ? "page" : undefined} onClick={() => setView("file")}><FileMark path={file} />{basename(file)}</button><IconAction name="关闭文件标签" onClick={closeFile}><X size={12} /></IconAction></div>}
        {sample.branch && <button className="terminal-tab" aria-current={view === "terminal" ? "page" : undefined} title="查看示例终端记录" onClick={() => setView("terminal")}><SquareTerminal size={14} /><span>终端</span></button>}
      </div>
      <div className="title-tools"><IconAction name="切换文件侧栏" active={right} onClick={toggleRight}><PanelRight size={16} /></IconAction></div>
    </header>
    <nav className="rail" aria-label="工作台导航">
      <IconAction name="项目工作区" active={thread === "tabs" || thread === "review"} onClick={() => { setProjects(true); setLeft(true); setQuery(""); }}><Layers size={18} /></IconAction>
      <IconAction name="员工与助手" onClick={() => { setPeople(true); setLeft(true); setQuery(""); }}><Bot size={18} /></IconAction>
      <IconAction name="打开项目群" active={thread === "team"} onClick={() => select("team")}><Users size={17} /></IconAction>
      <IconAction name="搜索工作区" onClick={showSearch}><Search size={16} /></IconAction>
      <div className="rail-bottom"><IconAction name={dark ? "切换浅色" : "切换深色"} onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={16} />}</IconAction></div>
    </nav>
    {left && <aside className="sidebar" aria-label="项目与员工">
      <label className="side-search"><Search size={15} /><input ref={search} placeholder="搜索" aria-label="搜索项目与员工" value={query} onChange={event => setQuery(event.target.value)} /><kbd>⌘ K</kbd></label>
      <div className="side-section">
        <button className="section-label" aria-expanded={projects} onClick={() => setProjects(!projects)}><ChevronDown className={projects ? "" : "folded"} size={12} />项目</button>
        {projects && matchingBranches.length > 0 && <><div className="repo"><img src={projectImage} alt="" /><strong>Dravion</strong></div>
          {matchingBranches.map(branch => <div key={branch} className="branch-card" data-current={sample.branch === branch}>
            <button className="branch" onClick={() => select(branches[branch])}><GitBranch size={14} /><span>{branch}</span>{sample.branch === branch && <i className="live-dot" aria-label="当前工作树" />}</button>
            {sample.branch === branch && <button className="branch-chat" onClick={() => { setView("chat"); if (window.innerWidth < 840) setLeft(false); }}><MessageCircle size={12} />{sample.title}</button>}
          </div>)}</>}
      </div>
      <div className="side-section">
        <button className="section-label" aria-expanded={people} onClick={() => setPeople(!people)}><ChevronDown className={people ? "" : "folded"} size={12} />员工与助手</button>
        {people && matchingPeople.filter(key => key !== "team").map(key => <button key={key} className="person" aria-current={thread === key ? "true" : undefined} onClick={() => select(key)}><Avatar thread={key} /><span>{threads[key].name}</span><small>{threads[key].role}</small></button>)}
      </div>
      {matchingPeople.includes("team") && <div className="side-section"><div className="section-label plain">项目群</div><button className="person" aria-current={thread === "team" ? "true" : undefined} onClick={() => select("team")}><Avatar thread="team" /><span>桌面项目群</span></button></div>}
      {!matchingBranches.length && !matchingPeople.length && <p className="empty">没有匹配的项目或员工。</p>}
      <div className="sidebar-bottom"><Monitor size={14} />本地工作区</div>
    </aside>}
    <main className="main-pane">
      <div className="context-bar">{sample.branch ? <><Folder size={14} /><strong>Dravion</strong><span className="slash">/</span><GitBranch size={13} /><span>{sample.branch}</span></> : <><MessageCircle size={14} /><strong>私人空间</strong></>}
        <div className="context-owner"><Avatar thread={thread} />{sample.name}</div>
      </div>
      <div key={thread} hidden={view !== "chat"} className="chat-pane">
        <div className="chat-scroll"><Chat thread={thread} openFile={openFile} /></div>
        <Composer name={sample.name} folder={sample.branch ? "Dravion" : "私人空间"} draft={drafts[thread] ?? ""}
          onDraft={value => setDrafts(previous => ({ ...previous, [thread]: value }))}
          selection={currentModel} onSelect={value => setModels(previous => ({ ...previous, [thread]: value }))} />
      </div>
      {view === "file" && file && <FileViewer path={file} close={closeFile} />}
      {view === "terminal" && <section className="terminal"><div className="editor-heading"><span><SquareTerminal size={14} />终端</span><small>示例记录 · 只读</small></div><pre><b>Dravion %</b> git branch --show-current{"\n"}{sample.branch}{"\n\n"}<b>Dravion %</b> ls apps/desktop-client{"\n"}electron   host   renderer   scripts   shared   test</pre></section>}
    </main>
    {right && <aside className="inspector" aria-label="文件侧栏">
      <div className="inspector-tabs"><button aria-pressed={rightTab === "files"} onClick={() => setRightTab("files")}><Files size={15} />文件</button><button aria-pressed={rightTab === "references"} onClick={() => setRightTab("references")}><FileText size={14} />会话引用</button><IconAction name="收起文件侧栏" onClick={() => setRight(false)}><PanelRight size={14} /></IconAction></div>
      {!sample.branch ? <p className="empty">私人会话未关联项目目录。</p> : rightTab === "files" ? <FileTree selected={file} openFile={openFile} /> :
        <div className="right-references"><p>当前会话中的文件</p>{sample.files.map(path => <button className="ref-row" key={path} onClick={() => openFile(path)}><FileMark path={path} /><span>{basename(path)}</span></button>)}</div>}
    </aside>}
    <footer className="status-bar"><span><CircleDot size={12} />本地预览</span>{sample.branch && <span><GitBranch size={11} />{sample.branch}</span>}<span className="status-end"><Braces size={12} />示例会话</span></footer>
  </div>;
}

createRoot(document.getElementById("root")!).render(<Workspace />);
