import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { DataConverter } from "@/components/tools/DataConverter";
import { getTask } from "@/lib/tasks";
import { getTool, toolMetadata } from "@/lib/tools";

const task = getTask("json-to-csv");

export const metadata: Metadata = toolMetadata(task);

export default function Page() {
  return (
    <ToolPage tool={getTool(task.tool)} task={task}>
      <DataConverter initialFrom="json" initialTo="csv" />
    </ToolPage>
  );
}
