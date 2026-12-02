# Third-party notices

Prior_Auth includes portions of software from the third parties listed below.
Their licenses require that the original copyright and permission notices be
kept with copies of the software, so they are reproduced here.

## Prior-Authorization-Multi-Agent-Solution-Accelerator

Parts of the agent instructions (`src/app/pa_core/skills/*/SKILL.md`), the
agent output schemas, the review API and the reviewer UI are adapted from
https://github.com/microsoft/Prior-Authorization-Multi-Agent-Solution-Accelerator,
used under the MIT License:

```
MIT License

Copyright (c) Microsoft Corporation.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Healthcare MCP servers

The NPI Registry, ICD-10, CMS Coverage, Clinical Trials and PubMed tools are
public MCP servers operated by their providers; Prior_Auth calls them over the
network and does not redistribute their code.
