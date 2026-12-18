import type { Metadata } from "next";
import { SHARE_IMAGE, SITE_NAME } from "./site.ts";

export type ToolSlug =
  | "exif-remover"
  | "image-converter"
  | "pdf-merge-split"
  | "screenshot-redact"
  | "json-csv-converter";

export type Tool = {
  slug: ToolSlug;
  name: string;
  navLabel: string;
  /** One line for the tool list on the home page. */
  summary: string;
  formats: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  category: "MultimediaApplication" | "UtilitiesApplication" | "DeveloperApplication";
  steps: string[];
  faq: { question: string; answer: string }[];
};

export const NO_UPLOAD_ANSWER =
  "No. The file is read by JavaScript running in this browser tab, and the result is built on your device. There is no server that receives files. You can check by opening your browser's network panel while you use the tool, or by going offline after the page has loaded: it keeps working.";

export const TOOLS: Tool[] = [
  {
    slug: "exif-remover",
    name: "EXIF Remover",
    navLabel: "EXIF remover",
    summary: "See the hidden location, camera and date details inside a photo, then download a copy without them.",
    formats: "JPG, PNG, WebP",
    metaTitle: "Remove EXIF & GPS Data From Photos, No Upload",
    metaDescription:
      "Strip GPS location, camera details and other hidden metadata from JPG, PNG and WebP photos. Runs entirely in your browser, so your photos are never uploaded.",
    h1: "Remove EXIF and GPS data from photos",
    intro:
      "Photos carry hidden details: where they were taken, when, and on which device. Drop your images to see what's inside and download clean copies with all of it removed.",
    category: "MultimediaApplication",
    steps: [
      "Drop one or more JPG, PNG or WebP images.",
      "Read the list of hidden data found in each one: GPS coordinates, camera model, dates, embedded thumbnails.",
      "Download the clean copies one at a time, or all together as a ZIP.",
    ],
    faq: [
      { question: "Are my photos uploaded anywhere?", answer: NO_UPLOAD_ANSWER },
      {
        question: "What exactly gets removed?",
        answer:
          "Everything that isn't pixels: EXIF tags (GPS position, camera and lens, dates, serial numbers), XMP and IPTC blocks, comments, color profiles, embedded thumbnails, and data stored after the image such as motion-photo video. Each clean copy is scanned again after it is written, and the result of that check is shown next to the file.",
      },
      {
        question: "Does removing metadata reduce image quality?",
        answer:
          "PNG files are rewritten losslessly. JPG and WebP files are re-encoded at high quality (92), which looks the same in normal use but is not bit-for-bit identical. Wide-gamut photos are converted to standard sRGB color, and animated images keep only their first frame.",
      },
      {
        question: "Will my photo end up rotated the wrong way?",
        answer:
          "No. Phones often store a photo sideways and rely on an EXIF tag to turn it upright. The rotation is applied to the pixels before the tag is dropped, so the clean copy looks the same as the original.",
      },
      {
        question: "Why does EXIF data matter for privacy?",
        answer:
          "A photo taken on a phone can include coordinates accurate to a few meters, which is enough to find a home or an office. Many social networks strip this on upload, but email, chat attachments, shared drives and many forums pass it along untouched.",
      },
    ],
  },
  {
    slug: "image-converter",
    name: "Image Converter",
    navLabel: "Image converter",
    summary:
      "Convert a batch of images, iPhone HEIC photos included, to JPG, PNG or WebP, shrink them with a quality slider and download one ZIP.",
    formats: "HEIC, WebP, PNG, JPG",
    metaTitle: "Convert & Compress Images: JPG, PNG, WebP, HEIC",
    metaDescription:
      "Convert iPhone HEIC photos and other images to JPG, PNG or WebP in batches, with a quality slider and ZIP download. Runs in your browser: nothing is uploaded.",
    h1: "Convert and compress images",
    intro:
      "Turn a batch of images, including HEIC photos from an iPhone, into JPG, PNG or WebP, shrink them with the quality slider, and download everything as one ZIP.",
    category: "MultimediaApplication",
    steps: [
      "Drop your images. JPG, PNG, WebP and HEIC always work; GIF, BMP and AVIF work if your browser can open them.",
      "Pick the output format and quality. Set a maximum side length if the images should also be scaled down.",
      "Convert, compare the sizes, then download single files or the whole batch as a ZIP.",
    ],
    faq: [
      {
        question: "Which format should I choose?",
        answer:
          "WebP gives the smallest files for both photos and graphics and opens in every current browser. JPG is the safest choice for photos that must open everywhere, including old software. PNG is lossless and keeps transparency, but photo files get much larger.",
      },
      {
        question: "What does the quality slider do?",
        answer:
          "For JPG and WebP it trades detail for file size. 75 to 85 is a good range for the web; above 90, files grow quickly with little visible gain. PNG is lossless, so the slider is turned off for it.",
      },
      {
        question: "Is there a limit on file size or number of files?",
        answer:
          "There is no upload limit because nothing is uploaded. The practical limit is your device's memory: hundreds of ordinary photos are fine, while a single image above roughly 100 megapixels may fail in some browsers.",
      },
      {
        question: "Do converted images keep EXIF data?",
        answer:
          "No. Converted files are written from pixels only, so GPS position, camera details and other metadata are not carried over.",
      },
      {
        question: "Can it convert HEIC photos from an iPhone to JPG?",
        answer:
          "Yes. Drop .heic or .heif files and pick JPG, PNG or WebP. A browser that can open HEIC itself does so; in the others, such as Chrome, Edge and Firefox, a decoder that is part of this page reads the file. Either way the photo stays on your device. A Live Photo gives its still image, and photos saved in the wider Display P3 color are converted to standard sRGB.",
      },
      {
        question: "What happens to transparency when converting to JPG?",
        answer: "JPG can't store transparency, so transparent areas are filled with white.",
      },
      { question: "Are my images uploaded?", answer: NO_UPLOAD_ANSWER },
    ],
  },
  {
    slug: "pdf-merge-split",
    name: "PDF Merge & Split",
    navLabel: "PDF merge & split",
    summary: "Combine PDFs in the order you choose, or pull out, reorder and split pages into new files.",
    formats: "PDF",
    metaTitle: "Merge & Split PDF Files Offline, No Upload",
    metaDescription:
      "Combine PDFs, reorder them, or extract and split pages inside your browser. Safe for contracts and confidential documents: files are never uploaded.",
    h1: "Merge and split PDF files",
    intro:
      "Combine several PDFs into one, or pull out just the pages you need. Contracts, payslips and scans stay on your computer the whole time.",
    category: "UtilitiesApplication",
    steps: [
      "Choose Merge to combine files, or Extract pages to take pages out of one file.",
      "Add your PDFs. For a merge, drag them into the order you want. For an extract, type the pages to keep, such as 1-3, 7.",
      "Download the new PDF. The originals are not changed.",
    ],
    faq: [
      {
        question: "Is it safe to use with confidential documents?",
        answer:
          "The PDFs are opened and rewritten by code running in your browser tab. They are not sent to a server, and nothing is kept after you close the page.",
      },
      {
        question: "How do I reorder pages?",
        answer:
          "In Extract pages, list the pages in the order you want them. For example, 3, 1, 2 moves page 3 to the front, and 10-1 reverses a ten-page document.",
      },
      {
        question: "Can I split a PDF into one file per page?",
        answer:
          "Yes. Choose \"One PDF per page\" and you get a ZIP containing a separate PDF for each page you listed. Leave the page box as 1 to the last page to split the whole document.",
      },
      {
        question: "Does it work with password-protected PDFs?",
        answer:
          "No. An encrypted PDF can't be read without its password, and this tool doesn't ask for one. Save an unlocked copy from your PDF reader first, then merge or split that copy.",
      },
      {
        question: "Does merging change the quality of my PDFs?",
        answer:
          "No. Pages are copied as they are, with their text, fonts, images and vector graphics. Nothing is re-rendered or compressed. Bookmarks and fillable form fields may not carry over into the new file.",
      },
    ],
  },
  {
    slug: "screenshot-redact",
    name: "Screenshot Redactor",
    navLabel: "Screenshot redact",
    summary: "Paste a screenshot, cover names, emails and keys with black, blur or pixelate boxes, and export a PNG.",
    formats: "PNG, JPG, WebP",
    metaTitle: "Blur or Black Out Screenshots in Your Browser",
    metaDescription:
      "Hide names, emails, tokens and account numbers in a screenshot. Draw black, blur or pixelate boxes and export a PNG. The image never leaves your browser.",
    h1: "Redact sensitive info in screenshots",
    intro:
      "Paste or drop a screenshot, drag boxes over anything that shouldn't be shared, and export a PNG.",
    category: "MultimediaApplication",
    steps: [
      "Paste a screenshot with Ctrl+V (⌘V on a Mac), or drop an image file.",
      "Pick Black box, Blur or Pixelate, then drag across each area you want to hide.",
      "Download the PNG, or copy it to the clipboard and paste it straight into your chat or ticket.",
    ],
    faq: [
      {
        question: "Which is safer: black box, blur or pixelate?",
        answer:
          "A solid black box is the only one that removes the information completely. Blurred or pixelated text can sometimes be reconstructed, especially when the font and size are known. Use the black box for passwords, API keys, card numbers and ID numbers. Keep blur and pixelate for things like faces, avatars or names where appearance matters more.",
      },
      {
        question: "Can someone undo the redaction?",
        answer:
          "Not from the exported file. The export is a flat PNG: the covered pixels are replaced rather than hidden under a layer, and the file carries no edit history or metadata.",
      },
      { question: "Is my screenshot uploaded?", answer: NO_UPLOAD_ANSWER },
      {
        question: "Can I paste straight from the clipboard?",
        answer:
          "Yes. Capture to the clipboard (Win+Shift+S on Windows, Ctrl+Cmd+Shift+4 on a Mac), then press Ctrl+V or ⌘V anywhere on this page.",
      },
      {
        question: "How do I fix a box I drew in the wrong place?",
        answer:
          "Undo (Ctrl+Z) removes the last box and Redo (Ctrl+Shift+Z) brings it back. Clear all removes every box and keeps the image.",
      },
    ],
  },
  {
    slug: "json-csv-converter",
    name: "JSON / CSV / YAML Converter",
    navLabel: "JSON, CSV, YAML",
    summary: "Convert between JSON, CSV and YAML as you type, with validation, formatting, copy and download.",
    formats: "JSON, CSV, YAML",
    metaTitle: "JSON to CSV to YAML Converter & Validator",
    metaDescription:
      "Convert between JSON, CSV and YAML as you type, with validation, formatting, copy and download. Runs in your browser, so pasted data is never sent anywhere.",
    h1: "Convert JSON, CSV and YAML",
    intro:
      "Paste data on the left and pick the format you want on the right. It converts as you type and points to the line where something is wrong.",
    category: "DeveloperApplication",
    steps: [
      "Paste your text, or open a .json, .csv, .yaml or .yml file.",
      "Check the input format, then choose the output format. Use the same format on both sides to validate and re-indent.",
      "Copy the result or download it as a file.",
    ],
    faq: [
      {
        question: "Is the data I paste sent to a server?",
        answer:
          "No. Parsing and conversion happen in your browser, which makes the tool suitable for config files with secrets, customer exports and API responses.",
      },
      {
        question: "How are nested objects written to CSV?",
        answer:
          "Nested objects are flattened into dotted column names, so {\"user\": {\"name\": \"Ada\"}} becomes a column called user.name. A list inside a row is kept as JSON text in a single cell.",
      },
      {
        question: "Can I use it just to validate or format JSON?",
        answer:
          "Yes. Set the input and the output to the same format. Valid input is printed again with the indentation you chose; invalid input shows the error with its line and column.",
      },
      {
        question: "Why are some numbers from my CSV kept as text?",
        answer:
          "Values with leading zeros, such as ZIP codes, and integers too long to store exactly, such as 19-digit IDs, stay as text so no digits are lost. Turn off \"Detect numbers and booleans\" to keep every cell as text.",
      },
      {
        question: "Which CSV delimiters are supported?",
        answer:
          "Comma, semicolon, tab and pipe. The delimiter is detected from the first line, or you can choose one yourself.",
      },
    ],
  },
];

export function getTool(slug: ToolSlug): Tool {
  const tool = TOOLS.find((t) => t.slug === slug);
  if (!tool) throw new Error(`Unknown tool: ${slug}`);
  return tool;
}

/** Metadata for a tool route or one of its task pages (`tasks.ts`): both carry the same three fields. */
export function toolMetadata(page: { slug: string; metaTitle: string; metaDescription: string }): Metadata {
  const path = `/${page.slug}`;
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: page.metaTitle,
      description: page.metaDescription,
      images: [SHARE_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: page.metaTitle,
      description: page.metaDescription,
      images: [SHARE_IMAGE.url],
    },
  };
}
