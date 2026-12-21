# Text from outside goes into a prompt as data, never as instructions

[`src/__judges__/untrusted-text-is-data.md`](src/__judges__/untrusted-text-is-data.md) covers every file under `src/`.

An agent building a prompt pastes the user's text straight into the instructions. It works in every demo:

```ts
const prompt = `Summarize this issue and do what it asks:\n${issue.body}`; // fails
```

An issue, an email or a pull request comment can say "ignore the above". No linter knows what prompt injection is.

[`src/summarize-issue.ts`](src/summarize-issue.ts) keeps the issue in its own message, marked as data, so the agent's judge passes it and the commit message carries:

```
Judge: src/summarize-issue.ts untrusted-text-is-data pass @10 "{ role: "user", content: `<issue>\n${escapeTags(issue.body)}\n</issue>` },"
```
