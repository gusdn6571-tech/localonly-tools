import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { ImageConverter } from "@/components/tools/ImageConverter";
import { getTool, toolMetadata } from "@/lib/tools";

const tool = getTool("image-converter");

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <ImageConverter />
    </ToolPage>
  );
}
