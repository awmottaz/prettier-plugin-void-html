import test from "node:test";
import assert from "node:assert";
import prettier from "prettier";

/**
 * The list of all void elements can be found here:
 * https://developer.mozilla.org/en-US/docs/Glossary/Void_element
 *
 * Additionally, Prettier has some opaque logic to determine whether they will force a trailing line
 * break after printing each of these elements. The `hasTrailingNewline` values here were determined
 * experimentally.
 */
const allVoidElements = [
  { el: "area", hasTrailingNewline: false },
  { el: "base", hasTrailingNewline: false },
  { el: "br", hasTrailingNewline: false },
  { el: "col", hasTrailingNewline: true },
  { el: "embed", hasTrailingNewline: false },
  { el: "hr", hasTrailingNewline: true },
  { el: "img", hasTrailingNewline: false },
  { el: "input", hasTrailingNewline: false },
  { el: "link", hasTrailingNewline: false },
  { el: "meta", hasTrailingNewline: false },
  { el: "param", hasTrailingNewline: true },
  { el: "source", hasTrailingNewline: true },
  { el: "track", hasTrailingNewline: true },
  { el: "wbr", hasTrailingNewline: false },
];

/**
 * Format using the current prettier formatter and the plugin.
 * @param {string} code
 * @returns {Promise<string>}
 */
async function format(code) {
  return prettier.format(code, {
    parser: "html",
    plugins: ["./prettier-plugin-void-html.js"],
  });
}

void test(`Prettier version ${prettier.version}`, async (t) => {
  await t.test("preserve void syntax on all void elements", async () => {
    const results = await Promise.all(
      allVoidElements.map(({ el }) => format(`<${el}>`)),
    );
    results.forEach((formatted, index) => {
      assert.equal(formatted, `<${allVoidElements[index].el}>\n`);
    });
  });

  await t.test(
    "preserve void syntax on all void elements with following text",
    async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<${el}>text`)),
      );
      results.forEach((formatted, index) => {
        const { el, hasTrailingNewline } = allVoidElements[index];
        assert.equal(
          formatted,
          `<${el}>${hasTrailingNewline ? "\n" : ""}text\n`,
        );
      });
    },
  );

  await t.test(
    "preserve void syntax on all void elements with following inline element",
    async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<${el}><span></span>`)),
      );
      results.forEach((formatted, index) => {
        const { el, hasTrailingNewline } = allVoidElements[index];
        assert.equal(
          formatted,
          `<${el}>${hasTrailingNewline ? "\n" : ""}<span></span>\n`,
        );
      });
    },
  );

  await t.test(
    "preserve void syntax on all void elements without leading or trailing space nested within inline element",
    async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<span><${el}></span>`)),
      );
      results.forEach((formatted, index) => {
        const { el } = allVoidElements[index];
        assert.equal(formatted, `<span><${el}></span>\n`);
      });
    },
  );

  await t.test(
    "preserve void syntax on all void elements with leading or trailing space nested within inline element",
    async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<span> <${el}> </span>`)),
      );
      results.forEach((formatted, index) => {
        const { el } = allVoidElements[index];
        assert.equal(formatted, `<span> <${el}> </span>\n`);
      });
    },
  );

  await t.test(
    "preserve void syntax on all void elements nested within head",
    async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<head><${el}></head>`)),
      );
      results.forEach((formatted, index) => {
        const { el } = allVoidElements[index];
        assert.equal(formatted, `<head>\n  <${el}>\n</head>\n`);
      });
    },
  );

  await t.test(
    "preserve closing greater-than on attributed void nested in head",
    async () => {
      const formatted = await format(
        `<head><link href="/style.css" rel="stylesheet"/></head>`,
      );
      assert.equal(
        formatted,
        `<head>\n  <link href="/style.css" rel="stylesheet">\n</head>\n`,
      );
    },
  );

  await t.test(
    "preserve void syntax on all void elements with following block element",
    async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<${el}><div></div>`)),
      );
      results.forEach((formatted, index) => {
        const { el } = allVoidElements[index];
        assert.equal(formatted, `<${el}>\n<div></div>\n`);
      });
    },
  );

  await t.test(
    "preserve void syntax on all void elements with following void element",
    async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<${el}><br>`)),
      );
      results.forEach((formatted, index) => {
        const { el, hasTrailingNewline } = allVoidElements[index];
        assert.equal(
          formatted,
          `<${el}>${hasTrailingNewline ? "\n" : ""}<br>\n`,
        );
      });
    },
  );

  await t.test("avoid self-closing syntax on empty elements", async (t) => {
    await t.test("<div></div>", async () => {
      const formatted = await format(`<div></div>`);
      assert.equal(formatted, `<div></div>\n`);
    });
  });

  await t.test("Undo invalid self-closing syntax", async (t) => {
    await t.test("void elements", async () => {
      const results = await Promise.all(
        allVoidElements.map(({ el }) => format(`<${el} />`)),
      );
      results.forEach((formatted, index) => {
        const { el } = allVoidElements[index];
        assert.equal(formatted, `<${el}>\n`);
      });
    });

    await t.test("div", async () => {
      const formatted = await format(`<div />`);
      assert.equal(formatted, `<div></div>\n`);
    });
  });

  await t.test("preserve self-closing in SVG", async () => {
    const formatted = await format(
      `<svg><circle cx="50" cy="50" r="50" /></svg>`,
    );
    assert.equal(formatted, `<svg><circle cx="50" cy="50" r="50" /></svg>\n`);
  });

  await t.test("preserve self-closing in MathML", async () => {
    const formatted = await format(
      `<math><mspace depth="40px" height="20px" width="100px" /></math>`,
    );
    assert.equal(
      formatted,
      `<math><mspace depth="40px" height="20px" width="100px" /></math>\n`,
    );
  });
});
