import { notFound } from "next/navigation";
import DesignDemo from "./demo";
export const dynamic = "force-dynamic";
export default function DesignPreviewPage() {
  if (process.env.VERCEL_ENV !== "preview") notFound();
  return <DesignDemo />;
}
