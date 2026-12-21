# 高曦苑 3樓 304室 3D 室內設計模型 — UI 風格提案與目標視覺效果（UI Proposals & Visual Target）

本文件為 **高曦苑 3樓 304室（Ko Hei Court, 3/F, Flat 304）** 互動式 3D/2D 室內設計視覺化 Web App 提出 **三款截然不同的 Model UI 設計方案**，並確立 **現代簡約奶油風（Modern Minimalist Cream Style）** 的 3D 引擎目標渲染品質標準，供團隊與屋主於正式編寫程式碼前審閱定案。

---

## 0. 目標 3D 模型渲染效果基準（Target 3D Engine Visual Quality）

在比較三款操作介面之前，先確立 3D 視口（Viewport）內部的核心視覺目標。本基準直接承襲屋主提供的風格參考圖，並以 **WebGL / Three.js PBR（Physically Based Rendering）即時渲染** 為目標：

![目標 3D 渲染效果 — 現代簡約奶油風客廳及牆櫃工人姐姐房](./concepts/target_interior_cream_style.png)

> **參考圖檔路徑**：`docs/concepts/target_interior_cream_style.png`

### 核心材質與光影特徵（Visual Anchor）
- **基調色彩**：溫潤霧面奶油白牆身（Matte Cream Alabaster `#F5EFE6`）配搭淺原木色長條木紋地板（Pale Natural Oak）。
- **視覺焦點牆（TV Feature Wall）**：左側垂直淺橡木格柵（Vertical Pale-Oak Wood Slats）配壁掛電視及圓角懸浮奶油白＋木面電視櫃，線條俐落減輕壓迫感。
- **客廳牆櫃工人姐姐房（Built-in Wall-Cabinet Helper's Room）**：緊鄰大門側的頂天立地一體化訂造牆櫃結構：
  - **上格睡眠區**：淺橡木圓弧護欄閣樓床（Loft Sleeping Nook）、柔紗拉簾保障私隱、內置 3000K 暖色 LED 燈槽。
  - **進出動線**：白色配木踏板直梯（Vertical Access Ladder），收口整潔不佔客廳主通道。
  - **下格多功能整合**：發光玻璃/開放式儲物展示架配透光白紗簾，右側無縫銜接咖啡機電器吧枱及高身吊櫃。
- **活動傢私軟裝**：低矮燕麥奶油色布藝模組梳化（Modular Sofa）、焦糖磚紅點綴抱枕、圓潤霧面灰米色柱腳茶几（Pedestal Table）與淺米編織地毯。
- **照明層次**：自然日光（Natural Daylight）與 3000K 天花暗槽燈帶（Indirect LED Cove Lighting）結合柔和環境光遮蔽（SSAO / Soft Contact Shadows），確保第一身視角（1.6m 眼高）進入每個房間皆具備真實空間感與 60fps 絲滑流暢度。

---

## 1. 方案一：溫潤奶油建築畫冊風（Warm Cream Atelier）

![UI 方案一：溫潤奶油建築畫冊風](./concepts/ui_style_1_cream_atelier.png)

> **視覺展示圖**：`docs/concepts/ui_style_1_cream_atelier.png`

### 設計理念（Design Philosophy）
以「精品建築設計畫冊與家居展廳」為靈感，將 Web App 介面完全融入單位的**現代簡約奶油風**色譜。採用柔和米白與亞麻奶油半透明面板、極細暖沙色邊框及人文襯線/無襯線混搭排版，消除傳統 CAD 軟件冰冷的工程感，讓屋主與家人一同討論裝修配搭時感到放鬆直覺。

### 版面區域配置（Layout Zones）
1. **頂部左區（Header & Lock Pill）**：單位標題膠囊 `Ko Hei Court · 3/F Flat 304` 緊接清晰鎖頭徽章 `Framing Plan Locked（Walls, windows & main door locked）`。
2. **頂部右區（Room Quick-Jump Bar）**：一鍵平滑飛越至 `Living Room`、`Helper Room`、`Master Bed`、`Single Bed` 視角，附分享/匯出與設定按鈕。
3. **左側極簡工具列（Floating Mini Rail）**：精簡直覺的選取、量尺、材質盤、暖光照明切換快捷鍵。
4. **中央 3D 畫布（3D Cutaway Viewport）**：寬敞留白奶油色背景襯托 3D 剖面模型；選取傢私時於地面浮現暖金色平移／15° 旋轉環（Floor-Plane Transform Gizmo）。
5. **底部中央懸浮切換艙（Floating Pill Dock）**：核心模式切換掣 `[ 3D | 2D | 1st Person ]`，配搭 `Rotate Snap 15°`、`Undo`、`Warm Lighting` 快捷切換。
6. **右側滑出式傢私目錄抽屜（Slide-Out Furniture Catalog & Plugins Drawer）**：內置搜尋框、分類與插件分頁（`All | Sofas | Cabinets | Plugins`）及雙欄可拖拉（Drag-and-Drop）3D 預覽卡片，清晰標註毫米尺寸（如 `2,100 × 950 × 680 mm`）。

### 六大用戶需求對應設計
| 用戶需求 | 方案一介面呈現方式 |
| :--- | :--- |
| **1. 3D / 2D 切換掣** | 底部中央懸浮膠囊常駐 `[ 3D \| 2D \| 1st Person ]` 三段式切換按鈕，深焙咖啡色高亮當前模式。 |
| **2. 絲滑畫面移動** | 點擊頂部房間標籤或切換 3D/2D 時，觸發阻尼平滑運鏡（Damped Orbit + Camera Lerp），無突兀跳格。 |
| **3. 傢私 Plugin + Catalog + 自由移動** | 右側抽屜直接瀏覽 `Furniture Catalog` 及 `Plugins` 分頁；卡片支援直接拖入場景或一鍵替換，選取後透過暖金地面軸環自由拖拉與 15° 吸附旋轉。 |
| **4. Framing Plan 結構鎖定** | 頂部常駐 `Framing Plan Locked` 鎖頭提示；當用戶誤拖傢私撞擊受保護牆身、窗台或大門時，觸發柔和碰撞回彈與提示。 |
| **5. 空間佈局與奶油風** | 介面色系與單位（主人房、單人房、客廳牆櫃工人姐姐房）視覺零割裂，呈現高質感軟裝配搭體驗。 |
| **6. 第一身視角進入房間** | 底部膠囊切換至 `1st Person` 或雙擊頂部房間膠囊，鏡頭平滑下降至 1.6m 眼高步入房間漫遊。 |

### 色彩系統與 Design Tokens
- **Canvas Background**：`#F8F4EC`（Warm Alabaster）
- **Floating Panel Surface**：`rgba(250, 247, 242, 0.92)` + `backdrop-filter: blur(16px)`
- **Hairline Border**：`#E5DDD0`（Warm Sand）
- **Primary Text / Active Pill**：`#2C2621`（Muted Espresso）
- **Secondary Text**：`#7A6F64`（Warm Taupe）
- **Accent / Gizmo Highlight**：`#B5845A`（Caramel Oak）
- **Lock Badge Surface / Text**：`#EFE7DC` / `#6E5843`（Warm Bronze Lock）
- **Typography**：標題 `Cormorant Garamond` / `Noto Serif TC`（畫冊質感）；UI 控制與尺寸數字 `Inter` / `Noto Sans TC`（`tabular-nums`）

### 優缺點評估
- **優點**：美感與奶油風主題渾然一體；對非專業用戶（屋主與家人）極度友善，學習成本最低；右側 Catalog 瀏覽體驗如同高端傢俬網店。
- **缺點**：淺色背景與淺奶油色牆身對比度較低，在精細核對毫米級牆身尺寸或燈光微調時，不如暗黑介面突出；右側抽屜展開時會佔用約 22% 橫向視口。

---

## 2. 方案二：專業暗黑空間工作室風（Dark Architectural Studio / CAD-Pro）

![UI 方案二：專業暗黑空間工作室風](./concepts/ui_style_2_dark_architect_pro.png)

> **視覺展示圖**：`docs/concepts/ui_style_2_dark_architect_pro.png`

### 設計理念（Design Philosophy）
仿照專業建築 3D 建模與 BIM 工作室（如 Blender / Rhino / Figma Dark Pro），以深曜石炭黑工作區包圍中央視口，形成強烈明暗對比（High-Contrast Framing），令發光溫潤的**現代簡約奶油風 3D 單位模型**猶如珠寶盒般在畫面中央清晰聚焦。特別適合需要精準核對訂造牆櫃尺寸、管理圖層與測試多個傢私 Plugin 的深度規劃階段。

### 版面區域配置（Layout Zones）
1. **頂部精準工具列（Precision CAD Toolbar）**：項目名稱 `KO HEI COURT 304`、正中央 `[ 3D | 2D | 1st Person ]` 視角切換器、平移/旋轉/網格吸附（`Snap: 50mm`）/量尺工具，以及視口右上角高辨識度琥珀色鎖定徽章 `FRAMING PLAN LOCKED`。
2. **左側場景圖層樹（Docked Scene Hierarchy）**：
   - `Locked Structure`（唯讀鎖定群組）：`Walls`、`Windows`、`Main Door`、`Columns` 各自顯示獨立鎖頭圖示，從架構層面杜絕誤改。
   - `Rooms & Cameras`：開關與快速進入 `Living Room`、`Helper Room`、`Master Bedroom`、`Single Bedroom`。
   - `Furniture Layer`：清晰列出所有可移動傢私物件清單，支援單選、隱藏或鎖定單件傢私。
3. **中央高對比 3D 視口（Studio Viewport）**：3D 模型懸浮於深灰建築透視網格之上；受保護外牆周邊顯示虛線鎖定標示與鎖頭；選取梳化時顯示標準紅/綠/藍 XYZ 變換軸及浮動實時尺寸標籤（`2200 × 950 mm`）。
4. **右側屬性檢查器與插件庫（Inspector & Plugin Panel）**：三段分頁 `Properties | Catalog | Plugins`，上半部顯示精準 `Position / Rotation / Scale` 數值滑桿與 PBR 材質色票（Cream Fabric / Natural Oak / Textile Accent），下半部為緊湊的 `Furniture Catalog / Plugins` 卡片網格及 `+ Add Plugin` 按鈕。
5. **底部狀態列（Telemetry Status Bar）**：實時顯示座標、吸附精度（`Snap: 50mm`）、比例（`1:50`）、即時幀率（`FPS: 60`）與已選物件 ID。

### 六大用戶需求對應設計
| 用戶需求 | 方案二介面呈現方式 |
| :--- | :--- |
| **1. 3D / 2D 切換掣** | 頂部正中央固定三態分段控制項 `[ 3D \| 2D \| 1st Person ]`，青藍色光框明確標記目前視角模式。 |
| **2. 絲滑畫面移動** | 底部狀態列即時監控 `60 FPS`，所有視角切換與滑鼠軌道運鏡均採非線性阻尼插值，兼顧精準與流暢。 |
| **3. 傢私 Plugin + Catalog + 自由移動** | 右側專屬 `Catalog` 與 `Plugins` 面板支援熱插拔載入新傢私 Plugin（`+ Add Plugin`）；物件既可於 3D 視口用 XYZ Gizmo 自由拖拉，亦可在右側直接輸入精準毫米座標與旋轉角度。 |
| **4. Framing Plan 結構鎖定** | 左側圖層樹將 `Walls / Windows / Main Door / Columns` 歸類於唯讀 `Locked Structure` 並加上鎖頭；視口同步顯示 `FRAMING PLAN LOCKED` 徽章與結構外框虛線鎖定提示。 |
| **5. 空間佈局與奶油風** | 暗黑外框大幅提升視覺對比，讓奶油白牆面、3000K 暖燈帶、工人姐姐房閣樓牆櫃及兩間睡房的材質光影層次一覽無遺。 |
| **6. 第一身視角進入房間** | 點擊頂部 `1st Person` 或左側 `Rooms & Cameras` 中任意房間的鏡頭開關，即平滑切換至該房間內部第一身漫遊。 |

### 色彩系統與 Design Tokens
- **Viewport Background**：`#141619`（Deep Obsidian）radial gradient to `#1B1F25`
- **Docked Panels**：`#1C1F24`（Charcoal Slate）
- **Panel Borders**：`#2C313A`（1px Crisp Slate）
- **Primary Text**：`#F2F4F8`（Crisp Snow）
- **Muted / Metric Text**：`#8B949E`（Cool Steel）
- **Active Selection / Camera Accent**：`#4EA8DE`（Precision Cyan）
- **Framing Plan Lock Accent**：`#D4A373`（Warm Amber Gold）
- **Typography**：UI 與標籤 `Inter` / `Noto Sans TC`；座標、尺寸與 FPS 遙測數據 `JetBrains Mono`（等寬數字防跳動）

### 優缺點評估
- **優點**：奶油色 3D 模型對比度最高、細節與暖光效果最搶眼；精準數值輸入與圖層樹極利於**裝修前度尺核對、與訂造傢俬師傅溝通牆櫃尺寸**；Plugin 管理與除錯能力最強。
- **缺點**：左右雙側面板常駐時資訊密度較高，對只想輕鬆漫遊看效果的家人略顯專業硬核；小螢幕（如平板或 13 吋筆電）需收合側欄以換取畫布空間。

---

## 3. 方案三：沉浸式懸浮玻璃空間風（Spatial Glass / Vision-Inspired Floating HUD）

![UI 方案三：沉浸式懸浮玻璃空間風](./concepts/ui_style_3_spatial_glass_hud.png)

> **視覺展示圖**：`docs/concepts/ui_style_3_spatial_glass_hud.png`

### 設計理念（Design Philosophy）
借鏡空間運算介面（Apple VisionOS / Spatial Computing）哲學，徹底捨棄沉重側邊欄，將 **超過 90% 的螢幕面積完全交還給無邊界（Full-Bleed）3D 室內空間**。所有操作介面均化作輕盈通透的毛玻璃懸浮膠囊（Frosted-Glass HUD），僅在需要時於物件旁就地彈出（In-Context Spatial Popover），帶來宛如親身置身新居並徒手擺放傢私的極致沉浸感。

### 版面區域配置（Layout Zones）
1. **全屏無邊界 3D 視口（100% Edge-to-Edge Viewport）**：無論處於 3D 鳥瞰或第一身漫遊，畫面皆鋪滿整個瀏覽器視窗，視覺零阻隔。
2. **頂部中央動態玻璃島（Top-Center Floating Glass Island）**：單一輕量毛玻璃膠囊整合 `[ 3D | 2D | 1st Person ]` 切換掣、`Framing Plan Locked` 鎖頭膠囊與 `Catalog` 展開按鈕，下方極簡顯示目前狀態（`Spatial View · Living Room · 60 FPS`）。
3. **空間情境快換氣泡（In-World Contextual Furniture Popover）**：點擊場景中任何傢私（如奶油模組梳化），其上方隨即浮現專屬毛玻璃氣泡卡片，內置 `Move`、`Rotate`、`Plugins` 快捷鈕以及橫向 `Swap options` 縮圖列，**不用打開大型側邊欄即可原地一鍵更換款式**；傢私底部同步亮起柔和發光移動/旋轉光環。
4. **左下角房間傳送玻璃條（Bottom-Left Room Teleport Strip）**：一鍵以絲滑運鏡滑行或第一身傳送至 `Living`、`Helper Room`、`Master Bed`、`Single Bed`。
5. **右下角同步 2D 結構平面小地圖（Synchronized 2D Framing Plan Mini-Map）**：懸浮毛玻璃卡片實時顯示 304 室的 2D Framing Plan，深色加粗線條與右上角鎖頭明確標示不可改動的結構牆身、窗戶與大門；內部帶有暖琥珀色**第一身視角扇形光錐（FOV Cone）**，用戶點擊小地圖上任意房間即可即時瞬移／漫遊進入。

### 六大用戶需求對應設計
| 用戶需求 | 方案三介面呈現方式 |
| :--- | :--- |
| **1. 3D / 2D 切換掣** | 頂部中央毛玻璃島直接切換 `[ 3D \| 2D \| 1st Person ]`，同時右下角常駐同步 2D Framing Plan 小地圖，點擊可一鍵放大至全屏 2D 平面編輯模式。 |
| **2. 絲滑畫面移動** | 全屏無邊界配合慣性平滑移動與空間傳送過渡（Smooth Glide Teleport），在客廳與各房間穿梭時具備電影級絲滑感。 |
| **3. 傢私 Plugin + Catalog + 自由移動** | 雙層交互：輕量調整時直接點選傢私使用**空間懸浮氣泡（Move / Rotate / Plugins / Swap options）**就地換款與拖移；深度挑選時點擊頂部 `Catalog` 展開懸浮玻璃目錄抽屜。 |
| **4. Framing Plan 結構鎖定** | 頂部玻璃島顯示 `Framing Plan Locked`，右下角 2D 小地圖以高對比深色鎖定牆體＋鎖頭圖示直觀呈現不可動結構，雙重防呆。 |
| **5. 空間佈局與奶油風** | 90% 滿屏視野最大化呈現奶油風材質、木格柵光影與客廳牆櫃工人姐姐房的實際空間比例感，壓迫感測試最真實。 |
| **6. 第一身視角進入房間** | 本方案最強核心體驗：既可用頂部 `1st Person` ＋ WASD/滑鼠自由走動，更可直接點擊左下角房間按鈕或**右下角 2D 小地圖內任意位置**直接步入主人房、單人房或檢視工人姐姐房。 |

### 色彩系統與 Design Tokens
- **Frosted Glass Primary**：`rgba(255, 252, 247, 0.72)` + `backdrop-filter: blur(24px) saturate(160%)`
- **Glass Specular Edge**：`1px solid rgba(255, 255, 255, 0.65)` + subtle inner highlight
- **Glass Elevation Shadow**：`0 12px 32px rgba(40, 32, 24, 0.12)`
- **Active Pill Surface**：`rgba(255, 255, 255, 0.94)` with `#1E1B18` text
- **In-World Floor Gizmo Ring**：`rgba(255, 255, 255, 0.90)` luminous ring + soft warm glow
- **2D Mini-Map Locked Walls / FOV Cone**：`#2B2927`（Locked Structure） / `#E8A85A`（Warm Amber FOV Cone）
- **Typography**：`SF Pro Display` / `Inter` / `Noto Sans TC`（輕盈俐落空間感）

### 優缺點評估
- **優點**：沉浸感最強、最能真實體驗香港居屋單位的實際空間感與動線；**就地懸浮換傢私（In-World Quick Swap）**與**右下角 2D 小地圖點擊傳送**的互動體驗極為驚艷流暢。
- **缺點**：精細的毫米座標編輯、批次圖層管理與 Plugin 參數微調需要額外點開次級浮層；毛玻璃效果需注意 WebGL 疊層效能最佳化（避免低階裝置掉幀）。

---

## 4. 三大 UI 方案橫向對比總表（Comparison Matrix）

| 評估維度 | 方案一：溫潤奶油建築畫冊風<br>（Warm Cream Atelier） | 方案二：專業暗黑空間工作室風<br>（Dark Architectural CAD-Pro） | 方案三：沉浸式懸浮玻璃空間風<br>（Spatial Glass HUD） |
| :--- | :--- | :--- | :--- |
| **視覺主調與風格** | 溫潤米白、畫冊編輯感、與奶油風融合 | 深炭黑高對比、專業工程 CAD 工作室 | 無邊界全屏＋通透毛玻璃、空間運算感 |
| **3D 畫面佔比** | 約 75%（右側抽屜展開時） | 約 65%（左右面板皆展開時） | **約 90%+（極致沉浸全屏）** |
| **3D / 2D 切換便利度** | 底部懸浮膠囊，操作順手 | 頂部中央工具列，專業直覺 | 頂部玻璃島＋右下角同步 2D 小地圖（雙重優勢） |
| **第一身房間漫遊體驗** | 良好（頂部房間跳轉＋底部切換） | 良好（左側鏡頭清單管理清晰） | **最佳（全屏無遮擋＋2D 小地圖點擊瞬移光錐）** |
| **傢私 Catalog 與替換效率** | **極佳（大型雙欄預覽卡片＋拖拉）** | 良好（緊湊網格＋精準尺寸/座標輸入） | **極佳（點選傢私原地彈出快換氣泡＋可開完整目錄）** |
| **Plugin 擴充與圖層管理** | 簡潔友善（分頁分類管理） | **最強（獨立圖層樹＋數值檢查器＋Plugin 管理）** | 輕量直覺（進階管理需展開浮層） |
| **Framing Plan 鎖定清晰度** | 清晰（頂部鎖頭徽章＋碰撞回彈） | **最高（圖層樹逐項上鎖＋視口虛線鎖定標示）** | 清晰（頂部鎖定徽章＋2D 小地圖深色鎖牆） |
| **對屋主/家人友善度** | ★★★★★（零門檻、溫暖直覺） | ★★★☆☆（偏向工程／設計師習慣） | ★★★★★（直覺現代、展示效果最震撼） |
| **對裝修度尺/核圖實用性** | ★★★★☆（卡片尺寸清楚） | ★★★★★（毫米級座標、比例尺、圖層核對） | ★★★★☆（搭配 2D 小地圖直觀檢視動線） |
| **WebGL 60fps 效能負擔** | 低（輕量單層霧面面板） | **極低（純不透明深色停靠面板，零模糊開銷）** | 中（需合理控制 `backdrop-filter` 區域範圍以保 60fps） |

---

## 5. 設計團隊推薦方案與下一步決策（Recommendation）

綜合「**家庭日常討論與第一身漫遊沉浸感**」及「**一年後落實裝修前的精準度尺與訂造傢俬核對**」兩大核心目標，我們建議以下兩種最佳取向供屋主拍板：

1. **首選推薦（互動體驗與空間沉浸感最佳）：方案三「Spatial Glass HUD」＋ 方案一「可收合奶油色 Catalog 抽屜」混合演進**
   - 平常漫遊、開第一身視角走入**主人房 / 單人房 / 客廳牆櫃工人姐姐房**、以及快速比較梳化與茶几款式時，享有 **90%+ 全屏無阻隔視野**、**原地快換氣泡**及**右下角 2D Framing Plan 同步小地圖**。
   - 需要大範圍挑選傢私或安裝新 Plugin 時，一鍵從右側優雅滑出方案一的雙欄奶油色 **Furniture Catalog 抽屜**。
2. **進階工程推薦（重視精準度尺與對比度）：方案二「Dark Architectural Studio / CAD-Pro」**
   - 若屋主偏好如專業室內設計軟件般隨時查看每件傢私與牆身的精確毫米座標、管理完整圖層及高對比檢視奶油風燈光，則直接採用方案二；並可附帶一鍵「沉浸預覽（Hide Panels）」快捷鍵（如按 `Tab`）即時隱藏側欄進入全屏第一身漫遊。

> **請屋主於正式開發前確認以下兩項**：
> 1. 從 **方案一 / 方案二 / 方案三**（或上述 **方案三＋方案一混合版**）中選定心儀的 Model UI 風格。
> 2. 確認 `docs/concepts/target_interior_cream_style.png` 的現代簡約奶油風與客廳牆櫃工人姐姐房風格是否符合期望效果。
