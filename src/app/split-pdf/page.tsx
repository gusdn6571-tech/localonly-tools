import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { PdfTool } from "@/components/tools/PdfTool";
import { getTask } from "@/lib/tasks";
import { getTool, toolMetadata } from "@/lib/tools";

const task = getTask("split-pdf");

export const metadata: Metadata = toolMetadata(task);

export default function Page() {
  return (
    <ToolPage tool={getTool(task.tool)} task={task}>
      <PdfTool initialMode="extract" />
    </ToolPage>
  );
}
