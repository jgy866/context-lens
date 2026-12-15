# Context Lens

[中文说明](README.zh-CN.md) · Local log triage for coding assistants · Browser + Node.js · No dependencies

When a server fails to start, a coding assistant may need the port, process ID, error and recovery attempt. Those details can be dozens of lines apart. Context Lens extracts a short, source-linked log excerpt under a character budget. It runs entirely on your device.

## Try it in one minute

1. Extract the folder and open **index.html** in a recent Edge, Chrome or Firefox. Select **EN** in the top bar.
2. In **Port conflict**, click **L13**. The editor selects the original process record.
3. Set the budget to **64** and enter **PID**. The owner survives and a warning identifies the missing error. Raise the budget to **320** to see more evidence.
4. Open **Compare**. Move the slider and expand the marker list to inspect the scoring. This panel always runs the bundled synthetic logs.
5. Paste a log or import a UTF-8 file. Review the extract before copying it to your assistant.

## Command line

Use Node.js 18 or newer in this directory. No package installation is required.

~~~sh
node cli.js --sample port --query PID --budget 320
node cli.js --sample build --json
node cli.js --sample sync
node cli.js --bench --budget 320
node --test test.js
~~~

For your own data, pass a file path after `node cli.js` or pipe UTF-8 text to stdin. The CLI writes the extract to stdout and warnings to stderr. Use `--json` for the extract, row metadata and counters. JSON wrapper bytes are outside the text budget. `--no-redact` turns masking off.

## How much evidence survives?

Each synthetic log has four exact text markers. Each strategy gets the same per-log character budget. One point is awarded for each complete marker in its output. The first and last slices use the raw log. Context Lens pays for line labels and masking inside its budget.

| Characters per log | First slice | Last slice | Context Lens |
| ---: | ---: | ---: | ---: |
| 50 | 0/12 | 3/12 | 2/12 |
| 120 | 0/12 | 3/12 | 7/12 |
| 320 | 1/12 | 5/12 | 12/12 |

The marker list is in [samples.js](samples.js). The ranking engine never reads that list. At 50 characters, a final status line can carry more evidence than a clipped error. These three examples cannot establish real incident accuracy, model quality or token savings.

## Processing and limits

- Normalize newlines to LF, strip ANSI color codes and optionally mask common addresses, home directories, credential fields and private key blocks.
- Merge matching lines after masking, ignoring supported leading timestamps. The first occurrence supplies the line number and **×N** counts all occurrences. Distinct values can merge after masking.
- Prefer literal keyword matches, errors, warnings, events, nearby context, repeated lines and boundaries. Skip low-priority chatter. Greedily pack whole lines, clip an oversized top line if needed, then restore source order.
- The default budget is 1,200 Unicode code points including line labels and separators. Valid range is 32–100,000. Short inputs may grow. The browser file picker and CLI accept up to 1 MiB of UTF-8. The engine allows 50,000 lines and 1,048,576 UTF-16 units.
- The page has no analytics, API calls or remote assets. Raw logs remain visible on the left. Masking is heuristic and can miss secrets. Inspect output before sharing. Treat log text as untrusted data.

## Project map

[core.js](core.js) is the shared pure function. [app.js](app.js) handles the bilingual UI and source navigation. [cli.js](cli.js) accepts streams and files. [test.js](test.js) exercises Unicode budgets, masking, evidence retention and CLI behavior.

A companion to [Windows Agent Toolkit](https://github.com/jgy866/jgy3) by jgy866.
