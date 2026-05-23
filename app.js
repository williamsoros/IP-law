const sampleText = `项目背景：市场团队计划在新品发布页面使用一张从社交媒体收集的产品场景图，并配套改写一段竞品官网中的功能介绍。

已知事实：
1. 图片来自博主公开帖子，未取得书面授权，图片中含有摄影作品、品牌包装和可识别人物。
2. 文案参考了竞品官网的三段描述，改写比例约 40%，仍保留“行业首创”“全链路智能归档”等表达。
3. 页面用于商业推广，预计投放官网、公众号和海外广告落地页。
4. 团队表示可以替换图片，但希望尽量保留功能卖点表达。
5. 尚未确认素材来源、摄影师、模特授权、商标露出和第三方平台条款。`;

const riskRules = [
  {
    name: "权属链条",
    keywords: ["未取得", "无授权", "来源不明", "社交媒体", "公开帖子", "第三方"],
    high: "缺少可追溯权属或授权文件，发布前不宜上线。",
    medium: "权属证据不完整，需要补充授权、来源记录或内部创作证明。",
    low: "材料中已有较明确的权属或内部创作信息。"
  },
  {
    name: "授权范围",
    keywords: ["商业", "广告", "官网", "公众号", "海外", "投放", "产品内嵌"],
    high: "拟使用范围较广，授权需覆盖渠道、地域、期限、改编和转授权。",
    medium: "使用范围存在商业或多渠道因素，需核对许可条款。",
    low: "使用范围相对有限，但仍应留存许可边界。"
  },
  {
    name: "第三方素材",
    keywords: ["图片", "视频", "音乐", "字体", "人物", "商标", "品牌", "包装", "竞品"],
    high: "素材牵涉多类第三方权益，建议替换或逐项取得许可。",
    medium: "存在第三方元素，需要逐项识别并确认可用性。",
    low: "未明显发现第三方素材信号。"
  },
  {
    name: "表达相似性",
    keywords: ["改写", "参考", "复制", "保留", "竞品", "相似", "摘录"],
    high: "与既有表达存在实质性相似风险，建议重写到事实性描述层面。",
    medium: "存在参考既有文本的迹象，需要比对原文并降低表达相似性。",
    low: "未明显发现复制或改写他人表达的信号。"
  },
  {
    name: "人格权/肖像",
    keywords: ["人物", "肖像", "可识别", "模特", "姓名", "声音"],
    high: "含可识别人物且拟商业使用，应取得肖像/模特授权。",
    medium: "可能涉及人格权益，需要确认识别性和授权状态。",
    low: "未明显发现人格权益信号。"
  },
  {
    name: "AI 生成内容",
    keywords: ["AI", "生成", "模型", "提示词", "训练", "Midjourney", "Stable Diffusion"],
    high: "AI 来源和训练/输出许可不清，需核验平台条款与可商用性。",
    medium: "涉及 AI 生成内容，应留存提示词、生成记录和平台条款。",
    low: "未明显发现 AI 生成内容信号。"
  }
];

const elements = {
  workType: document.querySelector("#workType"),
  useCase: document.querySelector("#useCase"),
  jurisdiction: document.querySelector("#jurisdiction"),
  material: document.querySelector("#material"),
  runReview: document.querySelector("#runReview"),
  clearReview: document.querySelector("#clearReview"),
  loadSample: document.querySelector("#loadSample"),
  memoOutput: document.querySelector("#memoOutput"),
  promptOutput: document.querySelector("#promptOutput"),
  riskMatrix: document.querySelector("#riskMatrix"),
  scoreValue: document.querySelector("#scoreValue"),
  scoreRing: document.querySelector("#scoreRing"),
  riskLabel: document.querySelector("#riskLabel"),
  riskSummary: document.querySelector("#riskSummary"),
  copyMemo: document.querySelector("#copyMemo"),
  toast: document.querySelector("#toast")
};

elements.material.value = sampleText;

function getSelectedChecks() {
  return Array.from(document.querySelectorAll(".checks input:checked")).map((item) => item.value);
}

function countKeywordHits(text, keywords) {
  return keywords.reduce((total, keyword) => {
    return total + (text.toLowerCase().includes(keyword.toLowerCase()) ? 1 : 0);
  }, 0);
}

function scoreRisk(text, rule) {
  const hits = countKeywordHits(text, rule.keywords);
  if (hits >= 3) return { level: "high", points: 18, note: rule.high };
  if (hits >= 1) return { level: "medium", points: 10, note: rule.medium };
  return { level: "low", points: 4, note: rule.low };
}

function buildReview() {
  const text = elements.material.value.trim();
  if (!text) {
    elements.material.focus();
    return;
  }

  const selectedChecks = getSelectedChecks();
  const contextText = [
    text,
    elements.workType.value,
    elements.useCase.value,
    elements.jurisdiction.value,
    selectedChecks.join(" ")
  ].join(" ");

  const rows = riskRules.map((rule) => {
    const risk = scoreRisk(contextText, rule);
    return { ...rule, ...risk };
  });

  const score = Math.min(100, rows.reduce((sum, row) => sum + row.points, 0));
  const tier = score >= 66 ? "高风险" : score >= 38 ? "中风险" : "低风险";
  const color = score >= 66 ? "var(--red)" : score >= 38 ? "var(--amber)" : "var(--accent)";
  const angle = Math.round(score * 3.6);

  elements.scoreValue.textContent = String(score);
  elements.scoreRing.style.background = `conic-gradient(${color} 0deg, ${color} ${angle}deg, var(--line) ${angle}deg, var(--line) 360deg)`;
  elements.riskLabel.textContent = tier;
  elements.riskSummary.textContent = makeRiskSummary(tier, rows);

  renderMemo(rows, score, tier, selectedChecks);
  renderMatrix(rows);
  renderPrompt(rows, selectedChecks);
}

function makeRiskSummary(tier, rows) {
  const highItems = rows.filter((row) => row.level === "high").map((row) => row.name);
  if (highItems.length) {
    return `${tier}：重点卡点为 ${highItems.join("、")}。建议在取得证据或替换素材前暂停外部发布。`;
  }
  const mediumItems = rows.filter((row) => row.level === "medium").map((row) => row.name);
  return `${tier}：主要需补强 ${mediumItems.join("、") || "授权记录"}，完成比对和留痕后再进入发布审批。`;
}

function renderMemo(rows, score, tier, selectedChecks) {
  const highRows = rows.filter((row) => row.level === "high");
  const mediumRows = rows.filter((row) => row.level === "medium");
  const nextSteps = [
    "建立素材来源表：文件名、来源 URL、作者/权利人、许可条款、取得日期、授权范围。",
    "对外部文本做逐句比对，保留事实性信息，重写具有独创表达的句式。",
    "对图片、人物、商标、字体、音乐等元素逐项出具可用性结论。",
    "发布前由业务负责人确认替换方案或授权补齐路径。"
  ];

  elements.memoOutput.classList.remove("empty-state");
  elements.memoOutput.innerHTML = `
    <article class="memo-section">
      <h3>一、初步结论</h3>
      <p>针对 ${elements.jurisdiction.value} 法域下的“${elements.workType.value}”用于“${elements.useCase.value}”，本原型给出的版权风险评分为 ${score}/100，结论为 ${tier}。</p>
      <p>${highRows.length ? "不建议直接上线，应先处理高风险事项。" : "可以进入下一轮事实核验和发布审批。"}</p>
    </article>
    <article class="memo-section">
      <h3>二、主要风险</h3>
      <ul>
        ${[...highRows, ...mediumRows].map((row) => `<li><strong>${row.name}：</strong>${row.note}</li>`).join("")}
      </ul>
    </article>
    <article class="memo-section">
      <h3>三、补证清单</h3>
      <ul>
        <li>权利人或授权方身份、授权链条、授权期限、地域、渠道、改编权和转授权范围。</li>
        <li>原始作品与拟发布版本的比对记录，包括相似表达、剪裁、改写和二次创作说明。</li>
        <li>与 ${selectedChecks.join("、") || "版权合规"} 相关的业务确认和审批记录。</li>
      </ul>
    </article>
    <article class="memo-section">
      <h3>四、建议动作</h3>
      <ul>${nextSteps.map((step) => `<li>${step}</li>`).join("")}</ul>
    </article>
    <article class="memo-section">
      <h3>五、律师复核提示</h3>
      <p>本结果是原型化审查输出，不构成法律意见。正式使用时应接入真实材料、原始授权文件、相似性比对证据，并由律师确认法域和事实假设。</p>
    </article>
  `;
}

function renderMatrix(rows) {
  elements.riskMatrix.innerHTML = rows.map((row) => `
    <div class="risk-row">
      <strong>${row.name}</strong>
      <span class="badge ${row.level}">${levelText(row.level)}</span>
      <span>${row.note}</span>
    </div>
  `).join("");
}

function renderPrompt(rows, selectedChecks) {
  const prompt = `你是 Claude for legal 中的版权审核助手。请基于以下事实做版权审核，输出给律师复核的工作底稿。

【法域】
${elements.jurisdiction.value}

【作品类型】
${elements.workType.value}

【拟使用方式】
${elements.useCase.value}

【审核重点】
${selectedChecks.join("、") || "版权合规"}

【待审核事实】
${elements.material.value.trim()}

【请按以下结构输出】
1. 初步结论：高/中/低风险，并说明关键原因。
2. 权属链条：识别权利人、授权方、授权缺口和证据缺口。
3. 授权范围：核查地域、期限、渠道、商业用途、改编、转授权。
4. 第三方权益：图片、人物、商标、字体、音乐、代码、平台条款。
5. 相似性与可替代方案：列出需要比对的表达或素材，提出重写/替换建议。
6. 补证清单：逐项列出业务方需要提供的文件。
7. 律师复核问题：列出正式出具意见前必须确认的问题。

【当前原型识别的风险维度】
${rows.map((row) => `- ${row.name}：${levelText(row.level)}，${row.note}`).join("\n")}`;

  elements.promptOutput.textContent = prompt;
}

function levelText(level) {
  if (level === "high") return "高";
  if (level === "medium") return "中";
  return "低";
}

function switchTab(button) {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab === button);
    tab.setAttribute("aria-selected", tab === button ? "true" : "false");
  });

  document.querySelectorAll(".view").forEach((view) => view.classList.remove("active-view"));
  document.querySelector(`#${button.dataset.view}View`).classList.add("active-view");
}

function clearReview() {
  elements.material.value = "";
  elements.memoOutput.classList.add("empty-state");
  elements.memoOutput.innerHTML = "<p>还没有生成结果。</p>";
  elements.riskMatrix.innerHTML = "";
  elements.promptOutput.textContent = "";
  elements.scoreValue.textContent = "--";
  elements.scoreRing.style.background = "conic-gradient(var(--line) 0deg, var(--line) 360deg)";
  elements.riskLabel.textContent = "等待审核";
  elements.riskSummary.textContent = "录入材料后生成版权风险画像、证据缺口和处理建议。";
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.setTimeout(() => elements.toast.classList.remove("show"), 1400);
}

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => switchTab(button));
});

elements.loadSample.addEventListener("click", () => {
  elements.material.value = sampleText;
  showToast("已载入示例");
});

elements.runReview.addEventListener("click", buildReview);
elements.clearReview.addEventListener("click", clearReview);

elements.copyMemo.addEventListener("click", async () => {
  const text = elements.memoOutput.innerText.trim();
  if (!text || text === "还没有生成结果。") return;
  await navigator.clipboard.writeText(text);
  showToast("备忘录已复制");
});

buildReview();
