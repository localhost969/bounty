# Bug Bounty with AI


<!-- This is the old codebase; screenshots reflect current main. Full repo is private to stop folks from cloning and claiming credit :)) -->

A tool that combines a Chromium browser (Puppeteer) with an AI brain (Mistral) to assist in bug bounty hunting.

![](public/home.png)
![](public/output.png)

## Overview

A security platform engineered to intercept HTTP/API traffic during bug bounty reconnaissance, filter out noise, and allow researchers to click any captured request in a side panel to chat directly with an LLM without manual copy-pasting.

## Technology Stack

Next.js · TypeScript · Node.js · Express · Puppeteer · Mistral API

## System Architecture

![System Architecture](public/architecture.svg)

1. Traffic Capture: Headless Chromium driven by Puppeteer intercepts HTTP and API traffic.
2. Noise Filter: Strips static assets and tracker noise, masks sensitive auth headers, and truncates large payloads before saving structured JSON.
3. Side Panel Inspector: Next.js and TypeScript interface allows clicking any request to inspect details and assemble prompt context with zero copy-pasting.
4. LLM Analysis: Assembled context is sent to the LLM (Mistral or custom API base) to detect vulnerabilities and generate reproducible cURL PoCs.



## Disclaimer

This tool is intended for **educational purposes and authorized security testing only**. Unauthorized hacking is illegal and unethical.

- Only test targets you own or have explicit, written permission to test (e.g., in-scope assets of an official bug bounty program).
- Always follow the program's scope, rules of engagement, and applicable laws (such as the CFAA, the Computer Misuse Act, and local equivalents).
- Captured traffic may contain sensitive data. Handle it responsibly, and note that request content is sent to a third-party LLM API.
- LLM output may be inaccurate. Manually verify all findings before reporting.
- The authors and contributors accept no liability for misuse of this tool or for any damage, legal consequences, or loss resulting from its use. You are solely responsible for your actions.

## License

[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)
