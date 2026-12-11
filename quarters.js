// 季別設定：填表頁、彙整總覽、後台共用。
//
// 設定存在 Firestore：
//   config/app               { currentQuarter, passwordHash }
//   quarterConfigs/{季別}     { label, short, departments: [{ name, criteria, roster }], bands }
// 資料庫裡沒有的季別／欄位，用下面的內建預設值。換季、改題目、改名單、改獎金級距，
// 都在後台 admin.html 操作，不需要改程式。
//
// 修改這個檔案後，請把 index.html／overview.html／admin.html 裡 "./quarters.js?v=N" 的 N 加 1，
// 否則瀏覽器可能沿用快取的舊版（GitHub Pages 快取 10 分鐘）。
//
// 舊資料（Q3 以前送出的）沒有 quarter 欄位，一律視為 LEGACY_QUARTER。

import { doc, getDoc, getDocs, collection } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

export const DEFAULT_CURRENT_QUARTER = "2026Q4";
export const LEGACY_QUARTER = "2026Q3";
export const DEFAULT_PASSWORD = "0000";

export const DEPT_EVALUATOR = "部門直屬主管";
export const MGMT_EVALUATOR = "管理部";

const MGMT_ITEMS = [
  { key: "attendance", text: "出勤紀律(遲退、曠、事假及未依規打卡等可歸責情形)", weight: 5, evaluator: MGMT_EVALUATOR },
  { key: "culture", text: "對公司組織文化的理解，對公司政策推行配合度，遵守內規、積極參與公司教育訓練、職安等", weight: 25, evaluator: MGMT_EVALUATOR },
];

const D = (key, text, weight) => ({ key, text, weight, evaluator: DEPT_EVALUATOR });

// 各部門評分項目（來源：考核2026.xlsx）
const DEFAULT_CRITERIA = {
  "運輸課": [
    D("c1", "出車前是否確實核對出貨單、簽單與實物數量/品項，無遺漏", 15),
    D("c2", "路線規劃與運輸效率-評估運輸作業的準點率(實際出發/到達時間與預定時間之比較)", 15),
    D("c3", "評估貨物抵達狀態及運送過程中失誤或損壞的比例", 9),
    D("c4", "作業與駕駛安全 -是否發生安全事故，是否遵守交通規則，及相關安全紀錄", 9),
    D("c5", "紀錄與回報完整性-落實到貨拍照回報、客戶滿意度、團隊合作與任務完成", 12),
    D("c6", "車輛維護與保養及應急處理能力(評估司機遇到事故、貨物損壞、客戶異常要求等應變能力)", 10),
  ],
  "倉儲管理": [
    D("c1", "與各部門協調能力、團隊合作、壓力下的情緒控管", 12),
    D("c2", "訂單處理時間、突發訂單處理、出貨錯誤率，入庫/出庫單、ERP系統資料準確性", 12),
    D("c3", "盤點庫存準確性、周轉率、損壞或逾期通報及追蹤", 15),
    D("c4", "人員調度與工作效率(突發事件應變能力、整體工作效率)", 11),
    D("c5", "凍庫/倉庫整潔、空間利用率、安全規範遵守", 10),
    D("c6", "設備操作與維護(堆高機或搬運工具的操作與維護)", 10),
  ],
  "會計課": [
    D("c1", "憑證、帳目完整性，現金收支及會計科目使用正確性，帳務調整或返工次數", 11),
    D("c2", "會計原則理解、內控遵循、會計系統（如鼎新軟體）操作熟練度，職能訓練與持續學習", 11),
    D("c3", "臨時任務完成率、規定時間內完成工作次數、問題發現與流程改善建議", 11),
    D("c4", "與其他部門協作能力、日常工作態度、團隊合作表現", 10),
    D("c5", "財務資料保密、合規遵循及風險控制意識", 12),
    D("c6", "財務報表準確性、分析解讀能力及問題判斷能力", 15),
  ],
  "業務助理": [
    D("c1", "工作( 表現 )執行能力、文書處理準確率(出錯次數)與時效", 12),
    D("c2", "訂單處理效率、庫存準確性、（電子/紙本資料是否清楚、分類正確）", 12),
    D("c3", "是否主動提出改善流程或建議", 15),
    D("c4", "跨部門協作（是否能主動聯繫回報與追蹤、有效協調）、團隊合作關係", 11),
    D("c5", "內部行政流程執行效率（請購、報修、訂餐彙整等）", 10),
    D("c6", "多技能掌握與彈性應變能力(支援能力、臨時任務)", 10),
  ],
  "生產製造課": [
    D("c1", "工作執行能力與態度(遵守操作流程、品質意識、完成日常工作任務)", 11),
    D("c2", "生產(操作熟練度、產量完成率、產品合格率、效率)", 11),
    D("c3", "臨時任務完成率、規定時間內完成工作次數、問題發現與流程改善建議", 11),
    D("c4", "主動性與問題改善能力(臨時任務完成、問題發現、改善建議與落實成效)", 10),
    D("c5", "工作環境與安全遵守(服裝儀容、場區整潔、設備操作安全、防護措施遵守)", 12),
    D("c6", "職能訓練與持續學習(必修課程完成、技能提升、學習意識與實務應用)", 15),
  ],
  "品保課": [
    D("c1", "遵守食品安全法規、作業標準、內部稽核通過率及不符點發生次數", 12),
    D("c2", "實驗室整潔、檢驗準確性、檢驗效率、檢測設備操作熟練度", 12),
    D("c3", "發現食品或生產異常問題、提出改善建議及改進落實成效", 15),
    D("c4", "臨時任務完成率、工作效率及問題回報速度", 11),
    D("c5", "持續學習、職能訓練完成度、食品安全與檢驗方法掌握程度", 10),
    D("c6", "檢驗紀錄、稽核表及異常處理單的完整性與準確性", 10),
  ],
};

// 考核獎金級距（cls：good 綠／warn 黃／bad 紅）
const DEFAULT_BANDS = [
  { label: "特優", min: 98, bonus: 6000, cls: "good" },
  { label: "優", min: 95, bonus: 4500, cls: "good" },
  { label: "甲", min: 82, bonus: 3000, cls: "good" },
  { label: "乙", min: 70, bonus: 2200, cls: "warn" },
  { label: "丙", min: 60, bonus: 1200, cls: "warn" },
  { label: "丁", min: 0, bonus: 0, cls: "bad" },
];

// 副理／業務／經理／部長級與主管不適用季考核制度，不列入名單。
const DEFAULT_ROSTERS = {
  "2026Q3": {
    "運輸課": ["謝玄德", "郭展男", "吳冠儀"],
    "倉儲管理": ["石位澤", "康庭維", "林旭彬", "江秀如"],
    "會計課": ["李冠霖", "許嘉樺", "李柏蓉"],
    "業務助理": ["于崇銘"],
    "生產製造課": ["蔡文斌", "葉建順", "王誌光", "賴嬿軫", "江阿朵", "阮文世", "鄧陳維天", "阮海登", "鄧文怡"],
    "品保課": ["溫家銘", "許棕荃"],
  },
  "2026Q4": {
    "運輸課": ["謝玄德", "郭展男", "吳冠儀"],
    "倉儲管理": ["石位澤", "康庭維", "林旭彬", "顏瑞宏"],
    "會計課": ["李冠霖", "許嘉樺", "李柏蓉", "陳佩珍"],
    "業務助理": ["于崇銘", "苗嘉燊"],
    "生產製造課": ["蔡文斌", "葉建順", "王誌光", "賴嬿軫", "江阿朵", "阮文世", "鄧陳維天", "阮海登", "鄧文怡", "阮文興", "任有州"],
    "品保課": ["溫家銘"],
  },
};

// ---------- helpers ----------

const clone = (v) => JSON.parse(JSON.stringify(v));

export function parseQuarterId(id) {
  const m = /^(\d{4})Q([1-4])$/.exec(id || "");
  return m ? { year: Number(m[1]), q: Number(m[2]) } : null;
}

export function nextQuarterId(id) {
  const p = parseQuarterId(id);
  if (!p) return null;
  return p.q === 4 ? `${p.year + 1}Q1` : `${p.year}Q${p.q + 1}`;
}

export function quarterLabels(id) {
  const p = parseQuarterId(id);
  return p ? { label: `${p.year}年Q${p.q}`, short: `Q${p.q}` } : { label: id, short: id };
}

export function sortQuarterIds(ids) {
  return ids.slice().sort();
}

export function defaultQuarterConfig(id) {
  const rosters = DEFAULT_ROSTERS[id] || DEFAULT_ROSTERS[DEFAULT_CURRENT_QUARTER];
  return {
    ...quarterLabels(id),
    departments: Object.keys(DEFAULT_CRITERIA).map(name => ({
      name,
      criteria: clone([...DEFAULT_CRITERIA[name], ...MGMT_ITEMS]),
      roster: [...(rosters[name] || [])],
    })),
    bands: clone(DEFAULT_BANDS),
  };
}

function normalizeQuarterConfig(id, raw) {
  const base = defaultQuarterConfig(id);
  if (!raw) return base;
  return {
    label: raw.label || base.label,
    short: raw.short || base.short,
    departments: Array.isArray(raw.departments) ? raw.departments : base.departments,
    bands: Array.isArray(raw.bands) && raw.bands.length ? raw.bands : base.bands,
  };
}

// 讀取全部設定：{ currentQuarter, passwordHash, quarters: { 季別: 設定 } }
export async function loadAppConfig(db) {
  const quarters = {};
  Object.keys(DEFAULT_ROSTERS).forEach(id => { quarters[id] = defaultQuarterConfig(id); });
  let app = {};

  // 讀不到設定（例如安全規則尚未開放）時用內建預設值，避免填表頁、總覽頁整個壞掉
  let readError = null;
  if (db) {
    const [appRes, qRes] = await Promise.allSettled([
      getDoc(doc(db, "config", "app")),
      getDocs(collection(db, "quarterConfigs")),
    ]);
    if (appRes.status === "fulfilled") {
      if (appRes.value.exists()) app = appRes.value.data();
    } else readError = appRes.reason;
    if (qRes.status === "fulfilled") {
      qRes.value.forEach(d => { quarters[d.id] = normalizeQuarterConfig(d.id, d.data()); });
    } else readError = qRes.reason;
    if (readError) console.warn("讀取考核設定失敗，改用內建預設值", readError);
  }

  const currentQuarter = quarters[app.currentQuarter] ? app.currentQuarter : DEFAULT_CURRENT_QUARTER;
  return { currentQuarter, passwordHash: app.passwordHash || null, quarters, readError };
}

export function quarterOf(record) {
  return record?.quarter || LEGACY_QUARTER;
}

// 把季別設定套進頁面用的 CATEGORIES 物件（就地修改，保留部門順序）
export function applyCategories(categories, quarterConfig) {
  Object.keys(categories).forEach(k => delete categories[k]);
  (quarterConfig?.departments || []).forEach(dept => {
    categories[dept.name] = {
      criteria: dept.criteria || [],
      roster: (dept.roster || []).map(name => ({ name })),
    };
  });
}

function sortedBands(bands) {
  return (bands || []).slice().sort((a, b) => b.min - a.min);
}

export function bandOf(total, bands) {
  const list = sortedBands(bands);
  return list.find(b => total >= b.min) || list[list.length - 1] || { label: "—", cls: "pending", bonus: 0 };
}

// 例：特優 98 分以上 NT$6,000／優 95-97 NT$4,500／…／丁 59 分以下 NT$0
export function bandsFootnote(bands) {
  const list = sortedBands(bands);
  const parts = list.map((b, i) => {
    let range;
    if (i === 0) range = `${b.min} 分以上`;
    else if (i === list.length - 1) range = `${list[i - 1].min - 1} 分以下`;
    else range = `${b.min}-${list[i - 1].min - 1}`;
    return `${b.label} ${range} NT$${Number(b.bonus || 0).toLocaleString()}`;
  });
  return `考核獎金級距：${parts.join("／")}。`;
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
