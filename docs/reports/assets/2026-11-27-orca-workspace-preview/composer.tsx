import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, Circle, Folder, Monitor, Plus, ShieldCheck } from "lucide-react";
import type { InstanceInfo, ModelSelection } from "@/state/store";
import type { ModelSourceGroup } from "../../../../third_party/openmausbot-ui/shared/wire";
import { ModelBrandIcon, SourceModelMenu, composerEffortLabel } from "../../../../apps/desktop-client/renderer/SourceModelMenu";
import "../../../../apps/desktop-client/renderer/composer.css";

function account(instanceId: string, driverKind: string, displayName: string, codes: [string, string][]): InstanceInfo {
  const models: ModelSourceGroup["models"] = codes.map(([id, label]) => ({
    id, label, levels: ["low", "medium", "high", "xhigh"], catalogOrigin: "native",
  }));
  return {
    instanceId, driverKind, displayName, snapshot: { state: "available" },
    models: { default: models[0].id, options: models },
    modelSources: [{
      id: instanceId, label: displayName, note: "预览专用账号", catalogState: "fetched",
      catalogProviderID: instanceId, officialModelIDs: models.map(model => model.id),
      officialCatalogSource: "client", models,
    }],
  };
}
const codexModels: [string, string][] = [["gpt-6.1-sol", "GPT-6.1-Sol"], ["gpt-6-astra", "GPT-6-Astra"]];
const accounts = [
  account("preview-codex", "codex-cli", "Codex · 工作账号", codexModels),
  account("preview-personal", "codex-cli", "Codex · 个人账号", codexModels),
  account("preview-claude", "claude-cli", "Claude · 工作账号", [["claude-opus-5-5", "Claude Opus 5.5"]]),
];
export const codexSelection: ModelSelection = { instanceId: "preview-codex", model: "gpt-6.1-sol", effort: "high" };
export const claudeSelection: ModelSelection = { instanceId: "preview-claude", model: "claude-opus-5-5", effort: "high" };

type ComposerProps = {
  name: string; folder: string; draft: string; onDraft: (value: string) => void;
  selection: ModelSelection; onSelect: (value: ModelSelection) => void;
};

export function Composer({ name, folder, draft, onDraft, selection, onSelect }: ComposerProps) {
  const [menu, setMenu] = useState<"model" | "permissions" | null>(null);
  const [translation, setTranslation] = useState(false);
  const [permission, setPermission] = useState("完全访问");
  const [notice, setNotice] = useState("");
  const [attachment, setAttachment] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const permissionTrigger = useRef<HTMLButtonElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const current = accounts.find(item => item.instanceId === selection.instanceId)!;
  const model = current.models.options.find(item => item.id === selection.model)!;
  const effort = selection.effort ? composerEffortLabel(current.driverKind, selection.effort) : "默认";
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-popover-anchor]")) setMenu(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setMenu(null);
      (menu === "model" ? trigger : permissionTrigger).current?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape); };
  }, [menu]);

  return <div className="composer-dock">
    <div className="dv-reference-composer">
      {attachment && <button className="attachment-name" onClick={() => setAttachment("")} title="移除附件">{attachment} ×</button>}
      <div data-composer-row>
        <div className="mention-editor"><textarea ref={text} aria-label={`给 ${name} 发消息`} placeholder={`给 ${name} 发消息`}
          value={draft} onChange={event => { onDraft(event.target.value); setNotice(""); }} /></div>
        <div data-composer-tools>
          <button className="circle-button add-attachment" aria-label="添加附件" onClick={() => file.current?.click()}><Plus size={17} /></button>
          <input hidden type="file" ref={file} onChange={event => { setAttachment(event.target.files?.[0]?.name ?? ""); event.target.value = ""; }} />
          <div className="menu-anchor" data-popover-anchor>
            <button ref={permissionTrigger} className="permission" data-approval-chip={permission === "完全访问" ? "full" : "limited"} aria-expanded={menu === "permissions"}
              onClick={() => setMenu(menu === "permissions" ? null : "permissions")}><ShieldCheck size={13} />{permission}</button>
            {menu === "permissions" && <div className="popup permission-popup" aria-label="预览权限">{["只读", "工作区", "完全访问"].map(option =>
              <button key={option} onClick={() => { setPermission(option); setMenu(null); permissionTrigger.current?.focus(); }}>{option}{permission === option ? " ✓" : ""}</button>)}</div>}
          </div>
          <button role="switch" aria-checked={translation} aria-label="翻译" className="translation" onClick={() => setTranslation(!translation)}>
            {translation ? "翻译已开" : "翻译已关"}<span aria-hidden="true" className="switch-track"><i /></span></button>
        </div>
        <div data-composer-actions>
          <Circle size={12} className="context-ring" aria-label="示例会话暂无用量统计" />
          <div className="menu-anchor" data-popover-anchor>
            <button ref={trigger} data-tour="model" aria-label="模型与账号" aria-expanded={menu === "model"}
              onClick={() => setMenu(menu === "model" ? null : "model")} title={current.displayName}>
              <ModelBrandIcon model={selection.model} size={15} />{model.label}<span data-model-effort>{effort}</span>
            </button>
            {menu === "model" && <div className="popup model-popup" role="dialog" aria-label="模型与账号">
              <SourceModelMenu composer instances={accounts} selection={selection} loading={false} personal={false}
                onApply={(_instance, value) => onSelect(value)}
                onRefresh={(_id, _provider, automatic) => { if (!automatic) setNotice("当前显示预览内置的账号和模型目录。"); }} />
            </div>}
          </div>
          <button className="circle-button dv-send-button" aria-label="预览发送" disabled={!draft.trim() && !attachment}
            onClick={() => { setNotice("此预览未连接执行器，消息保留在草稿中。"); text.current?.focus(); }}><ArrowUp size={17} /></button>
        </div>
      </div>
    </div>
    <div className="dv-composer-toolbar">
      <span><Monitor size={14} />本地 Mac</span><span><Folder size={14} />{folder}</span>
      <button className="account-link" data-popover-anchor onClick={() => { setMenu(menu === "model" ? null : "model"); }}>
        {current.displayName}<ChevronDown size={11} /></button>
    </div>
    {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="关闭提示">×</button></div>}
  </div>;
}
