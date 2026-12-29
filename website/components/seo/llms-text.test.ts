/**
 * Tests for the text of /llms.txt.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { faqs } from "../home/faq";
import { features } from "../home/features";
import { includes, PRICES } from "../home/pricing";
import { llmsText } from "./llms-text";

describe("llmsText", () => {
  const text = llmsText();

  it("starts with its only main heading and a summary", () => {
    expect(text).toMatch(/^# BonPrinter Box\n\n> /);
    expect(text.match(/^# /gm)).toHaveLength(1);
  });

  it("states what the home page shows", () => {
    for (const { title } of features) expect(text).toContain(title);
    for (const { question, answer } of faqs) expect(text).toContain(`### ${question}\n\n${answer}`);
    for (const item of includes) expect(text).toContain(`- ${item}`);
    expect(text).toContain(`${PRICES.perDay} € pro Box`);
    expect(text).toContain(`einmalig ${PRICES.setup} €`);
  });

  it("links with full addresses only", () => {
    const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toMatch(/^https:\/\/timounger\.github\.io\//);
  });
});
