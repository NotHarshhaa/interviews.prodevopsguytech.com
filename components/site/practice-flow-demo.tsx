"use client"

import { GraphFlow } from "@/components/graphs"

function PracticeFlowDemo() {
  return (
    <GraphFlow
      rows={[
        {
          nodes: [
            { label: "read the question" },
            { label: "answer out loud" },
            { label: "compare the model answer", tone: "accent" },
          ],
        },
        {
          nodes: [
            { label: "expect the follow-up" },
            { label: "name the trap" },
            { label: "move on, confident", tone: "accent" },
          ],
        },
      ]}
      title="loop"
    />
  )
}

export { PracticeFlowDemo }
