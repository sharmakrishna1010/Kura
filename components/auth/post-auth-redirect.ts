const DEFAULT_AUTHENTICATED_PATH = "/workspace";

export function getPostAuthPath(): string {
  const requestedPath = new URLSearchParams(window.location.search).get(
    "redirect_url"
  );
  if (!requestedPath) {
    return DEFAULT_AUTHENTICATED_PATH;
  }

  try {
    const destination = new URL(requestedPath, window.location.origin);
    const isWorkspacePath =
      destination.pathname === DEFAULT_AUTHENTICATED_PATH ||
      destination.pathname.startsWith(`${DEFAULT_AUTHENTICATED_PATH}/`);

    if (destination.origin !== window.location.origin || !isWorkspacePath) {
      return DEFAULT_AUTHENTICATED_PATH;
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return DEFAULT_AUTHENTICATED_PATH;
  }
}
