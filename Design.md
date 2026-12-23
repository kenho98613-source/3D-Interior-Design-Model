# 高曦苑 3樓 304室 — 3D 室內設計可視化模型系統設計書（Design.md）

> **專案代號**：Ko Hei Court 304 — 3D Interior Design Studio  
> **目標單位**：香港九龍油塘碧雲道 5 號 高曦苑（Ko Hei Court）3樓 304室（實用面積 35.3 m² / 380 sq.ft.）  
> **設計主題**：現代簡約奶油風（Modern Minimalist Cream Style）  
> **開發原則**：「先寫好 `Design.md`、確認 UI 風格與目標模型效果，再開工編碼」  
> **文件狀態**：Phase 2 已開發。現行設計見第 12 節（v4，2026-12-23），前文為 Phase 1 設計記錄

---

## 1. 專案願景與需求追蹤矩陣（Project Vision & Requirement Traceability Matrix）

本專案旨在為 **高曦苑 3樓 304室** 打造一個高流暢度、可互動、架構可擴展的網頁版 **3D / 2D 室內設計可視化模型**。業主可在實際裝修動工前一年，於瀏覽器內以 3D 全景、2D 平面及第一身視角自由檢視空間尺度，透過可插拔的傢俬外掛（Furniture Plugin）與傢俬目錄（Furniture Catalog）即時替換及自由擺放傢俬，同時從系統底層嚴格鎖定官方 Framing Plan 結構，確保所有設計方案 100% 符合香港居屋裝修規範並能無縫銜接一年後的落地裝修。

### 需求追蹤矩陣（6 大核心功能 ＋ 專案交付目標）

| 需求編號 | 用戶原始需求 | 系統架構對應模組 | 驗收準則（Acceptance Criteria） | 關聯文件 / 負責角色 |
| :--- | :--- | :--- | :--- | :--- |
| **REQ-01** | **3D / 2D 的切換制** | `CameraRigController`（透視 3D 相機 ↔ 正交 2D 頂視相機平滑切換） | 點擊切換掣可在 600ms 內以緩動動畫切換至 2D 平面圖或 3D 透視圖，且 2D 模式下隱藏天花並標示房間名稱與尺寸標尺 | `Design.md §4` / UI & 3D 引擎組 |
| **REQ-02** | **畫面要絲滑移** | 60fps 渲染管線、`dampingFactor` 阻尼控制、幾何體 Instancing、Frameloop 優化 | 鏡頭平移、旋轉、縮放及視角切換穩定維持 60fps（無卡頓、無瞬間跳變），支援鼠標及觸控板平滑慣性 | `Design.md §4` / 3D 引擎組 |
| **REQ-03** | **傢私 Plugin 功能 ＋ 傢私 Catalog 揀傢私換 ＋ Model 入面隨意移動傢私** | `FurniturePluginRegistry` ＋ JSON Catalog Schema ＋ `FloorPlaneTransformGizmo`（拖曳、15° 吸附旋轉、碰撞檢測） | 可透過插件介面註冊新傢俬（支援程式化參數模型與 `.glb/.gltf`）；可從 Catalog 一鍵替換/新增；在場景內可自由拖曳與旋轉且無法穿透鎖定牆身 | `Design.md §6` / 傢俬系統組 |
| **REQ-04** | **Framing Plan 入面的牆身、窗和大門唔可改動位置** | `ImmutableFramingPlanLayer`（`locked: true` 唯讀結構資料層 ＋ 碰撞邊界盒） | 所有結構牆、外窗、大門與 VBK 預製廚廁在 UI 及 3D 互動中均不可選取移動、刪除或修改座標，並顯示結構鎖定標記；僅允許編輯傢俬與訂造牆櫃層 | `Design.md §3, §5`、`docs/framing-plan-analysis.md` |
| **REQ-05** | **1 主人房 ＋ 1 單人房 ＋ 1 客廳用牆櫃打造的工人姐姐房 ＋ 現代簡約奶油風** | 空間分區配置 ＋ PBR 奶油風材質與 3000K 暖白間接燈槽光照系統 | 模型準確呈現三大功能區（主人房 / 單人房 / 門側牆櫃工人姐姐房），整體 60/30/10 奶油原木色調、條子木飾面、圓角電視櫃及柔和光影還原參考圖美感 | `Design.md §3, §7`、`docs/framing-plan-analysis.md` |
| **REQ-06** | **第一身視角進入房間** | `FirstPersonWalkthroughController`（1.6m 人眼高度、WASD/方向鍵 ＋ 拖曳轉向、膠囊碰撞體、房間快速傳送） | 支援第一身視角無縫進出客廳、主人房、單人房及工人姐姐房，穿過門洞不卡死，不會穿牆出界 | `Design.md §4.3` / 3D 引擎組 |
| **REQ-07** | **至少 3 個不同風格的 Model UI ＋ 圖片展示** | 3 套差異化 UI 視覺提案及目標 3D 渲染效果圖 | 提供 3 款風格截然不同的 UI 設計圖與優劣比較，供業主在開工編碼前拍板選型 | `Design.md §8`、`docs/ui-proposals.md`、`docs/concepts/*` |
| **REQ-08** | **1 年後對房屋作出裝修的實行方案** | 12 個月香港居屋裝修路線圖、預算分項與合規風險清單 | 涵蓋 3D 定稿、收樓驗樓度尺、房署/管理處合規、招標比價、施工工序、驗收除甲醛及預算範圍 | `Design.md §10`、`docs/renovation-roadmap-1yr.md` |

---

## 2. Swarm 協作架構與角色分工（Swarm Architecture & Division of Labor）

本專案採用 **Antigravity 作為總協調者（Coordinator）**，調度多個 **Gemini 驅動的專業代理（Swarm Agents）** 分兩大階段平行推進，嚴格執行檔案所有權隔離（Zero Edit Conflicts）與獨立驗證把關（Independent Verification）。

```mermaid
flowchart TD
    COORD["Antigravity Coordinator<br/>總協調 / 需求拆解 / 進度把關"]

    subgraph P1["Phase 1：架構設計與視覺定稿（編碼前）"]
        FR["floorplan-researcher<br/>高曦苑 304 室 Framing Plan 調研<br/>與奶油風 Style DNA 提取"]
        UI["ui-concept-designer<br/>3 款差異化 Model UI 設計<br/>與 4 張高解析概念圖生成"]
        DA["design-architect<br/>系統架構 Design.md 撰寫<br/>與 1 年裝修方案規劃"]
        V1["verifier<br/>只讀審計：文件完整性、需求覆蓋率<br/>與所有概念圖視覺質檢"]
    end

    subgraph P2["Phase 2：3D 互動模型開發（業主確認方案後啟動）"]
        E1["core-engine-dev<br/>Vite + R3F 場景、60fps 相機系統<br/>3D/2D 切換與第一身漫遊"]
        E2["framing-geometry-dev<br/>不可改動 Framing Plan 幾何層<br/>與奶油風空間/牆櫃工人房建模"]
        E3["furniture-plugin-dev<br/>Furniture Plugin 架構、Catalog 資料庫<br/>拖曳/旋轉 Gizmo 與防穿牆碰撞"]
        E4["ui-frontend-dev<br/>按業主選定風格實作 UI 介面<br/>整合所有控制項與狀態管理"]
        V2["qa-verifier<br/>自動化建置、互動回歸測試<br/>與 60fps 視覺驗收"]
    end

    COORD --> FR & UI & DA
    FR --> DA
    UI --> DA
    DA --> V1
    V1 -->|"Phase 1 審核通過 → 業主拍板"| COORD
    COORD -->|"Phase 2 啟動"| E1 & E2 & E3 & E4
    E1 & E2 & E3 & E4 --> V2
```

### Phase 1（設計與規劃階段）分工表

| 代理名稱 | 核心職責 | 專屬交付檔案 | 依賴關係 |
| :--- | :--- | :--- | :--- |
| `coordinator` | 整合用戶需求、啟動並統籌 Swarm、向業主彙報並收集最終拍板決策 | 協調與溝通 | 全程 |
| `floorplan-researcher` | 搜尋 Google Drive 與房委會官方文件核查高曦苑 304 室 Framing Plan、結構限制，並分析參考圖奶油風 Style DNA | `docs/framing-plan-analysis.md`、`docs/reference/*.png` | 獨立平行執行 |
| `ui-concept-designer` | 設計 3 套不同風格的 3D Model UI 並生成 4 張 16:9 高清展示圖（含目標 3D 渲染效果） | `docs/ui-proposals.md`、`docs/concepts/*.png` | 獨立平行執行 |
| `design-architect` | 設計整體系統技術架構、撰寫 1 年裝修實行方案，並整合前兩者成果完成最終版 `Design.md` | `Design.md`、`docs/renovation-roadmap-1yr.md` | 整合 `floorplan-researcher` 與 `ui-concept-designer` |
| `verifier` | 獨立唯讀審查所有文檔與圖片，驗證 100% 符合用戶需求且無虛構數據或斷鏈 | 審計報告（Swarm Board） | `design-architect` 完成後執行 |

### Phase 2（系統開發階段 — 將於業主確認本 `Design.md` 後啟動）

| 代理名稱 | 核心職責 | 主要模組路徑 |
| :--- | :--- | :--- |
| `core-engine-dev` | 搭建 React + Vite + R3F 畫布、PBR 燈光/環境貼圖、3D/2D 平滑切換與第一身漫遊控制器 | `src/engine/`, `src/store/cameraStore.ts` |
| `framing-geometry-dev` | 實作 `ImmutableFramingPlanLayer`、牆/窗/門只讀幾何、VBK 廚廁、地板天花、客廳牆櫃工人姐姐房（方案 A/B 切換；v4 已改為開放式閣樓床） | `src/data/framingPlan304.json`, `src/scene/FramingLayer.tsx`, `src/scene/MillworkLayer.tsx` |
| `furniture-plugin-dev` | 實作 `FurniturePluginRegistry`、預設奶油風傢俬插件（程式化＋GLB 載入器）、拖曳/旋轉 Gizmo 與 AABB 碰撞 | `src/plugins/`, `src/scene/FurnitureLayer.tsx` |
| `ui-frontend-dev` | 按業主最終選擇的 UI 風格（Style 1 / 2 / 3 或混合版）實作完整互動介面、Catalog 抽屜、房間清單與結構鎖定提示 | `src/ui/`, `src/styles/` |
| `qa-verifier` | 執行 TypeScript 型別檢查、Vite 打包驗證、無頭瀏覽器互動與截圖驗收 | 測試腳本與視覺驗證 |

---

## 3. 單位結構調研、空間規劃與奶油風 Style DNA

> 完整官方數據來源查核、600 DPI 平面圖量度與法規分析詳見 [docs/framing-plan-analysis.md](docs/framing-plan-analysis.md)；擷取之高清官方參考圖存於 `docs/reference/ko-hei-court-3f-flat304-floorplan-600dpi.png` 與 `docs/reference/ko-hei-court-flat304-windows-ref.png`。

### 3.1 高曦苑 3樓 304室已核實官方規格與數據來源

- **資料查核結果**：已全盤檢索已連接的 Google Drive（未發現高曦苑 304 室私人圖則），並直接下載核實香港房屋委員會官方《高曦苑售樓說明書》（2025年3月5日，3/F 平面圖 p.18）及《價單編號 1》（2025年3月12日，p.18）。
- **核心官方結構數據（100% 數學閉合驗證）**：
  - **實用面積（Saleable Area）**：**35.3 m²（380 sq.ft.）**，不設露台、工作平台或窗台；室內實淨地台約 **29.60 m²（318.6 sq.ft.）**。
  - **層高與淨樓底紅線**：層與層之間高度 **2,750 mm**；樓板厚度為 `160 / 195 / 250 mm` → 鋪設飾面與批盪後**實淨樓底約 2,500–2,550 mm**（3D 模型統一採用 **`2,520 mm`** 真實建模，不虛報 2.8–3.0 m 高樓底）。
  - **主立面朝向與樓層環境**：左側主窗面向**西南偏南（SSW，約 210°–215°）**，望向 3/F 平台簷篷與園景，帶夏季午後西斜特性；位於轉移層（Transfer Plate）之上，預計關鍵日期為 **2028 年 2 月 29 日**。
  - **精確毫米結構輪廓（原點 `(X=0, Y=0)` 設於主廳左上角內牆交點）**：
    - **主廳總內闊 × 總內長**：**`6,165 × 4,525 mm`**（上左灣位 `2,875 × 2,085 mm`；浴室下開放大廳 `6,165 × 2,440 mm`；玄關 `1,650 × 1,310 mm`）。
    - **固定預製混凝土廚廁（Concrete VBK，嚴禁拆改）**：浴室 `1,470 × 2,000 mm`（85 mm 預製牆）；梗廚 `1,675 × 2,065 mm`（85 mm 下牆、配備防火門）。
    - **不可改動之 5 組窗戶與大門**：
      - **W1（~1,650 mm ＋ AC 台 #1）**與 **W2（~2,085 mm ＋ AC 台 #2）** 位於左主外牆，中間由與浴室南牆對齊的 **`250 mm` 實心窗間柱（`Y ≈ 1,910..2,155 mm`）** 自然分隔，且 **304 室不含減音窗**。
      - **W3（~478 mm，北牆 `X ≈ 1,567..2,045 mm`）** 為公契法定**不可開啟固定窗（Fixed Window）**，僅供採光、嚴禁拆除或常開。
      - **W4（浴室窗 ~495 mm）**、**W5（廚房窗 ~815 mm）** 原封保留。
      - **單位大門**：位於右側 250 mm 走廊牆 `Y ≈ 1,486..2,348 mm`（門洞寬約 **860 mm**，向室內上方玄關內開）；大門下方至南側 250 mm 主力牆形成長達 **`2,177 mm` 完整無窗實心牆段**，正是打造客廳牆櫃工人姐姐房的黃金角落。

> [!IMPORTANT]
> **誠實標註 — 尚待業主補交正式 Structural Framing Plan /《高曦苑裝修指引》/ 收樓實地雷射覆尺確認之 6 項精確數據**（開工階段可先以官方售樓書 600-DPI 毫米尺寸建模，日後取得正式圖紙即時更新 JSON）：
> 1. 天花結構橫樑／陣位深度與位置（Overhead Drop Beams）及 `160 / 195 / 250 mm` 樓板分區邊界；
> 2. 各窗戶精確窗台離地高度及窗頂高度（暫按同類居屋標準估算客廳/睡房約 `500–900 mm`）；
> 3. 實地牆身批盪及地台找平厚度誤差（約 `20–30 mm`）與門框實淨線寬；
> 4. 用戶總掣配電箱（MCB，極可能設於大門側牆）及煤氣錶／電掣之精確 `(X, Y, Z)` 座標（牆櫃必須預留免工具檢修門）；
> 5. 2 個冷氣機台安裝一拖二／一拖三變頻分體機之承重、空間及去水喉座標；
> 6. 房委會交吉時派發之《高曦苑裝修指引》核准非結構間隔示意圖。

### 3.2 推薦空間分區佈局（零 Framing Plan 改動，與參考圖 3D 縮略圖拓撲同構）

經幾何閉合驗證並比對業主參考圖右下角 3D 縮略圖，最佳方案為 **「雙窗眼鏡房 ＋ 借光通透中央客廳 ＋ 大門南側牆櫃工人姐姐房」**：

```text
          ←─────────────────────── 6,165 mm ───────────────────────→
          ┌─────────── 2,875 ──────────┬─85─┬─1,470─┬─85─┬── 1,675 ──┐ (Y=-1375)
          │                            │    │       │    │  廚 房    │
  (Y=0)   ╞═════[W3 固定窗 460]════════╪════╪[W4 窗]╪════╡  KIT      │ 2,065
          │                            │    │ 浴 室 │    │ [W5 窗]   │
  [AC#1]  │      主 人 房              │衣櫃│ BATH  │    │(VBK保留)  │
  [W1 窗] │   Master Bedroom           │550 │1470 x │    ├──[廚房門]─┤ (Y=775)
  1,650   │    2,875 × 2,085           │    │ 2000  │    │  玄 關    │
          │   (約 64.5 sq.ft.)         │    │(VBK)  │    │  Foyer    │ 1,225
 (Y=2000) █═════════(新設輕間隔/趟門)══╩════╧══[浴門]┘    │  1650x1310│
  [窗間柱] │     ┌──[電視牆+木條子+懸浮圓角地櫃]──┐        │   [大門]  ╡ (Y=1486..2348)
 (Y=2155) │     │                                │        │  向內上開 │
          │     │          中 央 客 飯 廳         │        ├───────────╡ (Y=2425)
  [W2 窗] │單人房│       Living & Dining          │        │ 牆櫃打造  │
  2,085   │Single│     2,915 × 2,440 (淨闊×淨深)  │  咖啡吧│ 工人姐姐房│
          │Bedrm │   ← 長虹/清玻璃全高折疊趟門引光 │  /儲物 │  Helper's │ 2,100
  [AC#2]  │2100x │                                │  牆櫃  │  Cabinet  │
          │2370  │    [奶油色布藝梳化 + 圓茶几]    │  立面  │  Room     │
 (Y=4525) └──────┴────────────────────────────────┴────────┴───────────┘
           ←2100→ ←────────── 2,915 ─────────────→ ←1,100─→
          [  南側 250 mm 鋼筋混凝土主力分間牆（背面：303室 / 電錶房） ]
```

> 主人房及工人姐姐房的配置已由第 12 節取代，下表及上圖保留作 Phase 1 記錄。

| 空間分區 | 淨尺寸（mm） | 淨面積 | 核心設計與採光通風策略 |
| :--- | :---: | :---: | :--- |
| **主人房（Master Bedroom）** | `2,875 × 2,085` | ~64.5 呎 | 獨享 W1 生窗＋AC#1 及北牆 W3 固定窗雙向採光，牆線對齊 `Y=2,000` 窗間柱不割窗；配 4.5'×6' 儲物地台床、靠浴室牆 550–600 mm 到頂奶油衣櫃及吊趟門 |
| **單人房（Single Bedroom）** | `2,100 × 2,370` | ~53.6 呎 | 獨享 W2 主大窗＋AC#2；面向客廳一側設**全高極窄奶白框長虹/清玻璃折疊趟門（配遮光蜂巢簾）**，日間引光通風入客廳消除「黑廳感」；內置 3'×6' 單人床、450 mm 懸浮書枱與薄身衣櫃 |
| **客廳牆櫃工人姐姐房（Wall-Cabinet Helper's Room）** | `1,100 × 2,100` | ~24.9 呎 | 善用大門南側 `2,177 mm` 實心結構牆角（零阻擋大門內開）；面向客廳整合**奶油牆櫃＋淺橡木咖啡角／茶水架**，面向玄關整合**薄身鞋櫃＋展示凹位**；強制配備頂部 300 mm 透光氣窗、超靜音換氣扇（≤28 dB）與獨立閱讀燈／插座 |
| **中央客飯廳與玄關（Living/Dining & Foyer）** | `2,915 × 2,440` + 玄關 `1,650 × 1,310` | ~99.8 呎 | 電視牆背靠浴室南牆延伸淺橡木垂直格柵＋340 mm 深圓角懸浮電視櫃；南牆配 2.0–2.1 m 奶油布藝梳化（黃金視距 ~2.1 m）；整合隱藏折疊餐枱或升降圓茶几，保持 ≥850 mm 暢通主動線 |
| **廚房與浴室（Immutable VBK）** | 廚 `1,675×2,065` / 浴 `1,470×2,000` | ~68.9 呎 | 100% 鎖定原有 VBK 混凝土箱體、喉管、防火門及 W4/W5 窗位；僅作奶油風飾面升級。浴室潔具跟 Ken 2026-12-23 的設計擺位（`src/data/bathroom.ts`），與官方圖則不同；廚房東北角無雪櫃時自動補上轉角櫃 |

#### 客廳牆櫃工人姐姐房：基於 `2,520 mm` 淨樓底之雙垂直方案（設計記錄）

> **已被取代（2026-12-23）**：業主決定移除方案 A 及固定間牆，只保留並優化方案 B 閣樓床，工人區改為開放。見第 12 節。

| 比較項目 | **方案 A（原預設，已移除）：落地全高牆櫃獨立工人房** | **方案 B（1:1 視覺還原參考圖）：上床下櫃閣樓牆櫃** |
| :--- | :--- | :--- |
| **垂直分配（淨高 2,520 mm）** | 450 mm 儲物單人床 ＋ 全高 `2,500 mm` 站立換衣區 ＋ 上方吊櫃與 300 mm 透光氣窗 | 下層 `1,450 mm` 儲物／鞋櫃茶水架 ＋ 80–100 mm 鋼木床板 ＋ 上層 `950–990 mm` 坐姿睡眠淨高（配圓角木護欄、直梯與柔紗拉簾） |
| **私隱與工程風險** | 配實心啞白趟門，私隱、安全與人體工學最佳，**風險極低** | 100% 還原參考圖標誌造型、客廳儲物量最大，但**極度受天花橫樑深度影響**（若陣深 >300 mm 則不可行） |

### 3.3 現代簡約奶油風 Style DNA（直接採樣自參考圖 `image.png`）

- **60 / 30 / 10 色彩配比**：
  - **60% 主調（奶油白與燕麥織品）**：暖光渲染下採樣 `#D8C7BA` / `#D7C8BB` / `#E3D5C8`（對應實體低光澤奶油乳膠漆 `#F2ECE4`、膚感 PET 啞光奶白櫃板 `#F4EFE8`、亞麻米白布藝 `#EAE2D8`）。
  - **30% 輔調（淺原木橡木與暖灰米）**：地板採樣 `#E0C29B`（針對高曦苑半山潮濕環境，實裝建議 **6–8 mm 淺橡木紋防潮 SPC 石塑地板**）；電視格柵、護欄與咖啡角木飾面 `#C49A70` / `#D3AE84`；圓鼓茶几暖灰米 `#C6B9A2`。
  - **10% 點綴（視覺錨點）**：焦糖赤陶絨面抱枕 `#5B2806`（實體 `#7A3B14`–`#5B2806`）、深咖黑金屬邊框與門執手 `#3B2B23`。
- **工藝與光影語彙**：`R50–R80` 圓弧防撞收角（懸空電視櫃與圓茶几）、頂天立地淺橡木垂直木條子拉高 2.5 m 樓底比例、45° 免拉手平齊牆櫃立面、雙層白紗＋奶油遮光窗簾（應對 SSW 西斜），以及全屋 **3000K 無主燈三層線性間接照明**（天花洗牆槽 ＋ 櫃內/咖啡吧層板鋁槽燈帶 ＋ 防眩射燈）。

---

## 4. 技術架構與 60fps 絲滑流暢度設計（Technical Stack & 60fps Smoothness Architecture）

### 4.1 推薦技術棧

| 層級 | 選用技術 | 選型理由 |
| :--- | :--- | :--- |
| **前端框架** | React 19 + TypeScript 5 + Vite 6 | 極速熱重載、嚴格型別約束（保障 Framing Plan 與 Furniture Plugin Schema 安全） |
| **3D 渲染引擎** | Three.js + React Three Fiber (`@react-three/fiber`) + `@react-three/drei` | 聲明式組件化管理 3D 場景樹、內建高效相機控制、陰影貼圖、環境光反射與 GLTF 載入 |
| **狀態管理** | Zustand（搭配 `subscribeWithSelector`） | 輕量無重渲染開銷；支援在 `useFrame` 迴圈內以 `getState()` 直接讀取狀態，杜絕 React re-render 造成的掉幀 |
| **樣式與動畫** | Tailwind CSS + Framer Motion | 精準還原所選 UI 風格（毛玻璃/奶油質感/暗黑專業工作台）並提供流暢抽屜與浮層過渡 |
| **碰撞與數學** | Three.js `Box3` / `Raycaster` ＋ 2D 平面線段/圓形碰撞檢測 | 毫秒級計算量，同時滿足第一身漫遊防穿牆與傢俬拖曳防重疊 |

### 4.2 60fps 絲滑互動效能架構

為徹底實現用戶強調的 **「畫面要絲滑移」**，引擎層將強制落地以下 6 項優化策略：

1. **全鏡頭阻尼插值（Damped Exponential Lerp）**：
   - 不論是 3D 軌道旋轉、2D 平移縮放，或第一身移動轉向，均採用幀率無關的指數平滑插值公式：
     $$\text{value} \leftarrow \text{lerp}(\text{value}, \text{target}, 1 - e^{-\lambda \cdot \Delta t})$$
   - 避免不同螢幕刷新率（60Hz / 120Hz ProMotion）下出現速度不一致或生硬煞停。
2. **零 React Re-render 的 3D 動畫迴圈**：
   - 鏡頭座標、第一身位移、傢俬拖曳預覽位置全部在 `useFrame` 中直接更新 Three.js Object3D Ref，**僅在拖曳結束（`pointerup`）或點擊切換模式時**提交至 Zustand Store 與 Undo/Redo 堆疊。
3. **靜態結構批次優化與烘焙陰影（Baked / Cached Shadows）**：
   - 不可改動的 Framing Plan 牆體、窗框與大門設定 `matrixAutoUpdate = false`；靜態結構與牆櫃使用柔和接觸陰影（`ContactShadows` / 緩存型 PCFSoftShadowMap），大幅降低每幀 Draw Calls 與 GPU 陰影計算負載。
4. **條子木飾面與重複五金 Instancing**：
   - 電視牆的大量直向淺橡木條子格柵（Wood Slats）、百葉及層板燈槽統一採用 `InstancedMesh`，將數十個幾何體壓縮為 1 次 Draw Call。
5. **動態 DPR 調整（Adaptive Device Pixel Ratio）**：
   - 搭配 `@react-three/drei` 的 `<PerformanceMonitor>`，靜止觀察時以最高清晰度（`dpr={[1, 2]}`）渲染，鏡頭高速移動或低階顯示卡負載升高時自動平滑調節像素比以鎖穩 60fps。
6. **資源預載與非同步插件掛載**：
   - 常用預設奶油風傢俬以輕量程式化 PBR 幾何體即時生成（零網路延遲）；外部 `.glb` 傢俬外掛支援 Draco 壓縮與 `useGLTF.preload`，切換傢俬時無畫面凍結。

### 4.3 三模式統一相機系統（3D 透視 / 2D 平面 / 第一身視角）

```mermaid
stateDiagram-v2
    [*] --> Mode3D: 預設啟動（45° 鳥瞰奶油風全景）
    Mode3D --> Mode2D: 點擊「2D 平面」切換掣<br/>(600ms 緩動拉高至垂直頂視 + 切換正交投影 + 隱藏天花)
    Mode2D --> Mode3D: 點擊「3D 視角」切換掣<br/>(600ms 緩動回復記憶中的 3D 軌道角度)
    Mode3D --> ModeFP: 點擊「第一身視角」或房間傳送點<br/>(700ms 緩動降落至 1.6m 人眼高度)
    Mode2D --> ModeFP: 點擊 2D 平面任意房間進入<br/>(700ms 降落至指定房間 1.6m 視角)
    ModeFP --> Mode3D: 按 ESC 或點擊「3D 視角」<br/>(平滑拉升退出至 3D 鳥瞰)
    ModeFP --> Mode2D: 點擊「2D 平面」<br/>(平滑拉升至 2D 正交頂視)
```

| 視角模式 | 相機類型與參數 | 互動操控方式 | 專屬視覺特性 |
| :--- | :--- | :--- | :--- |
| **3D 軌道模式（3D Orbit）** | `PerspectiveCamera`（FOV 45°）＋ 阻尼 `OrbitControls`（`enableDamping: true`, `dampingFactor: 0.06`, `maxPolarAngle: Math.PI / 2 - 0.05`） | 左鍵旋轉、右鍵平移、滾輪平滑縮放；支援雙擊傢俬平滑聚焦 | 自動按鏡頭方位智能半透明化遮擋視線的前景外牆（Cutaway Wall 模式可開關），便於觀察每個房間內部 |
| **2D 平面模式（2D Plan）** | `OrthographicCamera`（垂直頂視 `polarAngle = 0`） | 左鍵直接拖曳平移平面、滾輪縮放、可直接以俯視精準拖放傢俬 | 自動隱藏天花板與燈槽；疊加 2D 建築圖例（門弧線、窗標記、Framing Plan 紅線鎖定標示、各區名稱與毫米尺寸標尺） |
| **第一身漫遊模式（First-Person）** | `PerspectiveCamera`（FOV 75°，可用縮放掣調校 50°–90°，手機直向畫面自動加闊、眼高 **1.60m**、自然微幅步態平衡） | `W/A/S/D` 或方向鍵平滑移動（帶加速與減速阻尼）；滑鼠按住拖曳（或可選 PointerLock）環顧 360°；支援點選地面「點擊步行」與一鍵傳送至【玄關 / 客廳 / 主人房 / 單人房 / 工人姐姐房】 | 內建直徑 0.50m 碰撞膠囊（Collision Capsule），確保流暢穿過所有房門（≥ 0.70m 門洞）及工人房入口，同時絕不穿透牆身或大型櫃體；房間門支援靠近自動平滑打開或點擊開關 |

---

## 5. 不可改動 Framing Plan 結構分層架構（Immutable Framing Plan Layer）

為從程式碼與資料層**絕對保證「Framing Plan 入面的牆身、窗和大門唔可改動位置」**，本系統採用嚴格的 **雙層場景隔離架構（Two-Tier Scene Graph Isolation）**：

1. **Layer 0 — 唯讀結構基準層（`ImmutableFramingPlanLayer`，Locked）**
   - 來源於經凍結（`Object.freeze`）的結構 JSON 設定檔 `src/data/framingPlan304.json`。
   - 包含：所有結構牆（主力牆 / 外牆 / 廚廁法定隔牆）、外窗（位置、闊度、窗台高、窗高）、單位大門（位置、闊度、開啟方向與防火門標記）、固定樑柱與廚廁濕區地台。
   - **不可變防護機制**：
     - 所有結構網格標記 `userData.immutable = true` 與 `userData.layer = 'framing'`。
     - 射線選取器（Raycaster）在「傢俬編輯模式」下直接忽略 Layer 0 的移動/刪除請求；若用戶點擊結構牆、窗或大門，UI 僅彈出唯讀資訊提示卡（顯示「🔒 Framing Plan 結構鎖定：不可改動位置」及該構件尺寸），**不提供任何位移、縮放或刪除控制項**。
     - 同時自動編譯出不可逾越的 2D/3D 結構碰撞邊界（Static Colliders），供傢俬擺放與第一身漫遊系統使用。
2. **Layer 1 — 可編輯室內設計層（`EditableInteriorLayer`，Unlocked）**
   - 包含：工人姐姐區的閣樓床、床下衣櫃及玄關鞋櫃（開放式，可自由移動）、所有活動傢俬（梳化、床、書枱、餐枱、燈飾、地毯等）以及表面軟裝材質配色。

### Framing Plan JSON Schema 定義

```typescript
export interface Vec2 {
  x: number; // 公尺 (m)，原點 (0, 0) 為主廳左上角內牆交點，X: 0..6.165 m
  z: number; // 公尺 (m)，對應平面圖 Y 軸（向南），主廳 Z: 0..4.525 m，廚房延伸至 -1.375 m
}

export interface FramingWall {
  readonly id: string;
  readonly start: Vec2;
  readonly end: Vec2;
  readonly thickness: number;        // 牆厚 (m)：主力牆 0.25m、外牆 0.15m、VBK 預製廚廁牆 0.085m
  readonly height: number;           // 淨樓底高度 (m)，預設 2.52m（待核實天花結構陣位）
  readonly category: 'structural' | 'exterior_precast' | 'vbk_wet_zone';
  readonly locked: true;             // 型別層級強制鎖定為 true
  readonly label?: string;
}

export interface FramingOpening {
  readonly id: string;               // 如 'W1', 'W2', 'W3_FIXED', 'W4_BATH', 'W5_KIT', 'MAIN_DOOR'
  readonly wallId: string;           // 依附的 FramingWall ID
  readonly offsetFromStart: number;  // 距離牆體起點距離 (m)
  readonly width: number;            // 開口闊度 (m)，如大門 0.86m、W1 1.65m、W2 2.085m、W3 0.48m
  readonly sillHeight: number;       // 離地高度 (m)，大門為 0，窗台待正式圖則/實測覆核
  readonly height: number;           // 開口高度 (m)
  readonly kind: 'main_door' | 'window_casement' | 'fixed_window_dmc' | 'vbk_door';
  readonly swingDirection?: 'inward_up' | 'inward_left' | 'inward_right' | 'fixed_sealed' | 'casement';
  readonly locked: true;             // 不可改動位置
}

export interface FramingPlanSchema {
  readonly unitCode: 'KO_HEI_COURT_3F_304';
  readonly saleableAreaSqm: 35.3;    // 官方實用面積 35.3 m² (380 sq.ft.)
  readonly version: string;
  readonly verificationStatus: 'sales_brochure_verified_pending_beam_and_mep_survey' | 'verified_as_built_laser_survey';
  readonly floorToFloorHeight: 2.75; // 官方層高 2,750 mm
  readonly netCeilingHeight: number; // 實淨樓底 ~2.52 m（扣除 160–250 mm 樓板及批盪）
  readonly walls: readonly FramingWall[];
  readonly openings: readonly FramingOpening[];
  readonly fixedZones: readonly {
    readonly id: string;
    readonly name: string;           // 如 '廚房 (Concrete VBK 梗廚)', '浴室 (Concrete VBK)'
    readonly polygon: readonly Vec2[];
    readonly locked: true;
  }[];
}
```

---

## 6. 可擴展傢俬外掛系統與目錄架構（Extensible Furniture Plugin System & Catalog Schema）

為滿足用戶 **「傢私 plugin 功能 ＋ 傢私 catalog 簡傢私換 ＋ model 入面隨意移動傢私」** 的高度彈性需求，系統採用類似現代 3D 編輯器的 **Plugin Registry ＋ 統一目錄描述檔 ＋ 即時互動 Gizmo** 架構。

### 6.1 Furniture Plugin 介面契約（TypeScript）

任何新傢俬只需實作 `FurniturePlugin` 介面並註冊到 `FurniturePluginRegistry`，即可自動出現在右側/浮動 **Furniture Catalog** 內，支援預覽、一鍵替換同類傢俬、自由拖放與材質變體切換：

```typescript
import type * as THREE from 'three';

export type FurnitureCategory =
  | 'sofa'
  | 'coffee_table'
  | 'tv_console'
  | 'bed_master'
  | 'bed_single'
  | 'helper_room_cabinet'
  | 'wardrobe'
  | 'dining_set'
  | 'desk_chair'
  | 'rug_decor'
  | 'lighting';

export interface MaterialVariant {
  id: string;
  label: string;          // 如「溫潤奶白」、「淺原木橡木」、「燕麥亞麻布」
  swatchHex: string;
  pbrOverrides: {
    color?: string;
    roughness?: number;
    metalness?: number;
    textureUrl?: string;
  };
}

export interface FurnitureCatalogItem {
  id: string;
  pluginId: string;       // 關聯的渲染外掛 ID
  name: string;           // 繁體中文名稱，如「奶油風圓角布藝三人梳化」
  category: FurnitureCategory;
  dimensions: {           // 外包圍盒淨尺寸 (m)，供碰撞與標尺使用
    width: number;
    depth: number;
    height: number;
  };
  placementRule: 'floor' | 'wall_mounted' | 'ceiling' | 'surface_top';
  thumbnailUrl: string;
  estimatedPriceHKD?: [number, number]; // 參考價格區間，直接串聯 1 年裝修預算表
  variants: MaterialVariant[];
  source:
    | { type: 'procedural'; generatorKey: string; params: Record<string, number | string> }
    | { type: 'gltf'; url: string; scale?: number; draco?: boolean };
  tags: string[];
}

export interface FurniturePlugin {
  readonly id: string;
  readonly version: string;
  readonly displayName: string;
  readonly supportedCategories: FurnitureCategory[];
  /** 建立或載入 Three.js Group（支援程式化 PBR 幾何體或外部 GLB/GLTF） */
  createMesh(item: FurnitureCatalogItem, variantId?: string): Promise<THREE.Group>;
  /** 驗證自訂擺放規則（例如電視櫃貼牆、床頭避開大門開啟區） */
  validatePlacement?(
    position: [number, number, number],
    rotationY: number,
    context: { framingColliders: THREE.Box3[]; otherFurniture: THREE.Box3[] }
  ): { valid: boolean; reason?: string };
}

export interface PlacedFurnitureInstance {
  instanceId: string;
  catalogItemId: string;
  variantId: string;
  roomId: 'living' | 'master_bedroom' | 'single_bedroom' | 'helper_room';
  position: [number, number, number];
  rotationY: number;      // 弧度，預設支援 15° 吸附
  locked?: boolean;       // 允許用戶手動暫鎖已擺好的傢俬，避免誤觸
}
```

### 6.2 兩大外掛來源無縫共存

1. **內建程式化奶油風 PBR 外掛（`ProceduralCreamPlugin`）**：
   - 零外部大檔案下載、即開即用、支援即時調整尺寸參數（例如調校衣櫃及吊櫃的闊度、深度）。
   - 內置涵蓋全屋的核心奶油風目錄（多款布藝梳化、圓角茶几、雙人儲物床、單人床、書枱椅、餐枱、地毯、吊燈及立燈）。
2. **外部 3D 模型外掛載入器（`GltfExternalPlugin`）**：
   - 支援日後匯入 `.glb` / `.gltf` 品牌傢俬（甚至支援用戶在瀏覽器內直接拖放本地 `.glb` 檔案作為臨時自訂外掛測試），自動標準化比例（單位校正至公尺）、自動貼地對齊（`min.y = 0`）及自動計算碰撞包圍盒（Bounding Box）。

### 6.3 場景內自由移動、替換與防穿牆互動機制

- **一鍵同類替換（Swap in Place）**：選中場景中任意傢俬（例如客廳梳化），點擊 Catalog 中的另一款梳化並按「替換」，新傢俬會**繼承原位置與旋轉角度**並自動進行牆面貼齊與碰撞微調，無需重新擺位。
- **地平面絲滑拖曳（Floor-Plane Raycast Drag）**：點擊選中傢俬後，滑鼠直接在地面平面平滑拖動（或於 2D 模式精準對齊），系統自動抑制 OrbitControls 避免畫面亂轉。
- **精準旋轉與吸附（15° Rotation Snap）**：提供圍繞 Y 軸的圓形旋轉控制環，預設每 **15°** 智能吸附（按住 `Shift` 可自由微調至 1°）；靠近牆身 15cm 內自動觸發「輕量貼牆吸附（Wall Magnet Snap）」，可於工具列一鍵開關。
- **即時 Framing Plan 碰撞保護**：
  - 使用定向包圍盒（OBB / 旋轉後 AABB）即時對比 Layer 0 的 `framingColliders`（鎖定結構牆、窗、大門開啟淨空扇形區）。
  - 若拖曳路徑試圖穿牆或阻擋大門正常開啟，系統會**平滑滑牆（Slide along wall）**並以柔和琥珀紅外框提醒，絕不讓傢俬卡入或破壞 Framing Plan 結構。
- **Undo / Redo 與方案存檔（LocalStorage / JSON Export）**：支援 `Ctrl+Z` / `Ctrl+Y` 多步復原，並可儲存多個擺位方案（如「爸爸版」、「媽媽版」）隨時切換比較及分享（見第 12 節），亦可匯出 JSON 傢俬清單供裝修報價。

---

## 7. 現代簡約奶油風 PBR 材質與光照系統（Cream Minimalist PBR & Lighting）

基於業主提供的參考圖與 `docs/framing-plan-analysis.md` 提取之 **60/30/10 奶油原木 Style DNA**，3D 渲染管線將統一採用 **ACESFilmicToneMapping** 與 **sRGB 色彩空間**，重現溫潤、低對比但層次豐富的空間光影：

| 空間元素 | PBR 材質設定 | 關鍵參數（已與 Style DNA 實測色票對齊） |
| :--- | :--- | :--- |
| **牆身與天花（主調 60%）** | 啞面奶油乳膠漆（Warm Cream Matte Plaster） | 實體漆色對標 `#F2ECE4`（暖光渲染表現 `#D8C7BA`）、`roughness: 0.88`、`metalness: 0.0`、微灰泥法線紋理 |
| **訂造牆櫃 / 圓角懸空電視櫃門板（主調 60%）** | 溫潤奶白膚感 PET 啞光烤漆（Matte Cream Lacquer） | 實體板材 `#F4EFE8`（暖光渲染表現 `#D7C8BB`）、`roughness: 0.35`（柔霧漫反射）、`R50–R80` 圓弧收角 |
| **電視牆條子格柵 / 櫃體木飾面（輔調 30%）** | 天然淺白橡木（Natural Pale Oak Wood Slats） | BaseColor `#D3AE84` / `#C49A70`、直向木紋貼圖、`roughness: 0.58`、頂天立地縱向拉高 2.52m 樓底 |
| **全屋地板（輔調 30%）** | 防潮 SPC 淺橡木寬板地板（Wide-Plank Pale Oak） | BaseColor `#E0C29B`、`roughness: 0.45`、微縫線凹凸貼圖（對標高曦苑半山防潮建議） |
| **布藝梳化、地毯與圓茶几（主調/輔調）** | 燕麥米白亞麻織品 ＋ 暖灰米色啞面烤漆 | 梳化/地毯 `#EAE2D8`（渲染 `#D9C9B9`、`roughness: 0.92`）、圓鼓茶几 `#C6B9A2`；點綴焦糖赤陶抱枕 `#5B2806` 與深咖黑五金 `#3B2B23` |
| **暖白間接燈槽（3000K LED Cove）** | 自發光燈帶 ＋ 柔和面光源（無主燈三層照明） | 色溫 **3000K**（光色 `#DDC7B1` / `#FFE6C2`、Ra ≥ 90）、低強度 Bloom 光暈，沿天花邊緣、咖啡角與工人房層板佈設 |
| **自然採光系統（SSW 西南偏南）** | 模擬高曦苑 3/F 主窗（W1/W2）午後日光 ＋ W3 固定窗側光 | 經由單人房全高玻璃折疊趟門將 SSW 日光引入客廳；搭配 `DirectionalLight` 軟陰影、`HemisphereLight` 及雙層白紗簾透光散射，確保無死黑陰影 |

---

## 8. Model UI 風格提案與視覺展示（3 款差異化方案）

為確保開工前介面風格與操作體驗完全切合屋主使用習慣，本團隊設計了 **3 套截然不同的 Model UI 方案**（詳細 Token、各區域佈局與需求逐項拆解詳見 [docs/ui-proposals.md](docs/ui-proposals.md)），所有展示圖均為 16:9 高清介面概念圖：

### 8.1 方案一：溫潤奶油建築畫冊風（Warm Cream Atelier）

![UI 方案一：溫潤奶油建築畫冊風](docs/concepts/ui_style_1_cream_atelier.png)

- **圖檔路徑**：`docs/concepts/ui_style_1_cream_atelier.png`
- **風格定位**：將介面融入單位本身的奶油米白（`#F8F4EC`）與溫潤焦糖橡木色譜（`#B5845A`），搭配極細暖沙色邊框與建築畫冊排版，消除冰冷工具感。
- **核心佈局**：
  - 頂部左側顯示單位資訊及 `Framing Plan Locked` 鎖定徽章；右側為房間一鍵平滑跳轉膠囊（`Living Room / Helper Room / Master Bed / Single Bed`）。
  - 底部中央懸浮膠囊常駐 `[ 3D | 2D | 1st Person ]` 模式切換掣及 `15° 吸附旋轉 / Undo / 暖光切換`。
  - 右側為滑出式雙欄 **Furniture Catalog & Plugins 抽屜**，卡片標註毫米尺寸，支援拖拉進場與地面暖金軸環旋轉。
- **適用場景**：重視視覺和諧度、適合與家人一起輕鬆討論軟裝與傢俬配搭。

### 8.2 方案二：專業暗黑空間工作室風（Dark Architectural Studio / CAD-Pro）

![UI 方案二：專業暗黑空間工作室風](docs/concepts/ui_style_2_dark_architect_pro.png)

- **圖檔路徑**：`docs/concepts/ui_style_2_dark_architect_pro.png`
- **風格定位**：深曜石炭黑（`#141619` / `#1C1F24`）高對比專業工作室，讓中央溫潤發光的奶油風 3D 模型如珠寶盒般鮮明聚焦。
- **核心佈局**：
  - 左側固定 **Scene Hierarchy 圖層樹**，清楚區分唯讀 `Locked Structure`（`Walls / Windows / Main Door / Columns` 逐項顯示鎖頭）、`Rooms & Cameras` 與 `Furniture Layer`。
  - 頂部中央為精準 CAD 工具列（`[ 3D | 2D | 1st Person ]`、`Snap: 50mm`、量尺）及高辨識度琥珀金 `FRAMING PLAN LOCKED` 標章。
  - 右側為 `Properties | Catalog | Plugins` 三分頁檢查器，支援直接鍵入毫米 XYZ 座標、旋轉角度與 `+ Add Plugin`；底部狀態列實時顯示 `FPS: 60` 與比例尺。
- **適用場景**：重視毫米級核對尺寸、訂造牆櫃施工溝通與深度 Plugin 圖層管理。

### 8.3 方案三：沉浸式懸浮玻璃空間風（Spatial Glass / Vision-Inspired HUD）

![UI 方案三：沉浸式懸浮玻璃空間風](docs/concepts/ui_style_3_spatial_glass_hud.png)

- **圖檔路徑**：`docs/concepts/ui_style_3_spatial_glass_hud.png`
- **風格定位**：借鏡空間運算（Vision-Inspired）介面哲學，**90%+ 滿屏無邊界 3D 視口**搭配通透毛玻璃（`backdrop-filter: blur(24px)`）懸浮膠囊，帶來極致沉浸感。
- **核心佈局**：
  - 頂部中央單一浮動玻璃島整合 `[ 3D | 2D | 1st Person ]`、`Framing Plan Locked` 與 `Catalog` 入口。
  - 點選場景中任何傢俬時，物件旁即原地彈出 **空間情境快換氣泡（In-World Popover）**，內含 `Move / Rotate / Plugins` 與橫向 `Swap options`，不開側欄即可原地秒換傢俬。
  - 左下角提供房間傳送玻璃條；右下角配備**同步 2D Framing Plan 小地圖**（深色鎖定牆體＋暖琥珀第一身視角光錐 FOV Cone），點擊小地圖任意房間即可直接瞬移進入第一身漫遊。
- **適用場景**：追求極致第一身漫遊沉浸感、直覺就地換傢俬與最現代化的互動體驗。

### 8.4 三大 UI 風格橫向對比與推薦

| 評估維度 | 方案一：溫潤奶油建築畫冊風 | 方案二：專業暗黑空間工作室風 | 方案三：沉浸式懸浮玻璃空間風 |
| :--- | :---: | :---: | :---: |
| **3D 視口佔比** | ~75%（展開 Catalog 時） | ~65%（雙側欄展開時） | **90%+（極致滿屏沉浸）** |
| **3D / 2D 切換便利度** | 底部懸浮膠囊 | 頂部精準工具列 | 頂部玻璃島 ＋ 右下角 2D 同步小地圖 |
| **第一身漫遊體驗** | 良好（頂部房間跳轉） | 良好（左側鏡頭清單） | **最佳（全屏無阻＋小地圖點擊傳送）** |
| **傢俬 Catalog / 換款效率** | **極佳（雙欄大圖拖拉）** | 良好（緊湊網格＋數值精調） | **極佳（就地懸浮快換氣泡＋可展目錄）** |
| **Framing Plan 鎖定清晰度** | 清晰（頂部鎖頭＋碰撞回彈） | **最高（圖層樹逐項上鎖＋虛線框）** | 清晰（頂部鎖頭＋2D 小地圖深色鎖牆） |
| **對裝修度尺與核圖實用性** | ★★★★☆ | **★★★★★（毫米座標＋圖層）** | ★★★★☆ |
| **對屋主/家人操作友善度** | **★★★★★** | ★★★☆☆ | **★★★★★** |

> **設計團隊建議**：
> - **首選混合方案（方案三 Spatial Glass HUD ＋ 方案一可收合奶油色 Catalog 抽屜）**：兼顧 90%+ 全屏第一身漫遊、2D 小地圖點擊傳送、原地快換氣泡，以及大範圍選品時的溫潤雙欄目錄體驗。
> - **進階精準方案（方案二 Dark CAD-Pro ＋ 一鍵隱藏面板快捷鍵）**：若屋主偏愛最高對比度檢視奶油風光影及精準毫米座標輸入，方案二最為合適。

---

## 9. 目標模型視覺效果與開工前驗收標準（Target Visual Quality & Acceptance Criteria）

### 9.1 目標 3D 引擎渲染效果基準

下圖確立了 Phase 2 開發時 WebGL / Three.js PBR 渲染引擎應對齊的視覺標竿（第一身視角望向現代簡約奶油風客廳及一體化牆櫃工人姐姐房）：

![目標 3D 模型渲染效果 — 現代簡約奶油風客廳與牆櫃工人姐姐房](docs/concepts/target_interior_cream_style.png)

- **基準圖檔路徑**：`docs/concepts/target_interior_cream_style.png`
- **關鍵視覺驗收錨點**：啞面奶油白牆面、淺橡木寬板地板、電視牆垂直淺橡木條子格柵＋圓角懸空電視櫃、緊鄰大門側之頂天立地牆櫃工人姐姐房（含上格圓弧木護欄睡眠區、柔紗拉簾、3000K 暖白燈槽、直梯及下格發光儲物／吧枱整合區）、燕麥色模組布藝梳化與柔和自然光影。

### 9.2 Phase 2 交付硬性驗收門檻

在 Phase 2 正式編碼完成後，3D 模型必須通過以下硬性驗收門檻：

1. **結構忠實度**：Framing Plan 所有牆體、窗位與大門完全鎖定不可移動；任何誤操作均無法改變其座標或尺寸。
2. **空間完整性**：場景明確包含 **主人房、單人房、客廳牆櫃打造的工人姐姐房**（連同客廳、玄關及固定廚廁輪廓），且每一間房均可透過第一身視角順利進入環顧。
3. **視覺還原度**：整體色調、燈槽暖光、淺橡木條子牆、圓角懸空電視櫃及客廳牆櫃工人姐姐房之質感與 `docs/concepts/target_interior_cream_style.png` 高度一致。
4. **操作絲滑度**：3D 旋轉縮放、3D↔2D 切換、第一身漫遊及傢俬拖曳在主流桌面瀏覽器中穩定維持 60fps，鏡頭過渡無瞬移感。
5. **插件與目錄可用性**：內建至少 20+ 款可替換奶油風傢俬涵蓋全部主要品類，並驗證至少 1 個外部 `.glb` 外掛及 1 個程式化外掛皆可透過 `FurniturePluginRegistry` 正常載入、替換、拖移與旋轉。

---

## 10. 一年後裝修實行方案摘要（1-Year Renovation Roadmap Summary）

本 3D 模型不僅是設計展示工具，更是未來 12 個月裝修執行的數碼主控台（Single Source of Truth）。完整分月計劃、香港居屋裝修預算估算（硬裝連訂造傢俬中位數參考約 **HK\$430,000 – HK\$480,000**）及合規風險核對清單（結構牆保護、防火大門、工人姐姐房通風採光與 ENF/E0 防甲醛管理）已詳列於專屬執行文件：

- 詳見：[docs/renovation-roadmap-1yr.md](docs/renovation-roadmap-1yr.md)

| 時間窗口 | 執行焦點 | 與本 3D 模型的連動 |
| :--- | :--- | :--- |
| **Month 1–3** | 3D 佈局迭代、傢俬 Catalog 定案與預算框定 | 匯出空間佈局圖與傢俬 BOM 採購清單 |
| **Month 4–6** | 收樓驗樓、全屋雷射度尺、房署與管理處合規確認 | 以毫米級實測數據校準 3D 模型並鎖定 Framing Plan |
| **Month 7–8** | 3–4 間承建商招標比價、訂造牆櫃（含工人房）CAD 施工圖 | 以 3D 效果圖與尺寸表作為統一報價附件寫入合約 |
| **Month 9–11** | 清拆保護 → 水電冷氣 → 泥水油漆木地板 → 訂造牆櫃及工人姐姐房現場安裝 | 按 3D 模型燈槽、電掣位、MCB 檢修口與牆櫃分色現場監督驗收 |
| **Month 12** | 全面驗收執漏、除甲醛檢測、活動傢俬進場入伙 | 按模型 Catalog 擺位將活動傢俬一次到位 |

---

## 11. 開工前業主決策清單（Pre-Coding User Decision Checklist — ✅ 已全部確認 2026-12-21）

> **拍板狀態**：業主已於 **2026 年 12 月 21 日** 正式批准 Phase 1 設計方案並確認以下全部 3 項決策，正式啟動 **Phase 2（Swarm 開發 3D 互動 Web App）**。

1. **選定 Model UI 風格（✅ 已確認）**：
   - [x] **設計團隊推薦混合版（Hybrid Style）**：結合 **方案三 Spatial Glass HUD**（90%+ 滿屏視口、頂部浮動毛玻璃切換島 `[3D | 2D | 第一身]`、Framing Plan Locked 徽章、物件旁空間快換氣泡、左下角房間傳送條、右下角同步 2D Framing Plan 小地圖連第一身 FOV 光錐）＋ **方案一 Warm Cream Atelier** 可收合右側奶油色雙欄 **Furniture Catalog & Plugins 抽屜**。
   - [ ] ~~方案一（獨立版）~~ / ~~方案二（獨立版）~~ / ~~方案三（獨立版）~~
2. **確認目標渲染效果與工人姐姐房預設配置（✅ 已確認）**：
   - [x] 批准 `docs/concepts/target_interior_cream_style.png` 作為 3D PBR 渲染視覺基準。
   - [x] 3D 模型預設載入 **方案 A（落地全高牆櫃獨立工人房，完整站立淨高適配 ~2,520 mm 實淨樓底）**，並於介面提供顯眼的**一鍵即時切換掣**切換至 **方案 B（1:1 視覺還原參考圖之上床下櫃閣樓牆櫃）**。
   - **已被取代（2026-12-23）**：業主改為只保留方案 B，並移除方案 A、切換掣及固定間牆，見第 12 節。
3. **確認 Structural Framing Plan 補充圖紙（✅ 已確認）**：
   - [x] 業主現階段暫無獨立結構橫樑 PDF，正式採用已 100% 數學閉合驗證的**房委會官方售樓書 3/F 304 室 600-DPI 毫米平面圖**（`6,165 × 4,525 mm`、淨高 `2,520 mm`、Concrete VBK 預製廚廁、W1–W5 含法定固定窗 W3、大門向內上開與 `2,177 mm` 完整實牆）建立 `src/data/framingPlan304.json`，並將 6 項待實測欄位參數化預留以便日後一鍵更新。

---

## 12. v4 更新：擺位方案、貼天花吊櫃、開放工人區與度尺（2026-12-23）

> 本節為現行設計。前文與本節不同之處，以本節為準；第 11 節保留作 Phase 1 決策記錄。

| # | 項目 | 現行設計 | 主要檔案 |
| :-- | :--- | :--- | :--- |
| 1 | **自動儲存、多組方案、分享連結** | 移位、旋轉、改尺寸後自動存入瀏覽器，下次打開還原。可建立、切換、改名及刪除多個命名方案（例如「爸爸版」、「媽媽版」），並複製連結或經 WhatsApp 分享 | `src/persistence/`、`src/ui/SchemesMenu.tsx` |
| 2 | **雪櫃 3 款** | 窄身雙門 550 × 560 × 1,750、法式三門 700 × 700 × 1,800、復古迷你 480 × 520 × 850（mm，示意尺寸）。廚房原來的固定雪櫃改為可移動的窄身款，只保留上方吊櫃 | `src/data/builtInCatalog.ts` |
| 3 | **貼天花吊衣櫃及尺寸調校** | 雙門、三門、省位、長虹玻璃及電腦枱長方形款。高 1,000–1,500 mm，改尺寸時頂部保持貼天花。貼地到頂衣櫃只可改闊度及深度，高度跟隨天花 | `src/furniture/placement.ts` |
| 4 | **主人房榻榻米套房** | 420 mm 儲物地台，床褥位 1,370 × 1,830 × 180 mm（4 呎半 × 6 呎）（床褥頂 600 mm，低於 W1 窗台 780 mm）。床尾兩級樓梯各高 210 mm，左右並排，每級 300 × 285 mm，第二級與榻榻米面齊平，連抽屜，最前端超出主人房門口線（X = 2,080 mm）80 mm，以保留安全的梯面深度。L 形組合櫃：枱面一件過，高 760 mm，電腦枱深 600 mm、梳妝櫃深 205 mm，櫃身止於門口線；五格等闊（268 mm）櫃面全部向床，由北至南為兩個小櫃、兩個飾物櫃桶及一個上掀格，近通道一面為平面飾板；無拉手，以 15 mm 暗位開啟；兩個螢幕（27 吋主螢幕在座位前方，24 吋副螢幕在左邊）以掛牆式伸縮機械臂安裝在北牆，牆身底座避開 W3，不佔枱面。北牆三門吊衣櫃；電腦枱上方 800 mm 闊吊櫃連 3000K 底燈，避開 W3 固定窗 | `src/data/defaultLayout.ts`、`src/plugins/builtInItemBuilders.ts` |
| 5 | **開放工人區** | 沒有間牆、門或邊界框，東南方可自由擺放傢俬 | `src/data/framingPlan304.json` |
| 6 | **只保留閣樓床** | 方案 A 及切換掣已移除。床板底淨高 1,450 mm，床板厚 90 mm，兩端及外側設護欄 | `src/plugins/expandedBuilders.ts` |
| 7 | **玄關鞋櫃及床下衣櫃** | 入門左手邊為鞋櫃連淺橡木偷空格及 3000K 燈槽，燈掣設於偷空格近大門（走廊牆）一側的內側板；床下為 1,420 mm 高三門衣櫃，可獨立移動及調校闊度、深度 | `src/data/builtInCatalog.ts` |
| 8 | **度尺（參考 AutoCAD DI）** | 捕捉端點、中點、交點、垂直點及最近點並顯示標記；橡筋線及量度線不被傢俬遮擋；讀數包括距離、ΔX、ΔY、ΔZ 及角度。輸入 `DI` 開始，F3 開關捕捉，F8 或 Shift 正交，Esc 取消或結束 | `src/scene/measure/MeasureTool3D.tsx` |

**使用時要知道：**

- **分享連結是複製一刻的快照，不會自動同步。** 之後再改要重新傳一次。佈局資料放在網址 `#` 後面，不會送到網站伺服器；資料只是壓縮編碼，**沒有加密**，任何人有連結都能打開。
- 收到連結的人會得到一個新方案，原有方案不受影響。連結不包括匯入的 `.glb` 模型檔案，這類傢俬在對方畫面以方塊代替；要連同模型傳送，請用「匯出佈局 JSON」。
- 方案只存於該部裝置的瀏覽器，清除瀏覽資料便會消失。舊版單一佈局會保留為「更新前的佈局」方案。
- 天花高度、橫樑、批盪及電箱位置仍是估算值，橫樑位置只屬示意。這些數值會影響吊櫃、到頂衣櫃及閣樓床，訂造前必須實測。偷空格燈掣位置亦為示意。
- 新增傢俬未有報價，匯出的傢俬清單顯示「未定價」。
- 主人房位置緊湊：按預設擺位，組合櫃與浴室牆之間約 780 mm，樓梯旁門口可通過闊度約 680 mm，落單前須以實物尺寸核對。

---

## 13. 可改動間隔牆、門及半透明牆身（2026-12-23）

> REQ-04 仍然有效：主力牆、外牆、五隻窗（W1–W5）、大門，以及廚房和浴室的預製組件（VBK）全部鎖定。只有輕質間隔和門可以改動。

| 項目 | 設計 | 主要檔案 |
| :-- | :-- | :-- |
| **間隔牆** | 點選後可直接拖動，或輸入毫米。兩端圓點改長短，貼住它的間隔會一齊伸縮。可新增或刪除實牆（80 mm）和長虹玻璃（50 mm）、轉 90°、延伸至貼牆 | `src/interior/`、`src/scene/architecture/PartitionLayer.tsx` |
| **門** | 屬於所在的牆，移牆時跟住移動。可改位置、闊度、鉸位或趟向、開向哪一邊，並可一鍵換 7 款（包括只留門洞） | `src/data/doorStyles.ts`、`DoorAssembly.tsx`、`src/ui/InteriorPanel.tsx` |
| **廚房門、浴室門** | 門洞位置和闊度鎖定，只可換門款和開門方向 | `src/data/defaultInterior.ts` |
| **房間大小** | 由牆身即時計算，2D 圖、小地圖和匯出平面圖一致；兩個空間之間沒有間隔便合併。面積為淨面積 | `src/interior/livePlan.ts` |
| **提示** | 牆穿過傢俬、牆尾頂住窗口、未貼牆，或開門撞到傢俬時顯示提示，但不會阻止試排 | `src/interior/issues.ts` |
| **半透明牆** | 工具列按鈕（3D 及第一身）。開啟後可以隔住牆直接揀選傢俬 | `WallMaterial.tsx` |
| **浴室窗 W4** | 之前被浴室內側瓷磚遮住，現已開返窗口，位置按圖則量度為 X 2,970–3,465 mm，並如其他窗般鎖定 | `WetZonesAndMillwork.tsx` |

- 固定窗 W3 及浴室設備按官方圖則重新定位：W3 為 X 1,567–2,045 mm；座廁在 W4 窗下，淋浴間在東北角（約 816 × 890 mm，切角），洗手盆在西牆。北牆兩個吊櫃跟隨 W3 調整。
- 間隔改動與傢俬共用復原／重做，並隨方案、分享連結及匯出檔儲存（佈局格式第 3 版）。舊方案沒有間隔資料，會使用原本間隔。
- 固定部分在 `framingPlan304.json`；可改動部分在 store 的 `interior`。需要房間、門或碰撞資料時，React 內用 `usePlan()`，其他地方用 `currentPlan()`，不要直接讀 `FRAMING_PLAN`。
- 模型只供試排。實際間隔以收樓時的《裝修指引》及房署批核為準。
