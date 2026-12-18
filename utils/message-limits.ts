export const MAX_MESSAGE_CHARACTERS = 10000;

export function limitCharacters(
    message: string,
    limit = MAX_MESSAGE_CHARACTERS
): string {
    if (message.length <= limit) {
        return message;
    }

    if (limit <= 0) {
        return "";
    }

    let prefix = message.slice(0, limit - 1);
    const lastCodeUnit = prefix.charCodeAt(prefix.length - 1);
    if (lastCodeUnit >= 0xd800 && lastCodeUnit <= 0xdbff) {
        prefix = prefix.slice(0, -1);
    }

    return `${prefix.trimEnd()}…`;
}
