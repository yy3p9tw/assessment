// 季別設定：填表頁與彙整總覽共用。
//
// 換季時：
// 1. 在 QUARTERS 新增一季（名單照當季人員）
// 2. 把 CURRENT_QUARTER 改成新的那一季
// 3. 記得一併修改 index.html / overview.html <head> 裡的 meta 說明文字（連結預覽用）
//
// 舊資料（Q3 以前送出的）沒有 quarter 欄位，一律視為 LEGACY_QUARTER。
// 副理／業務／經理／部長級與主管不適用季考核制度，不列入名單。

export const CURRENT_QUARTER = "2026Q4";
export const LEGACY_QUARTER = "2026Q3";

export const QUARTERS = {
  "2026Q3": {
    label: "2026年Q3",
    short: "Q3",
    rosters: {
      "運輸課": ["謝玄德", "郭展男", "吳冠儀"],
      "倉儲管理": ["石位澤", "康庭維", "林旭彬", "江秀如"],
      "會計課": ["李冠霖", "許嘉樺", "李柏蓉"],
      "業務助理": ["于崇銘"],
      "生產製造課": ["蔡文斌", "葉建順", "王誌光", "賴嬿軫", "江阿朵", "阮文世", "鄧陳維天", "阮海登", "鄧文怡"],
      "品保課": ["溫家銘", "許棕荃"],
    },
  },
  "2026Q4": {
    label: "2026年Q4",
    short: "Q4",
    rosters: {
      "運輸課": ["謝玄德", "郭展男", "吳冠儀"],
      "倉儲管理": ["石位澤", "康庭維", "林旭彬", "顏瑞宏"],
      "會計課": ["李冠霖", "許嘉樺", "李柏蓉", "陳佩珍"],
      "業務助理": ["于崇銘", "苗嘉燊"],
      "生產製造課": ["蔡文斌", "葉建順", "王誌光", "賴嬿軫", "江阿朵", "阮文世", "鄧陳維天", "阮海登", "鄧文怡", "阮文興", "任有州"],
      "品保課": ["溫家銘"],
    },
  },
};

export function quarterOf(record) {
  return record?.quarter || LEGACY_QUARTER;
}

// 依季別把名單套進各部門的 roster（評分項目不變）
export function applyRoster(categories, quarterId) {
  const rosters = QUARTERS[quarterId]?.rosters || {};
  Object.keys(categories).forEach(dept => {
    categories[dept].roster = (rosters[dept] || []).map(name => ({ name }));
  });
}
