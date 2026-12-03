import { useEffect, useRef, useState } from "react";
import { BookOpen, PanelRightClose, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useStore } from "@/state/store";
import { EmployeesPage } from "./employees";
import { KnowledgePage } from "./knowledge";
import { ConnectionsPage, GitHubPage, SchedulingPage } from "./settings";
import { BrowserPanel } from "./browser";
import { ArtifactPreviewPanel, artifactsOf, artifactToOpen } from "./artifact-preview";
import { artifactKey, type GeneratedArtifact } from "../shared/artifacts";
import { WorkEvidencePanel } from "./work-evidence";
import { TerminalWorkspace } from "./terminal";
import { CompanionPage, QuotaPage } from "./desktop-settings";
import { AppearancePage } from "./appearance";
export { ImageStudioWorkspace } from "./image-studio";
import { isWorkspacePageID, workspaceRouteForNavigation, type WorkspacePageID } from "../shared/dravion-workspace";
import { workspacePages } from "./workspace-pages";
import "./desktop-api";
import { label, object, useDesktopSnapshot, type RecordValue } from "./api";
import { Notice, button } from "./controls";
import "./styles.css";
import "./knowledge.css";
import { mountInteractionMotion, ShimmerLabel } from "./interaction-effects";
import { TaskTrajectoryPanel } from "./trajectory";
import { changeSelection, TurnChangesPanel, type ChangeSelection } from "./turn-changes";
import { turnChangesOf } from "../shared/turn-changes";
import { ConnectedAppsPanel as RemoteConnectedAppsPanel } from "./connected-apps";
import { LocalPluginsPanel } from "./local-plugins";
import { NewProjectDialog } from "./project-workspace";
export { openProjectCreator } from "./project-workspace";
export function ConnectedAppsPanel() {
  const { state } = useStore();
  return state.pluginsSurface === "mcp" ? <LocalPluginsPanel /> : <RemoteConnectedAppsPanel />;
}
// The account 自动化 page owns automation now; the dialog mounts Dravion's modules there.
export { DravionAutomationModules } from "./dravion-automation-modules";
export { DravionPendingWork } from "./duty-work";
export { ComposerTranslation, ReplyTranslation, SentTranslation } from "./translation";
export type { ComposerTranslationHandle } from "./translation";
export { MuseActivityRail } from "./MuseActivityRail";
export { DravionSidebarFooter } from "./DravionSidebarFooter";

const pages = workspacePages.filter(([id]) => id !== "image-studio");
type Page = typeof pages[number][0];
const isDialogPage = (value: unknown): value is Page => isWorkspacePageID(value) && value !== "image-studio";
export function openDravion(page: WorkspacePageID | "assistant" | "browser" = "employees") {
  window.dispatchEvent(new CustomEvent("dravion:open", { detail: page }));
}
export function DravionKnowledgeNavigation({ icons = false, large = false, onOpened }: {
  icons?: boolean;
  large?: boolean;
  onOpened?: () => void;
}) {
  const open = () => { openDravion("knowledge"); onOpened?.(); };
  if (icons) {
    return <button type="button" className="dv-sidebar-knowledge dv-sidebar-knowledge-icons" data-sidebar-knowledge
      title="知识库" aria-label="知识库" onClick={open}><BookOpen size={20} strokeWidth={1.5} aria-hidden="true" /></button>;
  }
  return <button type="button" className={"dv-sidebar-knowledge" + (large ? " dv-sidebar-knowledge-large" : "")}
    data-sidebar-knowledge title="知识库：搜索和阅读已保存的资料" aria-label="知识库" onClick={open}>
    <span className="dv-sidebar-knowledge-icon" aria-hidden="true"><BookOpen size={large ? 18 : 16} strokeWidth={1.75} /></span>
    <span className="dv-sidebar-knowledge-label">知识库</span>
  </button>;
}
export default function DravionExtension() {
  useEffect(() => mountInteractionMotion(window.document), []);
  const { snapshot, error } = useDesktopSnapshot();
  const { state, dispatch } = useStore();
  const [page, setPage] = useState<Page | null>(null);
  const [newProject, setNewProject] = useState(false);
  useEffect(() => {
    const open = () => { setPage(null); setNewProject(true); };
    window.addEventListener("dravion:new-project", open);
    return () => window.removeEventListener("dravion:new-project", open);
  }, []);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [browserScope, setBrowserScope] = useState<string>();
  const [quotaAccount, setQuotaAccount] = useState<{ id: string | null }>();
  const [document, setDocument] = useState<RecordValue>();
  const [trajectoryOpen, setTrajectoryOpen] = useState(false);
  const [artifact, setArtifact] = useState<string>();
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState<GeneratedArtifact[]>();
  const [change, setChange] = useState<ChangeSelection>();
  const observedArtifacts = useRef<{ thread: string; seen: Set<string> } | undefined>(undefined);
  const selectedThread = state.bots.find(bot => bot.id === state.selectedId)?.threadId ?? state.groups.find(group => group.id === state.selectedId)?.threadId;
  const selectedEntity = state.bots.find(bot => bot.id === state.selectedId) ?? state.groups.find(group => group.id === state.selectedId);
  const changeMessage = change?.threadID === selectedEntity?.threadId ? selectedEntity?.messages.find(message => message.id === change?.messageID) : undefined;
  const selectedChanges = turnChangesOf(changeMessage?.fileChanges);
  const recentArtifacts = artifactsOf(selectedEntity);
  const artifacts = evidenceFiles ?? recentArtifacts;
  const artifactVersions = JSON.stringify(recentArtifacts.map(artifactKey));
  const trajectoryRunID = trajectoryOpen && selectedThread?.startsWith("task:") ? selectedThread.slice(5) : undefined;
  const [operationError, setOperationError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const initialized = useRef(false);
  const offeredSetup = useRef(false);
  useEffect(() => {
    const open = (event: Event) => {
      const name = (event as CustomEvent<unknown>).detail;
      const showAssistantDetails = () => {
        setPage(null);
        dispatch({ type: "select", id: "assistant" });
        dispatch({ type: "toggleSettings", open: true, section: "overview" });
      };
      setBrowserOpen(name === "browser");
      setBrowserScope(undefined);
      setQuotaAccount(undefined);
      setDocument(undefined);
      setTrajectoryOpen(false);
      setArtifact(undefined);
      setChange(undefined);
      if (name === "assistant") showAssistantDetails();
      else if (name === "browser") setPage(null);
      else if (name === "image-studio") { setPage(null); dispatch({ type: "showImageStudio" }); }
      else if (isDialogPage(name)) setPage(name);
      else setPage("employees");
    };
    const read = (event: Event) => { setDocument(object((event as CustomEvent<unknown>).detail)); setTrajectoryOpen(false); setArtifact(undefined); setChange(undefined); setPage(null); };
    const trajectory = (event: Event) => {
      const detail = object((event as CustomEvent<unknown>).detail);
      const id = label(detail.runID);
      if (!id) return;
      setDocument(undefined); setArtifact(undefined); setChange(undefined); setPage(null);
      setTrajectoryOpen(previous => detail.open === true || selectedThread !== "task:" + id || !previous);
    };
    const browse = (event: Event) => {
      setBrowserScope(label(object((event as CustomEvent<unknown>).detail).scope) || undefined);
      setDocument(undefined);
      setTrajectoryOpen(false);
      setArtifact(undefined);
      setChange(undefined);
      setPage(null);
      setBrowserOpen(true);
    };
    const browserOpenRequest = (value: { scope: string; url: string }) => browse(new CustomEvent("dravion:auto-browser", { detail: value }));
    const changes = (event: Event) => {
      const target = changeSelection((event as CustomEvent<unknown>).detail);
      if (!target || target.threadID !== selectedThread) return;
      setDocument(undefined); setArtifact(undefined); setTrajectoryOpen(false); setPage(null); setChange(target);
    };
    const unsubscribeBrowserOpen = window.dravionDesktop?.onBrowserOpenRequest?.(browserOpenRequest);
    window.addEventListener("dravion:open", open); window.addEventListener("dravion:document", read);
    window.addEventListener("dravion:open-browser", browse);
    window.addEventListener("dravion:trajectory-toggle", trajectory);
    window.addEventListener("dravion:changes-open", changes);
    return () => {
      unsubscribeBrowserOpen?.();
      window.removeEventListener("dravion:open", open); window.removeEventListener("dravion:document", read);
      window.removeEventListener("dravion:open-browser", browse); window.removeEventListener("dravion:trajectory-toggle", trajectory);
      window.removeEventListener("dravion:changes-open", changes);
    };
  }, [selectedThread, dispatch]);
  useEffect(() => {
    if (initialized.current || !state.bots.some(bot => bot.id === "assistant")) return;
    initialized.current = true; dispatch({ type: "select", id: "assistant" });
  }, [state.bots, dispatch]);
  useEffect(() => {
    if (!snapshot || offeredSetup.current) return;
    offeredSetup.current = true;
    if (!snapshot.assistant.settings) {
      dispatch({ type: "select", id: "assistant" });
      dispatch({ type: "toggleSettings", open: true, section: "overview" });
    }
  }, [snapshot, dispatch]);
  useEffect(() => {
    const close = () => setPage(null);
    window.addEventListener("dravion:close-page", close);
    return () => window.removeEventListener("dravion:close-page", close);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("dravion:page-state", { detail: page }));
    if (page && !dialog.current?.open) dialog.current?.showModal();
    if (!page && dialog.current?.open) dialog.current?.close();
  }, [page]);
  useEffect(() => {
    window.document.documentElement.toggleAttribute("data-dravion-document", !!document || !!trajectoryRunID || !!artifact || !!selectedChanges || evidenceOpen);
    window.document.documentElement.toggleAttribute("data-dravion-changes", !!selectedChanges);
    return () => { window.document.documentElement.removeAttribute("data-dravion-document"); window.document.documentElement.removeAttribute("data-dravion-changes"); };
  }, [document, trajectoryRunID, artifact, !!selectedChanges, evidenceOpen]);
  // A preview belongs to the conversation it was opened in; switching conversations drops it rather
  // than leaving the previous thread's file open over the new one.
  useEffect(() => { setArtifact(undefined); setChange(undefined); setEvidenceOpen(false); setEvidenceFiles(undefined); }, [selectedEntity?.threadId]);
  // The browser stays mounted: preview obscures its native view without revoking the agent's lease.
  const showArtifact = (path: string) => {
    setDocument(undefined); setTrajectoryOpen(false); setPage(null); setChange(undefined); setEvidenceOpen(false); setEvidenceFiles(undefined); setArtifact(path);
  };
  useEffect(() => {
    const thread = selectedEntity?.threadId;
    if (!thread) { observedArtifacts.current = undefined; return; }
    const previous = observedArtifacts.current;
    const result = artifactToOpen(recentArtifacts, previous?.thread === thread ? previous.seen : undefined);
    observedArtifacts.current = { thread, seen: result.seen };
    if (result.open && !change && !evidenceOpen && !evidenceFiles) showArtifact(result.open);
    else if (artifact && !evidenceFiles && !recentArtifacts.some(item => item.path === artifact)) setArtifact(undefined);
  }, [selectedEntity?.threadId, artifactVersions]);
  useEffect(() => {
    const open = (event: Event) => {
      if ((event as CustomEvent<{ threadID: string }>).detail?.threadID !== selectedEntity?.threadId) return;
      setDocument(undefined); setTrajectoryOpen(false); setPage(null); setChange(undefined); setArtifact(undefined); setEvidenceOpen(true);
    };
    window.addEventListener("dravion:artifacts-open", open);
    return () => window.removeEventListener("dravion:artifacts-open", open);
  }, [selectedEntity?.threadId, artifactVersions]);
  const chat = (id: string, thread?: string) => {
    setOperationError("");
    dispatch({ type: "select", id });
    if (thread) dispatch(id.startsWith("project:")
      ? { type: "switchGroupTask", groupId: id, threadId: thread }
      : { type: "switchTask", botId: id, threadId: thread });
    setPage(null);
  };
  // Automation lives on the account page now, so old links close the dialog and open that view.
  const showAccountAutomations = () => {
    setOperationError("");
    setPage(null);
    dispatch({ type: "showRoutines", view: "list" });
  };
  const navigate = useRef({ snapshot, chat }); navigate.current = { snapshot, chat };
  useEffect(() => {
    if (!navigate.current.snapshot) return;
    return window.dravionDesktop?.onNavigate(event => {
    const { snapshot, chat } = navigate.current;
    if (!snapshot) return;
    const id = event.id;
    setBrowserOpen(false);
    const task = (id: string) => {
      const run = snapshot.state.runs.find(run => run.id === id && !run.archivedAt);
      if (run) chat("project:" + run.project.id, "task:" + id);
      else setOperationError("这项任务已归档或不存在。");
    };
    if (event.target === "task" && id) {
      task(id);
    } else if (event.target === "quota") {
      setQuotaAccount({ id });
      setPage("quota");
    } else if (event.target === "employee" && id) chat(id);
    else if (event.target === "channel" && id) {
      if (id === "assistant:personal") chat("assistant");
      else if (id.startsWith("dm:")) chat(id.slice(3));
      else if (id.startsWith("task:")) task(id.slice(5));
      else if (snapshot.channels.some(channel => channel.id === id)) chat(id);
      else setOperationError("这段会话已不存在。");
    } else if (["projects", "new-task", "workflows", "inbox"].includes(event.target)) {
      const route = workspaceRouteForNavigation(event.target as "projects" | "new-task" | "workflows" | "inbox");
      if (route.kind === "project") { setPage(null); setNewProject(true); }
      else showAccountAutomations();
    } else if (isDialogPage(event.target)) setPage(event.target);
    else setOperationError("这个 Dravion 入口已调整或不存在。");
    });
  }, [!!snapshot]);
  return <>
    {newProject && <NewProjectDialog close={() => setNewProject(false)} />}
    {error && <div className="dv-connection-error" role="alert">{error}</div>}
    {snapshot?.fixture && <div className="dv-fixture-label" title="独立临时数据目录，没有调用真实模型">隔离预览</div>}
    <dialog ref={dialog} className="dv-dialog" aria-label="Dravion 功能" onCancel={event => { event.preventDefault(); setPage(null); }}>
      <header className="dv-dialog-header"><strong>Dravion</strong><span>工作空间</span><button type="button" className={button} aria-label="关闭 Dravion 功能" onClick={() => setPage(null)}><X size={18} /></button></header>
      <div className="dv-dialog-body"><nav aria-label="Dravion 功能导航">{pages.map(([id, name, Icon]) => <button key={id} type="button" aria-current={page === id ? "page" : undefined} onClick={() => setPage(id)}><Icon size={17} /><span>{name}</span></button>)}</nav>
        <div className="dv-content">{operationError && <Notice>{operationError}</Notice>}{page === "appearance" ? <AppearancePage /> : !snapshot ? <div className="dv-loading"><ShimmerLabel>连接 Dravion 宿主…</ShimmerLabel></div> : <>
          {page === "employees" && <EmployeesPage snapshot={snapshot} chat={chat} />}
          {page === "knowledge" && <KnowledgePage snapshot={snapshot} />}
          {page === "connections" && <ConnectionsPage snapshot={snapshot} />}
          {page === "scheduling" && <SchedulingPage snapshot={snapshot} />}
          {page === "github" && <GitHubPage snapshot={snapshot} />}
          {page === "quota" && <QuotaPage snapshot={snapshot} accountRequest={quotaAccount} />}
          {page === "companion" && <CompanionPage snapshot={snapshot} />}
        </>}</div></div>
    </dialog>
    {browserOpen && <BrowserPanel scope={browserScope} onClose={() => { setBrowserOpen(false); setBrowserScope(undefined); }} />}
    {document && <aside className="dv-document" aria-label="参考文档" data-native-view-overlay><header><BookOpen size={17} /><h2>{label(document.title)}</h2><button type="button" className={button} onClick={() => setDocument(undefined)} aria-label="关闭参考文档"><PanelRightClose size={18} /></button></header>
      <div className="dv-document-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{label(document.body)}</ReactMarkdown></div></aside>}
    {trajectoryRunID && snapshot && <TaskTrajectoryPanel key={trajectoryRunID} runID={trajectoryRunID} snapshot={snapshot} close={() => setTrajectoryOpen(false)} />}
    {artifact && selectedEntity && <ArtifactPreviewPanel threadId={selectedEntity.threadId} path={artifact} artifacts={artifacts}
      onSelect={setArtifact}
      onBack={() => { setArtifact(undefined); setEvidenceOpen(true); }}
      onClose={() => setArtifact(undefined)} />}
    {evidenceOpen && selectedEntity && <WorkEvidencePanel key={selectedEntity.threadId} threadID={selectedEntity.threadId}
      run={snapshot?.state.runs.find(run => selectedEntity.threadId === "task:" + run.id && run.input.longTask)}
      supported={snapshot?.capabilities.stageArtifacts === true} recent={recentArtifacts} close={() => setEvidenceOpen(false)}
      open={(files, path) => { setEvidenceFiles(files); setArtifact(path); setEvidenceOpen(false); }} />}
    {change && selectedChanges && changeMessage && <TurnChangesPanel key={JSON.stringify([change.threadID, change.messageID])}
      selection={change} nativeMessageID={changeMessage.nativeMessageId} changes={selectedChanges}
      onSelect={path => setChange(current => current ? { ...current, path } : current)} onClose={() => setChange(undefined)} />}
    <TerminalWorkspace />
  </>;
}
