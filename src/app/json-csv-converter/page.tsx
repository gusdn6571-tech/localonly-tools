import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { DataConverter } from "@/components/tools/DataConverter";
import { getTool, toolMetadata } from "@/lib/tools";

const tool = getTool("json-csv-converter");

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolPage tool={tool}>
      <DataConverter />
    </ToolPage>
  );
}
