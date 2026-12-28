import { readFile } from "node:fs/promises";
import { loadDefaultJapaneseParser } from "budoux";
import satori, { type Font } from "satori";
import sharp from "sharp";

const WIDTH = 1200;
const HEIGHT = 630;
const PADDING = 72;
const FONT_WEIGHT = 400;

// 背景は Catppuccin Latte の base。閲覧者の配色設定は知りようがないのでライトに固定する。
// 文字は縮小表示でも読みやすいように黒にする
const colors = {
  base: "#eff1f5",
  text: "#000000",
};

const fontFile = (subset: string) =>
  readFile(`node_modules/@fontsource/noto-sans-jp/files/noto-sans-jp-${subset}-${FONT_WEIGHT}-normal.woff2`);

// パスはプロジェクトルート基準。ビルド後のコードは dist/ に移るため import.meta.url は使えない
const [latin, japanese, avatar] = await Promise.all([
  fontFile("latin"),
  fontFile("japanese"),
  readFile("src/assets/avatar.png", "base64"),
]);

const fonts = [
  { name: "Noto Sans Latin", data: latin, weight: FONT_WEIGHT },
  { name: "Noto Sans JP", data: japanese, weight: FONT_WEIGHT },
] satisfies Font[];

const phraseParser = loadDefaultJapaneseParser();

/** 文字列のおおよその幅 (em)。半角は 0.6 文字として数える */
const textWidth = (text: string) => [...text].reduce((sum, char) => sum + (/[\x20-\x7e]/.test(char) ? 0.6 : 1), 0);

/** 1 行が limit (em) に収まるように、前から順に詰めていく */
function wrap(phrases: string[], limit: number) {
  const lines = [""];
  for (const phrase of phrases) {
    const line = lines[lines.length - 1];
    if (line && textWidth(line + phrase.trimEnd()) > limit) lines.push(phrase);
    else lines[lines.length - 1] = line + phrase;
  }
  return lines;
}

/**
 * 文節の切れ目で改行し、行数を増やさない範囲で各行の長さを揃える。
 * satori は `word-break: auto-phrase` に対応しておらず、ゼロ幅スペースで改行位置を示すと幅の計算が狂うので自前で行う
 */
function balanceLines(text: string, limit: number) {
  // 空白の後と【】の外側は BudouX が切れ目とみなさないことがあるので、別に切る
  const phrases = phraseParser.parse(text).flatMap(phrase => phrase.split(/(?<=[ 】])|(?=【)/));
  let lines = wrap(phrases, limit);
  for (let narrower = limit - 0.5; narrower > 0; narrower -= 0.5) {
    const candidate = wrap(phrases, narrower);
    if (candidate.length > lines.length) break;
    lines = candidate;
  }
  return lines.map(line => line.trim());
}

/** 長いタイトルほど小さくする */
function titleFontSize(title: string) {
  const width = textWidth(title);
  if (width <= 28) return 72;
  if (width <= 48) return 60;
  return 48;
}

type Style = Record<string, string | number>;
const box = (style: Style, children: unknown) => ({ type: "div", props: { style: { display: "flex", ...style }, children } });

/** 記事タイトルから OGP 画像 (PNG) を作る */
export async function renderOgImage(title: string) {
  const fontSize = titleFontSize(title);
  const card = box(
    {
      boxSizing: "border-box",
      width: "100%",
      height: "100%",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 56,
      padding: `0 ${PADDING}px`,
      backgroundColor: colors.base,
      color: colors.text,
      fontFamily: "Noto Sans Latin, Noto Sans JP",
    },
    [
      box(
        { flexDirection: "column", alignItems: "center", maxWidth: "100%", fontSize, lineHeight: 1.4 },
        balanceLines(title, (WIDTH - PADDING * 2) / fontSize).map(line => ({
          type: "div",
          // 1 行に収まらない長い単語があれば satori 側で折り返す
          props: { style: { display: "block", maxWidth: "100%", textAlign: "center", overflowWrap: "anywhere" }, children: line },
        })),
      ),
      box({ alignItems: "center", gap: 20, fontSize: 32 }, [
        {
          type: "img",
          props: { src: `data:image/png;base64,${avatar}`, width: 72, height: 72, style: { borderRadius: 36 } },
        },
        "綿糸てせのブログ",
      ]),
    ],
  );

  const svg = await satori(card as Parameters<typeof satori>[0], {
    width: WIDTH,
    height: HEIGHT,
    fonts,
    // フォントにない文字 (絵文字など) は空白になるので、ビルドログで気づけるようにする
    loadAdditionalAsset: async (_code, segment) => {
      console.warn(`[og-image] フォントにない文字があります: ${segment} (${title})`);
      return [];
    },
  });

  return sharp(Buffer.from(svg)).png({ palette: true }).toBuffer();
}
