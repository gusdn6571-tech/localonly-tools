"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { CheckIcon, CopyIcon, DownloadIcon, SwapIcon } from "@/components/icons";
import type { CsvDelimiter } from "@/lib/csv";
import {
  convertData,
  DEFAULT_OPTIONS,
  detectFormat,
  FILE_INFO,
  FORMAT_LABEL,
  type ConvertOptions,
  type DataFormat,
} from "@/lib/data-convert";
import { downloadBlob, formatBytes, splitName } from "@/lib/files";
import { useDropGuard } from "@/lib/use-drop-guard";

const FORMATS: DataFormat[] = ["json", "csv", "yaml"];

const SAMPLE = JSON.stringify(
  [
    { id: 1001, name: "Ada Park", email: "ada@example.com", plan: { tier: "team", seats: 12 }, active: true },
    { id: 1002, name: "Lin, Qiang", email: "lin@example.com", plan: { tier: "solo", seats: 1 }, active: false },
    { id: 1003, name: "Sam Okafor", email: "sam@example.com", plan: { tier: "team", seats: 40 }, active: true },
  ],
  null,
  2,
);

const DELIMITERS: { value: CsvDelimiter | "auto"; label: string }[] = [
  { value: "auto", label: "Detect automatically" },
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
  { value: "|", label: "Pipe" },
];

const PANE_TEXT = "field block h-80 w-full resize-y whitespace-pre font-mono text-[13px] leading-5 lg:h-[26rem]";

function FormatPicker({ label, value, onChange }: { label: string; value: DataFormat; onChange: (format: DataFormat) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {FORMATS.map((format) => (
        <button key={format} type="button" aria-pressed={value === format} onClick={() => onChange(format)}>
          {FORMAT_LABEL[format]}
        </button>
      ))}
    </div>
  );
}

/** The sample in the format a page starts with, so "Load sample" on /csv-to-json loads CSV. */
function sampleIn(format: DataFormat): string {
  if (format === "json") return SAMPLE;
  const converted = convertData(SAMPLE, "json", format, DEFAULT_OPTIONS);
  return converted.ok ? converted.output : SAMPLE;
}

/** The starting formats can be set by a task page such as /yaml-to-json. */
export function DataConverter({
  initialFrom = "json",
  initialTo = "csv",
}: {
  initialFrom?: DataFormat;
  initialTo?: DataFormat;
}) {
  const [input, setInput] = useState("");
  const [from, setFrom] = useState<DataFormat>(initialFrom);
  const [to, setTo] = useState<DataFormat>(initialTo);
  const [options, setOptions] = useState<ConvertOptions>(DEFAULT_OPTIONS);
  const [sourceName, setSourceName] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  useDropGuard();

  // Typing stays responsive on large inputs: conversion follows a beat behind the keystrokes.
  const deferredInput = useDeferredValue(input);
  const result = useMemo(() => convertData(deferredInput, from, to, options), [deferredInput, from, to, options]);
  const output = result.ok ? result.output : "";

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setFileError(`${file.name} is ${formatBytes(file.size)}. Files over 50 MB are too large to edit in a text box.`);
      return;
    }
    const text = await file.text();
    setFileError("");
    setInput(text);
    setFrom(detectFormat(text, file.name));
    setSourceName(file.name);
  };

  const onDrop = (event: DragEvent<HTMLTextAreaElement>) => {
    const file = event.dataTransfer.files[0];
    if (!file) return;
    event.preventDefault();
    void openFile(file);
  };

  const swap = () => {
    if (output) setInput(output);
    setFrom(to);
    setTo(from);
    setSourceName("");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
    } catch {
      setFileError("This browser didn't allow copying. Select the output and copy it by hand.");
    }
  };

  const download = () => {
    const info = FILE_INFO[to];
    const base = sourceName ? splitName(sourceName).base : "converted";
    downloadBlob(new Blob([output], { type: `${info.mime};charset=utf-8` }), `${base}.${info.extension}`);
  };

  const set = <K extends keyof ConvertOptions>(key: K, value: ConvertOptions[K]) =>
    setOptions((current) => ({ ...current, [key]: value }));

  const csvInvolved = from === "csv" || to === "csv";

  return (
    <div className="space-y-5">
      {/* On wide screens both panes share three rows (controls, text, status) so they stay aligned. */}
      <div className="grid gap-x-4 gap-y-2 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto]">
        <section aria-label="Input" className="grid gap-y-2 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:grid-rows-subgrid">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FormatPicker label="Input format" value={from} onChange={setFrom} />
            <div className="flex gap-1">
              <button type="button" className="btn btn-quiet" onClick={() => fileInput.current?.click()}>
                Open file
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => {
                  setInput(sampleIn(initialFrom));
                  setFrom(initialFrom);
                  setSourceName("");
                  setFileError("");
                }}
              >
                Load sample
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setInput("")} disabled={!input}>
                Clear
              </button>
            </div>
            <input
              ref={fileInput}
              type="file"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              accept=".json,.csv,.tsv,.yaml,.yml,.txt,application/json,text/csv,text/plain"
              onChange={(event) => {
                void openFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
          <textarea
            className={PANE_TEXT}
            aria-label={`${FORMAT_LABEL[from]} input`}
            placeholder={`Paste ${FORMAT_LABEL[from]} here, or drop a file`}
            value={input}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(event) => setInput(event.target.value)}
            onPaste={(event) => {
              // Pasting into an empty box: work out the format so the first result is right.
              const text = event.clipboardData.getData("text");
              if (!input.trim() && text.trim()) setFrom(detectFormat(text));
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={onDrop}
          />
          <div className="min-h-6 text-sm" aria-live="polite">
            {fileError ? (
              <p className="font-medium text-danger">{fileError}</p>
            ) : !deferredInput.trim() ? (
              <p className="text-muted">Paste text, drop a file onto the box, or load the sample to try it.</p>
            ) : result.ok ? (
              <p className="flex items-center gap-1.5 font-medium text-seal">
                <CheckIcon />
                Valid {FORMAT_LABEL[from]}: {result.summary}
              </p>
            ) : (
              <div className="text-danger">
                <p className="font-semibold">This isn&rsquo;t valid {FORMAT_LABEL[from]} yet</p>
                <pre className="mt-1 overflow-x-auto whitespace-pre-wrap font-mono text-[13px] leading-5">{result.error}</pre>
              </div>
            )}
          </div>
        </section>

        <div className="flex justify-center py-1 lg:col-start-2 lg:row-start-2 lg:items-center lg:py-0">
          <button type="button" className="btn btn-icon" onClick={swap} aria-label="Swap input and output" title="Swap input and output">
            <SwapIcon className="rotate-90 lg:rotate-0" />
          </button>
        </div>

        <section aria-label="Output" className="grid gap-y-2 lg:col-start-3 lg:row-span-3 lg:row-start-1 lg:grid-rows-subgrid">
          <div className="flex flex-wrap items-center justify-between gap-2 lg:self-end">
            <FormatPicker label="Output format" value={to} onChange={setTo} />
            <div className="flex gap-1">
              <button type="button" className="btn" onClick={copy} disabled={!output}>
                {copied ? <CheckIcon /> : <CopyIcon />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button type="button" className="btn btn-primary" onClick={download} disabled={!output}>
                <DownloadIcon />
                Download .{FILE_INFO[to].extension}
              </button>
            </div>
          </div>
          <textarea
            className={PANE_TEXT}
            aria-label={`${FORMAT_LABEL[to]} output`}
            placeholder={`${FORMAT_LABEL[to]} appears here`}
            value={output}
            wrap="off"
            spellCheck={false}
            readOnly
          />
          <p className="min-h-6 text-sm text-muted">
            {output && `${output.split("\n").length.toLocaleString("en-US")} lines, ${formatBytes(new Blob([output]).size)}`}
          </p>
        </section>
      </div>

      <fieldset className="panel flex flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3 text-sm">
        <legend className="sr-only">Conversion options</legend>
        {to !== "csv" && (
          <label className="flex items-center gap-2 font-semibold">
            Indent
            {to === "json" ? (
              <select
                className="field font-normal"
                value={String(options.indent)}
                onChange={(event) => {
                  const value = event.target.value;
                  set("indent", value === "tab" ? "tab" : (Number(value) as 0 | 2 | 4));
                }}
              >
                <option value="2">2 spaces</option>
                <option value="4">4 spaces</option>
                <option value="tab">Tabs</option>
                <option value="0">None (minified)</option>
              </select>
            ) : (
              <select
                className="field font-normal"
                value={options.indent === 4 ? "4" : "2"}
                onChange={(event) => set("indent", event.target.value === "4" ? 4 : 2)}
              >
                <option value="2">2 spaces</option>
                <option value="4">4 spaces</option>
              </select>
            )}
          </label>
        )}
        {csvInvolved && (
          <label className="flex items-center gap-2 font-semibold">
            CSV delimiter
            <select
              className="field font-normal"
              value={options.delimiter}
              onChange={(event) => set("delimiter", event.target.value as CsvDelimiter | "auto")}
            >
              {DELIMITERS.map((delimiter) => (
                <option key={delimiter.label} value={delimiter.value}>
                  {delimiter.value === "auto" && to === "csv" && from !== "csv" ? "Comma (default)" : delimiter.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {from === "csv" && (
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={options.detectTypes} onChange={(event) => set("detectTypes", event.target.checked)} />
            Detect numbers and booleans
          </label>
        )}
        {from === to && <p className="text-muted">Same format on both sides: the output is your input, validated and re-indented.</p>}
      </fieldset>
    </div>
  );
}
