import React, { useState } from 'react';
import { FileSpreadsheet, Ruler } from 'lucide-react';
import { buildBomCsv, buildBomLines } from '../export/bom';
import { downloadBlob, localDateStamp, svgToPngBlob } from '../export/download';
import { buildFloorPlanSvg, SHEET } from '../export/floorPlan';
import { FRAMING_PLAN, TV_WALL_MILLWORK, useModelStore } from '../store/useModelStore';

/** A3 at about 254 dpi */
const PNG_PX_PER_MM = 10;

interface ExportMenuItemsProps {
  onDone: (message: string, tone?: 'ok' | 'err') => void;
}

/** Layout menu entries that export the furniture list (BOM) and the dimensioned floor plan. */
export const ExportMenuItems: React.FC<ExportMenuItemsProps> = ({ onDone }) => {
  const [busy, setBusy] = useState(false);

  const currentLines = () => {
    const { furniture, catalogItems } = useModelStore.getState();
    return buildBomLines(furniture, catalogItems, FRAMING_PLAN);
  };

  const handleExportBom = () => {
    const csv = buildBomCsv(currentLines(), FRAMING_PLAN);
    downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      `ko-hei-304-furniture-list-${localDateStamp()}.csv`
    );
    onDone('已匯出傢俬清單，可用 Excel 開啟');
  };

  const handleExportPlan = async () => {
    setBusy(true);
    try {
      const date = localDateStamp();
      const svg = buildFloorPlanSvg({
        plan: FRAMING_PLAN,
        lines: currentLines(),
        helperVariant: useModelStore.getState().helperVariant,
        tvMillwork: TV_WALL_MILLWORK,
        dateLabel: date,
      });
      const png = await svgToPngBlob(svg, SHEET.width * PNG_PX_PER_MM, SHEET.height * PNG_PX_PER_MM);
      downloadBlob(png, `ko-hei-304-floor-plan-${date}.png`);
      onDone('已匯出平面尺寸圖（A3，1:30）');
    } catch (err) {
      console.error(err);
      onDone('平面尺寸圖匯出失敗，請再試一次', 'err');
    } finally {
      setBusy(false);
    }
  };

  const itemClass =
    'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-cream-espresso transition hover:bg-cream-sand/65 disabled:opacity-50';

  return (
    <>
      <button type="button" role="menuitem" onClick={handleExportBom} className={itemClass}>
        <FileSpreadsheet className="h-3.5 w-3.5 text-cream-caramel" />
        <span>匯出傢俬清單 (Excel)</span>
      </button>
      <button type="button" role="menuitem" onClick={handleExportPlan} disabled={busy} className={itemClass}>
        <Ruler className="h-3.5 w-3.5 text-cream-caramel" />
        <span>匯出平面尺寸圖 (PNG)</span>
      </button>
    </>
  );
};
