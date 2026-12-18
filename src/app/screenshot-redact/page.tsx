import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { ScreenshotRedactor } from "@/components/tools/ScreenshotRedactor";
import { getTool, toolMetadata } from "@/lib/tools";

const tool = getTool("screenshot-redact");

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <ScreenshotRedactor />
    </ToolPage>
  );
}
