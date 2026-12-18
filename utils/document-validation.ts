import { extractText, getDocumentProxy } from "unpdf";

function readPositiveIntegerLimit(name: string, value: string | undefined): number {
    if (value === undefined || !/^\d+$/.test(value)) {
        throw new Error(`${name} must be set to a positive integer`);
    }

    const limit = Number(value);
    if (!Number.isSafeInteger(limit) || limit <= 0) {
        throw new Error(`${name} must be set to a positive integer`);
    }

    return limit;
}

const MAX_FILE_SIZE = readPositiveIntegerLimit("MAX_FILE_SIZE", process.env.MAX_FILE_SIZE);
const MAX_FILE_PAGES = readPositiveIntegerLimit("MAX_FILE_PAGES", process.env.MAX_FILE_PAGES);
const MAX_FILE_CHARACTERS = readPositiveIntegerLimit(
    "MAX_FILE_CHARACTERS",
    process.env.MAX_FILE_CHARACTERS
);

type PdfUploadValidation =
    | {
          ok: true;
          file: File;
          fileBytes: Uint8Array;
          pageCount: number;
          characterCount: number;
          pageTexts: string[];
      }
    | {
          ok: false;
          error: string;
          status: number;
      };

export async function validatePdfUpload(
    value: FormDataEntryValue | null
): Promise<PdfUploadValidation> {
    if (!(value instanceof File)) {
        return { ok: false, error: "Please upload a file", status: 400 };
    }

    if (
        !value.name.toLowerCase().endsWith(".pdf") ||
        value.type !== "application/pdf"
    ) {
        return { ok: false, error: "Please upload a PDF", status: 400 };
    }

    if (value.size === 0) {
        return { ok: false, error: "The file is empty", status: 400 };
    }

    if (value.size > MAX_FILE_SIZE) {
        return {
            ok: false,
            error: `File exceeds the ${MAX_FILE_SIZE}-byte upload limit`,
            status: 413,
        };
    }

    const fileBytes = new Uint8Array(await value.arrayBuffer());

    let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
    try {
        pdf = await getDocumentProxy(new Uint8Array(fileBytes));
    } catch (error) {
        console.error("Failed to parse uploaded PDF", error);
        return {
            ok: false,
            error: "The uploaded file is not a readable PDF",
            status: 400,
        };
    }

    const pageCount = pdf.numPages;
    if (pageCount > MAX_FILE_PAGES) {
        await pdf.loadingTask.destroy();
        return {
            ok: false,
            error: `PDF cannot have more than ${MAX_FILE_PAGES} pages`,
            status: 413,
        };
    }

    let pageTexts: string[];
    try {
        const extracted = await extractText(pdf, { mergePages: false });
        pageTexts = extracted.text;
    } catch (error) {
        console.error("Failed to extract text from uploaded PDF", error);
        return {
            ok: false,
            error: "Could not extract text from the PDF",
            status: 400,
        };
    } finally {
        await pdf.loadingTask.destroy();
    }

    const characterCount = pageTexts.reduce(
        (total, pageText) => total + Array.from(pageText).length,
        0
    );

    if (!pageTexts.some((pageText) => pageText.trim().length > 0)) {
        return {
            ok: false,
            error: "The PDF has no extractable text",
            status: 422,
        };
    }

    if (characterCount > MAX_FILE_CHARACTERS) {
        return {
            ok: false,
            error: `PDF text cannot exceed ${MAX_FILE_CHARACTERS} characters`,
            status: 413,
        };
    }

    return {
        ok: true,
        file: value,
        fileBytes,
        pageCount,
        characterCount,
        pageTexts,
    };
}
