const API_BASE_URL = "https://api.adzuna.com/v1/api/jobs";

export async function searchAdzunaJobs({ keyword, location, page = 1 }) {
  const { ADZUNA_APP_ID: appId, ADZUNA_APP_KEY: appKey } = process.env;
  if (!appId || !appKey) {
    throw Object.assign(
      new Error("Job search is not configured. Set ADZUNA_APP_ID and ADZUNA_APP_KEY."),
      { status: 503 },
    );
  }

  const country = (process.env.ADZUNA_COUNTRY || "gb").toLowerCase();
  if (!/^[a-z]{2}$/.test(country)) {
    throw Object.assign(new Error("ADZUNA_COUNTRY must be a two-letter country code"), {
      status: 500,
    });
  }

  const url = new URL(`${API_BASE_URL}/${country}/search/${page}`);
  url.search = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    results_per_page: "20",
    sort_by: "relevance",
    what: keyword,
    where: location,
  }).toString();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (error.name === "AbortError") {
      throw Object.assign(new Error("Job search provider timed out"), { status: 504 });
    }
    throw Object.assign(new Error("Could not reach the job search provider"), {
      status: 502,
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw Object.assign(
      new Error(`Job search provider returned an error (${response.status})`),
      { status: 502 },
    );
  }

  const data = await response.json();
  return (data.results || []).map((job) => ({
    id: String(job.id),
    externalId: String(job.id),
    title: job.title,
    company: job.company?.display_name || "Unknown company",
    location: job.location?.display_name || "",
    description: job.description || "",
    salary:
      job.salary_min || job.salary_max
        ? `${job.salary_min ?? "?"} - ${job.salary_max ?? "?"}`
        : "",
    remote: false,
    url: job.redirect_url,
    postedAt: job.created,
    platform: "Adzuna",
    skills: [],
  }));
}
