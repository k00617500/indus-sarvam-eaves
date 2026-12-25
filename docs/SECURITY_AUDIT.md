# Security and privacy review, 25 December 2026

An independent read-only agent reviewed source and build. Fixed afterwards:

1. A crafted backup could freeze the app. Nested values are now validated.
2. Phone app kept audio in cache while saying it did not. Clips are removed and the text is accurate.
3. Recording a reply skipped consent. It now needs a tick.
4. Phone app ignored "do not remember" for the key.
5. Scanned text appeared in the address. It is now passed in memory.
6. Android backup is off; deleting data also removes downloaded reader files.

Accepted and disclosed: a remembered web key is readable by other sites on the same web address (true of localhost and GitHub project pages), and a phone's own voice engine may use the network. No secrets found in source, build or history. `npm audit` reported 3 moderate issues in Expo's build tooling.
