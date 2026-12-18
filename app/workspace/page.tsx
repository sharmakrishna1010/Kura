import { auth } from "@clerk/nextjs/server";
import DocumentWorkspace from "@/components/document-workspace";

export default async function WorkspacePage() {
  await auth.protect();

  return <DocumentWorkspace />;
}
