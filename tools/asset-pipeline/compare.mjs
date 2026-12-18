// Compose full, uncropped Chrome captures of matching camera positions.
import { readFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
if (!process.argv[2])
  throw Error("Pass the previous screenshots directory as argument 1");
const old = process.argv[2],
  current = "test-results/art";
const b = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const font = readFileSync("apps/client/public/fonts/fusion.woff2").toString(
  "base64",
);
mkdirSync("test-results/comparison", { recursive: true });
try {
  const page = await b.newPage({ viewport: { width: 1944, height: 1080 } });
  const sections = [
    ["coast", "潮声灯塔"],
    ["quay", "海关起重机"],
    ["bridge", "星港大桥"],
    ["city", "商业中心"],
    ["night", "老城夜市"],
    ["port", "海关仓库"],
  ];
  for (let j = 0; j < sections.length; j += 2) {
    const rows = sections
      .slice(j, j + 2)
      .map(([name, title]) =>
        [old, current]
          .map((dir, i) => {
            const src = readFileSync(dir + "/" + name + ".png").toString(
              "base64",
            );
            return (
              "<section><div><b>0." +
              (i ? 4 : 3) +
              ".0</b>　" +
              title +
              "<span>STARPORT CITY　/　" +
              String(j + 1 + Number(name === sections[j + 1][0])).padStart(
                2,
                "0",
              ) +
              '</span></div><img src="data:image/png;base64,' +
              src +
              '"></section>'
            );
          })
          .join(""),
      )
      .join("");
    await page.setContent(
      "<style>@font-face{font-family:fusion;src:url(data:font/woff2;base64," +
        font +
        ")}body{margin:0;background:#0c1226;color:#f9ebcb;padding:8px;display:grid;grid-template-columns:960px 960px;gap:8px;font:24px/48px fusion}img{display:block;width:960px}div{padding:0 18px;background:#1d2946}b{color:#faba65;font-weight:normal}section:nth-child(even) b{color:#70efcc}span{float:right;font-size:16px;color:#acbccc}</style>" +
        rows,
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await page.screenshot({
      path:
        "test-results/comparison/" +
        ["shore", "skyline", "blocks"][j / 2] +
        "-compare.png",
      fullPage: true,
    });
  }
} finally {
  await b.close();
}
