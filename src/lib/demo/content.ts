/** Sample deliverable body (pure — no dates, safe to import anywhere). */
export function sampleBody(title: string, keywords: string[]) {
  const kw = keywords[0] ?? "content";
  return `# ${title}

Every team says they value clear communication — few build the rituals to make it happen. In this guide we break down the habits high-performing teams use to stay aligned without drowning in meetings.

## Why it matters

When it comes to ${kw}, the difference between good and great is rarely talent. It's consistency. Teams that win build lightweight systems that make the right thing the easy thing.

## Three practices that work

1. **Write it down.** Decisions that live only in meetings get re-litigated. A two-paragraph summary beats a one-hour recap.
2. **Default to async.** Reserve live time for conversations that genuinely need it: conflict, creativity and connection.
3. **Review the rituals.** Every quarter, cut one meeting and improve one document.

## Putting it into practice

Start small. Pick one recurring meeting this week and replace it with a written update. Measure what changes, then iterate.

> The best systems are the ones your team actually uses.

## Next steps

Ready to see how this works for your team? Book a demo and we'll walk you through a 30-day rollout plan.
`;
}
