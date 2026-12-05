# Third-party source attribution

The backend adapts portions of `TutorService.processChat` (history mapping, audio inlineData, Gemini structured generation) and `TutorService.synthesizeSpeech` (Edge TTS MP3 stream buffering) from:

- Author: rakib-siddiki and language-tutor contributors
- Source: https://github.com/rakib-siddiki/language-tutor
- Audited commit: `317ae54a5d55e109d6494eb9f2f7765272c8cecd`
- Upstream files: `apps/api/src/tutor/tutor.service.ts`, `package.json`, `README.md`
- License declaration: upstream `package.json` declares `"license": "MIT"`; README explicitly states MIT. There is no standalone LICENSE file at this commit and no upstream copyright notice was supplied. The original checkout and declarations remain in `../references/rakib-language-tutor` for provenance.
- Adapted files: `server/provider.ts`, `server/speech.ts`. Changes include server-only API keys, runtime output validation, text support, timeout and resource cleanup. New session rules, Vietnamese feedback schema, reports and frontend were implemented for this demo.

MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Arynta and FreeSurf are reference checkouts only. No source from these repositories was copied into the demo. Arynta has no clear license in the audited root. FreeSurf declares GPLv3 plus additional terms; its GPU deployment is outside this local demo's architecture.

React, Vite, Express, Google GenAI SDK, msedge-tts, Lucide, Zod, and development tools retain their own licenses in their npm distributions. Robot artwork is a new SVG reconstruction based on the user's supplied design; no screenshot is embedded in the UI.

## ELA integration

The supplied demo was ported to native Expo screens and Java/Spring Boot. Gemini is called through its server-only REST API. The ELA integration uses device TTS (expo-speech), not msedge-tts or the Node.js demo runtime. Session/history/idempotency rules and prompts were adapted with the attribution above retained. New scenario line icons are ELA-authored SVGs. The original design PNGs and demo runtimes are not bundled.
