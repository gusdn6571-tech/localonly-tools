import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { ExifRemover } from "@/components/tools/ExifRemover";
import { getTool, toolMetadata } from "@/lib/tools";

const tool = getTool("exif-remover");

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <ExifRemover />
    </ToolPage>
  );
}
