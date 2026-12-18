import { getEncoding } from "js-tiktoken";

const encoding = getEncoding("cl100k_base");
const MAX_CHUNK_TOKENS = 800;
const OVERLAP_TOKENS = 80;

export type TextChunk = {
    page: number;
    chunkIndex: number;
    content: string;
    tokenCount: number;
};

export function estimateTokenCount(text: string): number {
    return encoding.encode(text).length;
}

function findChunkEnd(characters: string[], start: number): number {
    let low = start + 1;
    let high = characters.length;
    let best = start;

    while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        const tokenCount = estimateTokenCount(
            characters.slice(start, middle).join("")
        );

        if (tokenCount <= MAX_CHUNK_TOKENS) {
            best = middle;
            low = middle + 1;
        } else {
            high = middle - 1;
        }
    }

    if (best === start) {
        return Math.min(start + 1, characters.length);
    }

    let wordBoundary = best;
    while (wordBoundary > start && !/\s/u.test(characters[wordBoundary - 1])) {
        wordBoundary -= 1;
    }

    return wordBoundary > start ? wordBoundary : best;
}

function findNextChunkStart(
    characters: string[],
    chunkStart: number,
    chunkEnd: number
): number {
    let low = chunkStart + 1;
    let high = chunkEnd;
    let best = chunkEnd;

    while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        const tokenCount = estimateTokenCount(
            characters.slice(middle, chunkEnd).join("")
        );

        if (tokenCount <= OVERLAP_TOKENS) {
            best = middle;
            high = middle - 1;
        } else {
            low = middle + 1;
        }
    }

    while (best > chunkStart && !/\s/u.test(characters[best - 1])) {
        best -= 1;
    }

    return best > chunkStart && best < chunkEnd ? best : chunkEnd;
}

export function chunkPages(pageTexts: string[]): TextChunk[] {
    const chunks: TextChunk[] = [];

    for (const [pageIndex, pageText] of pageTexts.entries()) {
        const characters = Array.from(pageText);
        let start = 0;
        let chunkIndex = 0;

        while (start < characters.length) {
            const end = findChunkEnd(characters, start);
            const content = characters.slice(start, end).join("").trim();

            if (content.length > 0) {
                chunks.push({
                    page: pageIndex + 1,
                    chunkIndex,
                    content,
                    tokenCount: estimateTokenCount(content),
                });
                chunkIndex += 1;
            }

            if (end === characters.length) {
                break;
            }

            start = findNextChunkStart(characters, start, end);
        }
    }

    return chunks;
}
