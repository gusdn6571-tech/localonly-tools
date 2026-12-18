import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { ImageConverter } from "@/components/tools/ImageConverter";
import { getTask } from "@/lib/tasks";
import { getTool, toolMetadata } from "@/lib/tools";

const task = getTask("compress-images");

export const metadata: Metadata = toolMetadata(task);

export default function Page() {
  return (
    <ToolPage tool={getTool(task.tool)} task={task}>
      <ImageConverter initialType="image/jpeg" initialQuality={75} />
    </ToolPage>
  );
}
