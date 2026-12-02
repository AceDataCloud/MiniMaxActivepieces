# MiniMax H3 for Activepieces

Create a 768P MiniMax H3 video from text and pass the completed result to later flow steps. [Public API](https://docs.acedata.cloud/openapi/minimax.json)

## Quick start

1. Install `@acedatacloud/piece-minimax` at the version you want to run in Activepieces CE 0.94.0 or later.
2. Add **Submit H3 video**. Configure your Ace Data Cloud application key, enter a prompt, choose an aspect ratio and a duration between 4 and 15 seconds, then confirm the billable generation. Leave step retries off for this create operation. [Applications](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen)
3. Save the returned `taskId`, then map it into **Get MiniMax task** with the same application key. This action returns the current task status and a playable HTTPS `videoUrl` after success.

If submission times out, check application history before submitting again. Import the manual quickstart to see the mapping. It starts with an empty connection and billing confirmation disabled. [Quickstart](examples/minimax-quickstart.json)

## Development

Use Node.js 24. Run `npm ci`, `npm test`, and `npm pack --dry-run`. The tests use fixtures. [MIT license](LICENSE)
