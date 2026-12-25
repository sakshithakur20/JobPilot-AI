import { chromium } from "playwright";
export class PlatformAdapter {
  constructor(platform) {
    this.platform = platform;
  }
  async apply({ url, answers, resumePath }) {
    const browser = await chromium.launch({ headless: true });
    const context = await browser
      .newContext({ storageState: `.auth/${this.platform}.json` })
      .catch(() => browser.newContext());
    const page = await context.newPage();
    
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      return await this.fillAndSubmit(page, { answers, resumePath });
    } finally {
      await browser.close();
    }
  }
  async fillAndSubmit() {
    throw new Error(`Adapter not implemented for ${this.platform}`);
  }
}
export class GreenhouseAdapter extends PlatformAdapter {
  constructor() {
    super("greenhouse");
  }
  async fillAndSubmit(page, { answers, resumePath }) {
    for (const [label, value] of Object.entries(answers)) {
      const field = page.getByLabel(label, { exact: false });
      if (await field.count()) await field.first().fill(String(value));
    }
    if (resumePath) {
      const upload = page.locator("input[type=file]").first();
      if (await upload.count()) await upload.setInputFiles(resumePath);
    }
    await page.getByRole("button", { name: /submit application/i }).click();
    return { success: true, url: page.url() };
  }
}
