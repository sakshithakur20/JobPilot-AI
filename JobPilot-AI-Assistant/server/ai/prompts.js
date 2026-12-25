export const prompts = {
  matchResume: ({ resume, jd }) =>
    `You are a recruitment analyst. Compare the resume to the job description. Return strict JSON with score (0-100), strengths, gaps, and recommendation.\nRESUME:\n${resume}\nJOB:\n${jd}`,
  generateCoverLetter: ({ profile, jd }) =>
    `Write a truthful, specific and concise cover letter using only supplied facts. Avoid clichés.\nPROFILE:${profile}\nJOB:${jd}`,
  optimizeResume: ({ resume, jd }) =>
    `Tailor this resume to the job without inventing facts. Preserve structure and return JSON with optimizedText and changes.\nRESUME:${resume}\nJOB:${jd}`,
  answerApplicationQuestions: ({ profile, questions }) =>
    `Answer application questions concisely using only profile facts. Return JSON.\nPROFILE:${profile}\nQUESTIONS:${questions}`,
  extractSkills: ({ text }) =>
    `Extract normalized technical and professional skills as a JSON array.\nTEXT:${text}`,
  summarizeJob: ({ text }) =>
    `Summarize responsibilities, requirements, benefits and risks as JSON.\nJOB:${text}`,
};
