import { NO_UPLOAD_ANSWER, type ToolSlug } from "./tools.ts";

/**
 * A page for one job people search for by name ("heic to jpg", "merge pdf"). It opens an existing
 * tool with the right settings already chosen, and has its own heading, steps and answers.
 * Add one only when the job needs different answers from the pages that exist: a page that just
 * swaps a keyword is a doorway page, which search engines penalise.
 */
export type Task = {
  slug: string;
  tool: ToolSlug;
  name: string;
  /** One line for link lists. */
  summary: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  steps: string[];
  faq: { question: string; answer: string }[];
};

const PASSWORD_ANSWER =
  "No. An encrypted PDF can't be read without its password, and this tool doesn't ask for one. Save an unlocked copy from your PDF reader first, then add that copy.";

export const TASKS: Task[] = [
  {
    slug: "heic-to-jpg",
    tool: "image-converter",
    name: "HEIC to JPG",
    summary: "Turn iPhone .heic photos into JPGs that open anywhere.",
    metaTitle: "Convert HEIC to JPG in Your Browser, No Upload",
    metaDescription:
      "Turn iPhone HEIC photos into JPG files that open on any device. Convert a whole batch and download one ZIP. Runs in your browser: photos are never uploaded.",
    h1: "Convert HEIC to JPG",
    intro:
      "iPhones save photos as .heic files, which Windows, older apps and many upload forms can't open. Drop them here to get ordinary JPGs. The conversion happens on your device, so the photos are never uploaded.",
    steps: [
      "Drop your .heic or .heif photos. A whole batch at once is fine.",
      "JPG at quality 90 is already selected, which keeps photos looking like the originals. Lower it if you need smaller files.",
      "Convert, then download each JPG or the whole batch as one ZIP.",
    ],
    faq: [
      {
        question: "What is a HEIC file?",
        answer:
          "HEIC is the format iPhones and iPads have used for photos since iOS 11. It stores a photo in roughly half the space of a JPG of similar quality, but many Windows programs, web forms and older devices can't open it.",
      },
      {
        question: "Does converting HEIC to JPG lose quality?",
        answer:
          "A little, because JPG is a lossy format. At quality 90 the difference isn't visible in normal viewing. The JPG is usually larger than the HEIC it came from, because JPG compresses less efficiently.",
      },
      {
        question: "Can I convert many HEIC files at once?",
        answer:
          "Yes. Drop as many as you like. They are converted one after another on your device and can be downloaded together as a ZIP. The only limit is your device's memory.",
      },
      {
        question: "Is the location data kept in the JPG?",
        answer:
          "No. Each JPG is written from pixels only, so GPS position, camera details and dates are not carried over. The photo's rotation is applied to the pixels first, so it stays upright.",
      },
      {
        question: "What happens with Live Photos?",
        answer: "You get the still image. The short video that belongs to a Live Photo is not converted.",
      },
      {
        question: "How do I stop my iPhone from saving HEIC photos?",
        answer:
          "In Settings, open Camera, then Formats, and choose Most Compatible. New photos are then saved as JPG. Photos you have already taken stay HEIC, which is where this converter helps.",
      },
      { question: "Are my photos uploaded?", answer: NO_UPLOAD_ANSWER },
    ],
  },
  {
    slug: "webp-to-jpg",
    tool: "image-converter",
    name: "WebP to JPG",
    summary: "Change .webp images saved from the web into JPG or PNG.",
    metaTitle: "Convert WebP to JPG or PNG, No Upload",
    metaDescription:
      "Turn WebP images saved from websites into JPG or PNG files your editor and upload forms accept. Batch convert in your browser: nothing is uploaded.",
    h1: "Convert WebP to JPG",
    intro:
      "Saved an image from a website and got a .webp file that your editor, slide deck or upload form won't take? Drop it here to get a JPG, or a PNG if it has a transparent background.",
    steps: [
      "Drop your .webp files.",
      "JPG is already selected. Switch to PNG for logos, icons and anything with a transparent background.",
      "Convert, then download single files or the whole batch as a ZIP.",
    ],
    faq: [
      {
        question: "Why do websites use WebP?",
        answer:
          "WebP files are smaller than JPG and PNG at the same quality, so pages load faster. Browsers open them without trouble, but some editors, office programs and upload forms still don't accept them.",
      },
      {
        question: "Should I pick JPG or PNG?",
        answer:
          "Pick JPG for photos. Pick PNG for logos, icons, screenshots and anything with a transparent background: JPG can't store transparency, so transparent areas are filled with white.",
      },
      {
        question: "Does converting WebP to JPG lose quality?",
        answer:
          "Slightly. Most WebP files are already lossy, and saving as JPG compresses the picture a second time. At quality 90 the change is hard to see. PNG adds no further loss, at the cost of a larger file.",
      },
      {
        question: "What happens to animated WebP files?",
        answer: "Only the first frame is converted. JPG and PNG can't hold animation.",
      },
      {
        question: "Can I convert a folder of WebP files in one go?",
        answer:
          "Yes. Select or drop all of them together. Each file is converted on your device, and the results download as one ZIP with the original file names.",
      },
      { question: "Are the WebP files uploaded?", answer: NO_UPLOAD_ANSWER },
    ],
  },
  {
    slug: "compress-images",
    tool: "image-converter",
    name: "Compress images",
    summary: "Shrink photos for email, the web or an upload limit.",
    metaTitle: "Compress Images in Your Browser, No Upload",
    metaDescription:
      "Make JPG, PNG and WebP images smaller with a quality slider and optional resize, and see the before and after size of every file. Nothing is uploaded.",
    h1: "Compress images",
    intro:
      "Make photos small enough for an email, a web page or an upload limit. Pick a quality, set a maximum size in pixels if you want, and compare the before and after size of every file.",
    steps: [
      "Drop the images you want to shrink.",
      "JPG at quality 75 is already selected, a good balance for photos. Pick WebP for even smaller files, or type a longest side such as 1920 to scale the images down too.",
      "Convert and read the size change next to each file. Adjust and convert again until it fits, then download.",
    ],
    faq: [
      {
        question: "How much smaller will my images get?",
        answer:
          "It depends on the picture. A photo straight from a phone often drops to less than half its size as a JPG at quality 75, and scaling it down to 1920 pixels on the longest side saves much more. The exact before and after sizes are shown for every file, so you can try settings before you download anything.",
      },
      {
        question: "Which settings work for email and for the web?",
        answer:
          "For email, JPG at quality 75 with the longest side set to 1600 or 1920 keeps photos sharp on a screen at a fraction of the size. For a website, WebP at 75 to 80 gives the smallest files that every current browser can open.",
      },
      {
        question: "How do I get under a size limit, such as 1 MB?",
        answer:
          "Lower the quality in steps of ten and convert again: the new size appears next to each file. If quality 50 is still too big, reduce the longest side instead. Halving the width and height removes about three quarters of the pixels.",
      },
      {
        question: "Why didn't my PNG get smaller?",
        answer:
          "PNG is lossless, so saving a PNG as a PNG can't drop any detail, and the quality slider is turned off for it. To shrink a PNG, convert it to WebP, which also keeps transparency, or to JPG if it is a photo.",
      },
      {
        question: "Does compressing remove metadata?",
        answer:
          "Yes. Compressed files are written from pixels only, so GPS position and camera details are gone. That also saves a little space.",
      },
      { question: "Are my images uploaded while they are compressed?", answer: NO_UPLOAD_ANSWER },
    ],
  },
  {
    slug: "merge-pdf",
    tool: "pdf-merge-split",
    name: "Merge PDF",
    summary: "Join several PDFs into one file, in the order you choose.",
    metaTitle: "Merge PDF Files in Your Browser, No Upload",
    metaDescription:
      "Combine several PDFs into one file, in the order you set. The files are merged on your computer, so contracts and invoices are never uploaded.",
    h1: "Merge PDF files",
    intro:
      "Combine several PDFs into a single file, in the order you choose. The documents are joined on your computer, so contracts, invoices and scans never reach a server.",
    steps: [
      "Add two or more PDFs.",
      "Drag the files into the order you want, or use the arrows next to each one.",
      "Name the result and download the merged PDF. The originals are not changed.",
    ],
    faq: [
      {
        question: "Is it safe to merge confidential PDFs here?",
        answer:
          "The files are opened and joined by code running in this browser tab. Nothing is sent to a server, and nothing is kept once you close the page. To see for yourself, go offline after the page has loaded: merging still works.",
      },
      {
        question: "How do I change the order of the files?",
        answer:
          "Drag a file to a new position, or use the up and down arrows next to it. The merged PDF follows the list from top to bottom.",
      },
      {
        question: "How many PDFs can I merge, and how large can they be?",
        answer:
          "There is no fixed limit, because nothing is uploaded. The ceiling is what your device's memory can hold, so a phone gives up on very large scans sooner than a laptop does.",
      },
      {
        question: "Can I merge only some pages of a PDF?",
        answer:
          "Yes, in two steps. Use the Extract pages mode to save the pages you need as a new file, then add that file to the merge.",
      },
      {
        question: "Does merging lower the quality?",
        answer:
          "No. Pages are copied as they are, with their text, fonts, images and vector graphics. Nothing is re-rendered or recompressed. Bookmarks and fillable form fields may not carry over into the merged file.",
      },
      { question: "Can it merge password-protected PDFs?", answer: PASSWORD_ANSWER },
    ],
  },
  {
    slug: "split-pdf",
    tool: "pdf-merge-split",
    name: "Split PDF",
    summary: "Pull pages out of a PDF, or save every page as its own file.",
    metaTitle: "Split PDF & Extract Pages, No Upload",
    metaDescription:
      "Extract the pages you need from a PDF, leave out the rest, or save every page as its own file. Works in your browser: the document is never uploaded.",
    h1: "Split a PDF or extract pages",
    intro:
      "Keep only the pages you need from a long PDF, or break it into one file per page. The document is read and rewritten on your computer and is never uploaded.",
    steps: [
      "Add one PDF.",
      "Type the pages to keep, such as 1-3, 7. Choose one PDF with those pages, or one PDF per page.",
      "Download the new PDF, or the ZIP of single pages. The original is not changed.",
    ],
    faq: [
      {
        question: "How do I write page ranges?",
        answer:
          "Separate pages with commas and use a hyphen for a range: 1-3, 7, 10-12 keeps pages 1, 2, 3, 7, 10, 11 and 12. Pages come out in the order you type them.",
      },
      {
        question: "How do I delete pages from a PDF?",
        answer:
          "List the pages you want to keep and leave out the rest. To drop page 4 from a ten-page file, type 1-3, 5-10.",
      },
      {
        question: "Can I save every page as a separate file?",
        answer:
          "Yes. Choose \"One PDF per page, in a ZIP\" and you get a separate PDF for each page you listed.",
      },
      {
        question: "Can I reorder pages at the same time?",
        answer:
          "Yes. Pages are written in the order you list them, so 3, 1, 2 moves page 3 to the front and 10-1 reverses a ten-page document.",
      },
      {
        question: "Does splitting lower the quality?",
        answer:
          "No. Pages are copied without being re-rendered, so text stays selectable and images keep their resolution.",
      },
      {
        question: "Is the PDF uploaded while it is split?",
        answer:
          "No. The PDF is opened and rewritten by code running in this browser tab, which makes the tool usable for payslips, contracts and medical letters. Nothing is kept once you close the page.",
      },
      { question: "Can I split a password-protected PDF?", answer: PASSWORD_ANSWER },
    ],
  },
  {
    slug: "json-to-csv",
    tool: "json-csv-converter",
    name: "JSON to CSV",
    summary: "Turn a JSON array into a CSV file a spreadsheet can open.",
    metaTitle: "JSON to CSV Converter, Runs in Your Browser",
    metaDescription:
      "Paste JSON and get CSV as you type. Nested objects become dotted columns, and errors show their line and column. Your data stays in the browser.",
    h1: "Convert JSON to CSV",
    intro:
      "Paste a JSON array or open a .json file and get a CSV you can open in Excel or Google Sheets. It converts as you type, and the data never leaves your browser.",
    steps: [
      "Paste JSON on the left, or open a .json file.",
      "CSV appears on the right as you type. Pick a delimiter if your spreadsheet expects semicolons or tabs.",
      "Copy the CSV, or download it as a .csv file.",
    ],
    faq: [
      {
        question: "What shape of JSON works best?",
        answer:
          "A list of objects: each object becomes a row and each key becomes a column. A single object becomes one row, and a list of plain values becomes one column named value.",
      },
      {
        question: "How are nested objects handled?",
        answer:
          "They are flattened into dotted column names, so {\"user\": {\"name\": \"Ada\"}} becomes a column called user.name. A list inside a row is kept as JSON text in a single cell.",
      },
      {
        question: "What if the objects don't all have the same keys?",
        answer:
          "The CSV gets a column for every key that appears anywhere in the list. A row that lacks a key gets an empty cell in that column.",
      },
      {
        question: "Why does everything land in one column in Excel?",
        answer:
          "In many regions Excel expects semicolons between values, not commas. Choose Semicolon as the delimiter here, download the file again and reopen it.",
      },
      {
        question: "What happens if the JSON is invalid?",
        answer:
          "Instead of a result you get the error with its line and column, so a missing quote or a trailing comma is quick to find.",
      },
      {
        question: "Is my JSON sent to a server?",
        answer:
          "No. Parsing and conversion run in this browser tab, which makes the tool suitable for API responses, customer exports and other data you can't paste into an online service.",
      },
    ],
  },
  {
    slug: "csv-to-json",
    tool: "json-csv-converter",
    name: "CSV to JSON",
    summary: "Turn spreadsheet rows into a JSON array of objects.",
    metaTitle: "CSV to JSON Converter, Runs in Your Browser",
    metaDescription:
      "Paste CSV and get a JSON array of objects as you type. Detects the delimiter, numbers and booleans. Your data stays in the browser.",
    h1: "Convert CSV to JSON",
    intro:
      "Paste rows from a spreadsheet or open a .csv file and get a JSON array with one object per row. The first row supplies the keys.",
    steps: [
      "Paste CSV on the left, or open a .csv or .tsv file.",
      "JSON appears on the right. Change the indent, or turn off number detection to keep every value as text.",
      "Copy the JSON, or download it as a .json file.",
    ],
    faq: [
      {
        question: "How is CSV turned into JSON?",
        answer:
          "The first row is read as column names. Every row after it becomes an object that uses those names as keys, and the result is a list of those objects.",
      },
      {
        question: "Which delimiters are supported?",
        answer:
          "Comma, semicolon, tab and pipe. The delimiter is detected from the first line, or you can choose one yourself.",
      },
      {
        question: "Are numbers and true or false converted?",
        answer:
          "Yes. Cells such as 42, true and null become numbers, booleans and null. Values with leading zeros, like ZIP codes, and integers too long to store exactly stay as text so no digits are lost.",
      },
      {
        question: "What about commas and line breaks inside a cell?",
        answer:
          "A cell wrapped in double quotes can contain commas, line breaks and doubled quotes. It is read as one value, the way spreadsheets write it.",
      },
      {
        question: "Does a column like user.name become a nested object?",
        answer: "No. The column name is used as the key exactly as written, so each row becomes a flat object.",
      },
      {
        question: "What happens to empty cells?",
        answer: "An empty cell becomes an empty string, so every object in the list has the same keys.",
      },
      {
        question: "Is my spreadsheet data uploaded?",
        answer:
          "No. The rows are parsed in this browser tab and are not sent anywhere, so customer lists and exports with personal data stay on your device.",
      },
    ],
  },
  {
    slug: "yaml-to-json",
    tool: "json-csv-converter",
    name: "YAML to JSON",
    summary: "Convert config files between YAML and JSON, with validation.",
    metaTitle: "YAML to JSON Converter & Validator, No Upload",
    metaDescription:
      "Paste YAML and get JSON as you type, with errors shown by line and column. Handles multi-document files and merge keys. Nothing you paste leaves your browser.",
    h1: "Convert YAML to JSON",
    intro:
      "Paste a YAML config or open a .yaml file and get JSON as you type. Config files often hold tokens and passwords, so this one is converted in your browser and never sent anywhere.",
    steps: [
      "Paste YAML on the left, or open a .yaml or .yml file.",
      "JSON appears on the right. A syntax problem is reported with its line and column.",
      "Copy the JSON or download it. Use the swap button between the two boxes to go from JSON back to YAML.",
    ],
    faq: [
      {
        question: "Does it validate my YAML?",
        answer:
          "Yes. If the YAML can't be parsed, you get the error with its line and column in place of a result. Uneven indentation and unclosed brackets are the usual causes.",
      },
      {
        question: "What happens to comments?",
        answer: "They are dropped. JSON has no comment syntax, so only the data is carried over.",
      },
      {
        question: "Are anchors, aliases and merge keys supported?",
        answer:
          "Yes. An alias is replaced by the value it points to, and a merge key (<<) copies the anchored keys into the mapping, so the JSON holds the fully expanded data.",
      },
      {
        question: "Can it convert a file with several documents?",
        answer:
          "Yes. A file that separates documents with --- lines, such as a set of Kubernetes manifests, becomes a JSON list with one entry per document.",
      },
      {
        question: "Why did 1.10 turn into 1.1, or 0123 into 123?",
        answer:
          "Unquoted, those are numbers in YAML, and a number doesn't keep leading or trailing zeros. Put quotes around values that must stay text, such as version strings and ZIP codes.",
      },
      {
        question: "Why did yes and no stay as text?",
        answer:
          "This converter follows YAML 1.2, where only true and false are booleans. Older tools that follow YAML 1.1 also read yes, no, on and off as booleans.",
      },
      {
        question: "Can I convert JSON to YAML as well?",
        answer: "Yes. Press the swap button between the two boxes, or pick JSON on the left and YAML on the right.",
      },
    ],
  },
];

export function getTask(slug: string): Task {
  const task = TASKS.find((t) => t.slug === slug);
  if (!task) throw new Error(`Unknown task page: ${slug}`);
  return task;
}
