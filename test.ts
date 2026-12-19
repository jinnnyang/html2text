import assert from "node:assert/strict";
import { html2markdown } from "./src/index";

function convert(html: string, frontmatter?: Record<string, unknown>): string {
  return html2markdown(html, frontmatter ? { frontmatter } : undefined);
}

// Frontmatter: strings that start with special YAML characters or contain
// quotes/newlines must be quoted/escaped so the result stays valid YAML.
const fm = convert("<p>x</p>", {
  title: "t",
  description: "```cpp int x",
  tags: ["a: b", "```x", 'say "hi"', "plain"],
});
assert.match(fm, /description: "```cpp int x"/);
assert.match(fm, /  - "a: b"/);
assert.match(fm, /  - "```x"/);
assert.match(fm, /  - "say \\"hi\\""/);
assert.match(fm, /  - plain/);
assert.ok(fm.startsWith("---\n"));
assert.ok(fm.includes("\n---\n\nx"));

// Code fences: preserve full language tokens (c#, c++) and language on wrappers.
assert.match(
  convert('<pre><code class="hljs language-c#">int x;</code></pre>'),
  /^```c#\nint x;\n```$/,
);
assert.match(
  convert('<pre><code class="language-c++">int x;</code></pre>'),
  /^```c\+\+\nint x;\n```$/,
);
assert.match(
  convert(
    '<div class="language-powershell highlighter-rouge"><div class="highlight"><pre><code>ls</code></pre></div></div>',
  ),
  /^```powershell\nls\n```$/,
);
assert.match(
  convert('<pre>\n<code class="language-python">print(1)\n</code></pre>'),
  /^```python\nprint\(1\)\n```$/,
);
// Preserve indentation on the first code line.
assert.match(
  convert("<pre><code>  indented first line\nsecond</code></pre>"),
  /^```\n  indented first line\nsecond\n```$/,
);

// Task lists: keep checkbox state as GFM task markers.
assert.equal(
  convert(
    '<ul><li class="task-list-item"><input type="checkbox" checked disabled> done</li><li class="task-list-item"><input type="checkbox" disabled> todo</li></ul>',
  ),
  "- [x] done\n- [ ] todo",
);

// Inline code containing backticks uses a longer fence.
assert.equal(convert("<p>use <code>a`b</code> here</p>"), "use ``a`b`` here");
assert.equal(convert("<p>use <code>`x`</code> here</p>"), "use `` `x` `` here");

// Attribute values containing '>' must not truncate the opening tag.
assert.equal(
  convert('<p><a href="x" title="a > b">link</a></p>'),
  '[link](x "a > b")',
);

console.log("All tests passed.");
