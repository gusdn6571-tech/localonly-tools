import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { PdfTool } from "@/components/tools/PdfTool";
import { getTool, toolMetadata } from "@/lib/tools";

const tool = getTool("pdf-merge-split");

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <PdfTool />
    </ToolPage>
  );
}
