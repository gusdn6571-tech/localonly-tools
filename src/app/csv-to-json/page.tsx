import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { DataConverter } from "@/components/tools/DataConverter";
import { getTask } from "@/lib/tasks";
import { getTool, toolMetadata } from "@/lib/tools";

const task = getTask("csv-to-json");

export const metadata: Metadata = toolMetadata(task);

export default function Page() {
  return (
    <ToolPage tool={getTool(task.tool)} task={task}>
      <DataConverter initialFrom="csv" initialTo="json" />
    </ToolPage>
  );
}
