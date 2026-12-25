import { prompts } from "../ai/prompts.js";

const apiUrl = "https://api.groq.com/openai/v1";
const getApiKey = () => process.env.GROQ_API_KEY?.trim();
const getModel = () => process.env.GROQ_MODEL || "openai/gpt-oss-20b";

export function getGroqStatus() {
  return getApiKey() ? "configured" : "not_configured";
}

class GroqService {
  async run(name, input, { json = true } = {}) {
    if (!prompts[name]) throw new Error(`Unknown AI function: ${name}`);

    const apiKey = getApiKey();
    if (!apiKey) {
      throw Object.assign(
        new Error("Groq is not configured. Add GROQ_API_KEY to the server environment."),
        { status: 503 },
      );
    }

    const model = getModel();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    try {
      const response = await fetch(`${apiUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompts[name](input) }],
          stream: false,
          temperature: 0.2,
          ...(json && { response_format: { type: "json_object" } }),
        }),
        signal: controller.signal,
      });

      const responseText = await response.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw Object.assign(new Error("Groq returned an invalid response"), { status: 502 });
      }

      if (!response.ok) {
        const message = data.error?.message || data.error || data.message;
        if (response.status === 401 || response.status === 403) {
          throw Object.assign(new Error("Groq rejected the API key. Check GROQ_API_KEY."), {
            status: 503,
          });
        }
        if (response.status === 404) {
          throw Object.assign(
            new Error(`Groq model "${model}" is unavailable. Check GROQ_MODEL.`),
            { status: 503 },
          );
        }
        if (response.status === 429) {
          throw Object.assign(new Error(message || "Groq rate limit or quota exceeded"), {
            status: 503,
          });
        }
        throw Object.assign(
          new Error(message || `Groq request failed (${response.status})`),
          { status: 502 },
        );
      }

      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw Object.assign(new Error("Groq returned an empty response"), { status: 502 });
      }
      if (!json) return content;
      try {
        return JSON.parse(content);
      } catch {
        throw Object.assign(new Error("Groq returned invalid JSON"), { status: 502 });
      }
    } catch (error) {
      if (error.status) throw error;
      if (error.name === "AbortError") {
        throw Object.assign(new Error("Groq request timed out"), { status: 504 });
      }
      throw Object.assign(new Error("Could not reach the Groq API"), { status: 503 });
    } finally {
      clearTimeout(timeout);
    }
  }

  matchResume(input) {
    return this.run("matchResume", input);
  }

  generateCoverLetter(input) {
    return this.run("generateCoverLetter", input, { json: false });
  }

  optimizeResume(input) {
    return this.run("optimizeResume", input);
  }

  answerApplicationQuestions(input) {
    return this.run("answerApplicationQuestions", input);
  }

  extractSkills(input) {
    return this.run("extractSkills", input);
  }

  summarizeJob(input) {
    return this.run("summarizeJob", input);
  }
}

export const groqService = new GroqService();
