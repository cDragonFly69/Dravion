'use strict';
const $ = (selector) => document.querySelector(selector);
const paths = {
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 3 2 3-1 2 2 3-1 1-3 3-1 1-3-2-2 1-3-3-2-3 1z"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  flag: '<path d="M5 21V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M16 4v16"/>',
  files: '<path d="M8 3h8l4 4v13H8zM4 7v14h11M16 3v5h4"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  folder: '<path d="M3 7V5h6l2 2h10v13H3z"/>',
  square: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m9 15 1-4 7-7 3 3-7 7z"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon); });
const escapeText = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const demoConnections = [
  { id:'c1', host:'api.anthropic.com', source:'Claude', time:'14:32:18', sent:'12.4 KB', received:'84.6 KB', route:'proxy', state:'open', duration:'18 秒', port:'443' },
  { id:'c2', host:'chatgpt.com', source:'Codex', time:'14:32:12', sent:'8.2 KB', received:'36.1 KB', route:'proxy', state:'open', duration:'24 秒', port:'443' },
  { id:'c3', host:'registry.npmjs.org', source:'Tavro（执行器）', time:'14:31:58', sent:'1.6 KB', received:'126 KB', route:'proxy', state:'completed', duration:'2 秒', port:'443' },
  { id:'c4', host:'intranet.example.com', source:'Tavro（浏览器）', time:'14:31:46', sent:'2.1 KB', received:'9.8 KB', route:'direct', state:'completed', duration:'1 秒', port:'443' },
  { id:'c5', host:'telemetry.example.com', source:'Tavro（窗口）', time:'14:31:39', sent:'0 B', received:'0 B', route:'blocked', state:'blocked', duration:'0 秒', port:'443' },
  { id:'c6', host:'github.com', source:'Tavro（主进程）', time:'14:31:20', sent:'4.2 KB', received:'18.9 KB', route:'proxy', state:'completed', duration:'1 秒', port:'443' },
  { id:'c7', host:'127.0.0.1', source:'Tavro（工具）', time:'14:30:58', sent:'680 B', received:'2.4 KB', route:'direct', state:'completed', duration:'1 秒', port:'3000' },
  { id:'c8', host:'images.example.com', source:'Tavro（生图）', time:'14:30:12', sent:'3.2 KB', received:'0 B', route:'proxy', state:'failed', duration:'10 秒', port:'443' }
];
const systemConnections = [{id:'s1',host:'203.0.113.24',port:'443',source:'示例浏览器 · PID 2048',time:'14:32:18',sent:'16 KB',received:'96 KB',route:'unknown',state:'open',duration:'未知'}];
const state = { page:'monitor', scenario:'normal', expanded:new Set(['c1']), flagged:new Set(), paused:false, filter:'', scope:'app', route:'all', direct:['intranet.example.com','*.corp.example.com'], blocked:['telemetry.example.com'], manualProxy:'', takeover:true };
const routeNames = {proxy:'代理',direct:'直连',blocked:'已拦截',unknown:'未知'};
const stateNames = {open:'进行中',completed:'已结束',failed:'失败',blocked:'已拦截'};

function renderConnections() {
  const system = state.scope === 'computer';
  let entries = state.scenario === 'empty' ? [] : system ? systemConnections : demoConnections;
  entries = entries.filter((entry) => `${entry.host} ${entry.source}`.toLowerCase().includes(state.filter.toLowerCase()) && (state.route === 'all' || (state.route === 'flagged' ? state.flagged.has(entry.id) : entry.route === state.route)));
  $('#connections').innerHTML = entries.length ? entries.map((entry) => {
    const open = state.expanded.has(entry.id), flagged = state.flagged.has(entry.id);
    const routeText = entry.route === 'proxy' ? '经过上游代理' : entry.route === 'direct' ? '不经过 Tavro 上游代理' : entry.route === 'blocked' ? '命中拦截地址规则' : '系统采样未提供路线';
    return `<article class="connection${open?' is-open':''}" data-connection="${entry.id}"><div class="connection-line"><button class="connection-toggle" data-expand="${entry.id}" aria-expanded="${open}" aria-controls="details-${entry.id}"><span class="status-dot ${entry.state}"></span><span class="connection-text"><span class="domain">${entry.host}${entry.port!=='443'?':'+entry.port:''}</span><span class="meta">${entry.source} · ${entry.time} · ↑ ${entry.sent} ↓ ${entry.received}</span></span><span class="badge ${entry.route}">${routeNames[entry.route]}</span><span class="connection-chevron">${icon('chevron')}</span></button><button class="flag" data-flag="${entry.id}" aria-label="${flagged?'取消标记':'标记'} ${entry.host}" aria-pressed="${flagged}">${icon('flag')}</button></div><div class="connection-details" id="details-${entry.id}" ${open?'':'hidden'}><dl><dt>域名</dt><dd class="mono">${entry.host}</dd><dt>端口</dt><dd>${entry.port}</dd><dt>发起者</dt><dd>${entry.source}</dd><dt>路线</dt><dd>${routeText}</dd><dt>${system?'首次观察':'开始'}</dt><dd>11月29日 ${entry.time}</dd><dt>持续</dt><dd>${entry.duration}</dd><dt>数据</dt><dd>发送 ${entry.sent}，接收 ${entry.received}</dd><dt>状态</dt><dd${entry.state==='failed'?' class="blocked"':''}>${stateNames[entry.state]}${entry.state==='failed'?' · 连接上游超时':''}</dd></dl><button class="ask-ai" data-explain="${entry.id}">${icon('spark')}问问 AI 这是做什么的</button></div></article>`;
  }).join('') : '<div class="empty-state"><p>没有匹配的连接</p><p>有新的应用连接时会显示在这里。</p></div>';
  $('#connection-count').textContent = `${entries.length} 条`;
  $('#monitor-status').textContent = state.paused ? '已暂停列表刷新' : system ? '本机观察 · 路线可能未知' : '仅展示 Tavro 相关连接';
  $('#monitor-notice').hidden = state.scenario !== 'sampling-error';
  if (state.scenario === 'sampling-error') $('#monitor-notice').innerHTML = '采样失败，保留上一份记录。<br><button data-retry>重试采样</button>';
}
function setPage(page) {
  state.page = page;
  $('#settings-view').hidden = page !== 'settings';
  document.querySelectorAll('[data-page]').forEach((button) => button.setAttribute('aria-pressed',String(button.dataset.page === page)));
  $('#review-caption').textContent = page === 'settings' ? '沿用 Muyu 的连接方式、网络接管、直连地址和拦截地址；高级设置承接 Tavro 现有能力。' : '沿用 Muyu 的两行连接、路线标签、独立标记与展开详情；筛选和设置为 Tavro 补充入口。';
}
function renderSettings() {
  const missing = state.scenario === 'missing';
  $('#proxy-state').textContent = missing ? '未找到可用代理' : state.manualProxy ? `使用手动代理：${state.manualProxy}` : '通过系统代理：127.0.0.1:7890';
  $('#proxy-help').textContent = missing ? state.takeover ? '未获准直连的受管请求将被拦截。打开代理软件后重新检测。' : '接管已关闭，普通请求可以直接连接。' : '自动检查系统代理、环境配置和本机代理软件。';
  for (const type of ['direct','blocked']) {
    $(`#${type}-rules`).innerHTML = state[type].map((host,index)=>`<li><span class="rule-host">${escapeText(host)}</span><button class="icon-button" data-remove="${type}:${index}" aria-label="删除${type==='direct'?'直连':'拦截'}地址 ${escapeText(host)}">${icon('x')}</button></li>`).join('');
  }
}
function addRule(type,event) {
  event.preventDefault();
  const value=$(`#${type}-input`).value.trim().toLowerCase().replace(/\.$/,'');
  const host=value.replace(/^\*\./,'');
  const valid=host.length<=253 && host.includes('.') && host.split('.').every((part)=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part));
  const error=!valid?'输入域名或 *.域名，不包含协议、路径或端口。':state[type].includes(value)?'这条地址规则已存在。':state[type==='direct'?'blocked':'direct'].includes(value)?'该地址已在另一组规则中，请先移除冲突规则。':'';
  $(`#${type}-error`).textContent=error;
  $(`#${type}-input`).setAttribute('aria-invalid',String(Boolean(error)));
  if(error)return;
  state[type]=[...state[type],value];
  $(`#${type}-input`).value='';
  $('#save-status').textContent='示例规则已更新；没有修改真实网络配置。';
  renderSettings();
}
document.addEventListener('click',(event)=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.page)setPage(button.dataset.page);
  if(button.dataset.expand){const id=button.dataset.expand;state.expanded.has(id)?state.expanded.delete(id):state.expanded.add(id);renderConnections();$(`[data-expand="${id}"]`).focus();}
  if(button.dataset.flag){const id=button.dataset.flag;state.flagged.has(id)?state.flagged.delete(id):state.flagged.add(id);renderConnections();$(`[data-flag="${id}"]`)?.focus();}
  if(button.dataset.explain){const entry=[...demoConnections,...systemConnections].find((item)=>item.id===button.dataset.explain);$('#chat-draft').value=`请解释这条连接的可能用途，并区分已观测事实与推测。\n域名：${entry.host}:${entry.port}\n发起者：${entry.source}\n路线：${routeNames[entry.route]}\n状态：${stateNames[entry.state]}\n数据：发送 ${entry.sent}，接收 ${entry.received}\n（原型示例数据，未发送）`;$('#chat-draft').focus();$('#review-caption').textContent='示例连接摘要已填入对话草稿；没有发送消息，也没有调用模型。';}
  if(button.dataset.remove){const [type,index]=button.dataset.remove.split(':');state[type]=state[type].filter((_,i)=>i!==Number(index));renderSettings();$('#save-status').textContent='示例规则已移除；没有修改真实网络配置。';}
  if(button.hasAttribute('data-retry')){state.scenario='normal';$('#scenario').value='normal';renderConnections();renderSettings();}
});
['panel-settings','sidebar-settings'].forEach((id)=>$(`#${id}`).onclick=()=>setPage('settings'));
$('#close-settings').onclick=()=>setPage('monitor');
$('#close-monitor').onclick=()=>{$('#network-panel').hidden=true;state.expanded.clear();};
$('.open-monitor').onclick=()=>{$('#network-panel').hidden=false;renderConnections();};
$('#show-filter').onclick=()=>{const open=$('#filter-area').hidden;$('#filter-area').hidden=!open;$('#show-filter').setAttribute('aria-expanded',String(open));if(open)$('#connection-filter').focus();};
$('#connection-filter').oninput=(event)=>{state.filter=event.target.value;renderConnections();};
$('#scope').onchange=(event)=>{state.scope=event.target.value;state.expanded.clear();renderConnections();};
$('#route').onchange=(event)=>{state.route=event.target.value;renderConnections();};
$('#pause').onclick=()=>{state.paused=!state.paused;$('#pause').textContent=state.paused?'继续刷新':'暂停刷新';$('#pause').setAttribute('aria-pressed',String(state.paused));renderConnections();};
$('#theme').onclick=()=>{const dark=document.documentElement.dataset.theme==='dark';document.documentElement.dataset.theme=dark?'light':'dark';$('#theme').setAttribute('aria-label',dark?'切换深色主题':'切换浅色主题');};
$('#density').onclick=()=>{const comfortable=document.documentElement.dataset.density!=='comfortable';document.documentElement.dataset.density=comfortable?'comfortable':'reference';$('#density').textContent=comfortable?'Tavro 大字号':'Muyu 原始密度';$('#density').setAttribute('aria-pressed',String(comfortable));};
$('#scenario').onchange=(event)=>{state.scenario=event.target.value;renderConnections();renderSettings();};
$('#manual-toggle').onclick=()=>{const open=$('#manual-proxy').hidden;$('#manual-proxy').hidden=!open;$('#manual-toggle').setAttribute('aria-expanded',String(open));if(open)$('#proxy-url').focus();};
$('#takeover').onclick=()=>{state.takeover=!state.takeover;$('#takeover').setAttribute('aria-checked',String(state.takeover));$('#save-status').textContent='示例接管状态已修改；不影响真实网络。';renderSettings();};
$('#apply-proxy').onclick=()=>{let url;try{url=new URL($('#proxy-url').value);}catch{$('#proxy-error').textContent='输入完整代理地址，例如 http://127.0.0.1:7890。';return;}if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!url.port||url.pathname!=='/'||url.search||url.hash){$('#proxy-error').textContent='此严格代理示例接受带端口的 HTTP / HTTPS 地址，不包含凭据或路径。';return;}state.manualProxy=url.origin;$('#proxy-error').textContent='';$('#save-status').textContent='示例代理地址已应用；没有实际连接该代理。';renderSettings();};
$('#detect').onclick=()=>{$('#save-status').textContent=state.scenario==='missing'?'演示结果：仍未找到代理。可切换顶部演示状态查看恢复。':'演示结果：检测到系统代理。此预览没有执行网络探测。';};
$('#direct-form').onsubmit=(event)=>addRule('direct',event);
$('#blocked-form').onsubmit=(event)=>addRule('blocked',event);
$('#claude-mode').onchange=(event)=>{$('#claude-url-wrap').hidden=event.target.value!=='proxy';};
document.addEventListener('keydown',(event)=>{if(event.key==='Escape'){if(state.page==='settings')setPage('monitor');else{$('#filter-area').hidden=true;$('#show-filter').setAttribute('aria-expanded','false');}}});
renderConnections();renderSettings();
