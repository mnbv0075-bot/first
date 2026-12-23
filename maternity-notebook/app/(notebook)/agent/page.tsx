"use client";

import { AgentPanel } from "@/components/agent-panel";
import { Loading } from "@/components/loading";
import { useData } from "@/lib/store";

export default function AgentPage() {
  const data = useData();
  if (!data) return <Loading />;
  return (
    <>
      <h1>AI와 검진 준비</h1>
      <AgentPanel data={data} />
    </>
  );
}
