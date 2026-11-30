# Issue tracker: GitHub

Issues and specifications for this repository live in GitHub Issues. Use the GitHub CLI (`gh`) for all operations.

## Conventions

- Create an issue with `gh issue create`.
- Read an issue with `gh issue view <number>`.
- List issues with `gh issue list`.
- Add or remove labels with `gh issue edit <number> --add-label "..."` or `--remove-label "..."`.
- Comment with `gh issue comment <number> --body "..."`.
- Close an issue with `gh issue close <number>`.
- Record ticket dependencies with GitHub native issue dependencies where available; otherwise, include a `Blocked by: #<number>` line in the issue body.

The repository is `MariaOrtunoR/COVID19-Malaga-Dashboard`. Create issues only in this repository.

## Pull requests as a triage surface

**PRs as a request surface: no.**

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read the GitHub issue.
