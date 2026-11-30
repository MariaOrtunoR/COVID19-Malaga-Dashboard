# Domain Docs

## Before exploring

Read the root `GLOSSARY.md` when it exists, and any ADRs in `docs/adr/` that affect the area being changed. If they do not exist, proceed silently.

## Repository layout

This is a single-context repository. Domain terminology belongs in `GLOSSARY.md`; architecture decisions that are hard to reverse and need historical context belong in `docs/adr/`.

## Vocabulary

Use the terminology defined by `GLOSSARY.md` in issues, specifications, tests, and implementation notes. If a needed concept is not defined, reconsider whether a new term is necessary or address it through domain modeling.

## ADR conflicts

Surface any conflict with an existing ADR rather than silently overriding it.
