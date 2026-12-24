/**
 * Prints the character grid hidden in a published Google Doc.
 *
 * Instructions: 
 * The document specifies the Unicode characters in the grid, along with the x- and y-coordinates of each character.
 * The minimum possible value of these coordinates is 0. There is no maximum possible value, so the grid can be arbitrarily large.
 * Any positions in the grid that do not have a specified character should be filled with a space character.
 * You can assume the document will always have the same format as the example document linked above.
 */
import * as cheerio from "cheerio";

type Point = { xPos: number; yPos: number; char: string };

/** Reads each row into a point. */
function readPoints(html: string): Point[] {
  const $ = cheerio.load(html);
  const points: Point[] = [];
  const startRow = 1;

  // Every row has three cells: x, char, y. The first row is the header, so skip it.
  $("table tr").slice(startRow).each((_, row) => {
    const [x, char, y] = $(row)
      .find("td")
      .map((_, cell) => $(cell).text().trim())
      .get();

    // A blank character cell is a space; keep it one square wide.
    points.push({ xPos: Number(x), yPos: Number(y), char: char || " " });
  });

  return points;
}

/** Fetches the doc and prints its points on a grid of spaces. */
export async function printSecretMessage(url: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unable to load document: ${response.status} -- check that the URL is correct.`);
  const points = readPoints(await response.text());
  if (points.length === 0) return;

  const width = Math.max(...points.map((p) => p.xPos)) + 1;
  const height = Math.max(...points.map((p) => p.yPos)) + 1;
  const rows = Array.from({ length: height }, () => Array<string>(width).fill(" "));
  for (const { xPos, yPos, char } of points) rows[yPos][xPos] = char;

  // Reverse the rows so that the first row is at the top of the output
  console.log(rows.reverse().map((row) => row.join("")).join("\n"));
}

const url = process.argv[2];
if (url) {
  printSecretMessage(url).catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
