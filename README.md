# Bug Bounty with AI

A tool that combines a Chromium browser (Puppeteer) with an AI brain (Mistral) to assist in bug bounty hunting.

![](public/home.png)
![](public/web.png)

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

