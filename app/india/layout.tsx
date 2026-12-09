import type { ReactNode } from "react";
import { HomeLayout } from "@/components/layout";

export default function IndiaLayout({ children }: { children: ReactNode }) {
  return (
    <HomeLayout showLeftSidebar={false} showAside={false}>
      {children}
    </HomeLayout>
  );
}
