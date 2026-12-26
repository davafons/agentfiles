---
name: grill-with-docs
description: Stress-test a proposed design with the user, one round of related questions at a time, and record the domain terms and durable decisions as they settle. Use when the user asks to be grilled on a plan or requests this workflow.
license: MIT
---

# Grill with docs

Adapted from [Matt Pocock's grill-with-docs](https://github.com/mattpocock/skills/tree/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/grill-with-docs),
which combines his grilling and domain-modeling skills. See [LICENSE](LICENSE).

## Run the interview

1. Read the relevant code, existing terminology, and architectural decisions. Resolve factual questions from those sources. If the design conflicts with current behavior or vocabulary, bring the concrete discrepancy to the user.
2. Identify the decisions the user needs to make and which depend on earlier answers. Start with the unresolved decisions whose prerequisites are settled. Ask them in one numbered round, with a recommended answer and the trade-off behind it. Use a concrete user journey or edge case when it would change the answer.
3. Wait for the answers and use them to decide which questions are now ready. Keep going until the remaining choices are routine implementation details or the user wants to end the interview.
4. Summarize the agreed behavior, examples, and open decisions. Confirm the shared understanding before implementation. The agreed scope can then feed `to-tickets`.

## Record the agreements

- Use the project's existing glossary and ADR conventions. If it has a `GLOSSARY-MAP.md`, follow the relevant context. Otherwise, create `GLOSSARY.md` or `docs/adr/` only when there is something worth recording.
- As terms settle, record a short domain definition and any misleading synonyms people actually use. Include contextual terms such as what counts as a new screen or a state of an existing screen.
- An architecture decision record earns its place when the choice is costly to reverse, would surprise a future maintainer, and came from a real trade-off. Record the context, decision, and consequences. The project's code and tests carry routine implementation details.
