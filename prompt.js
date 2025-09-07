const ACTION_PROMPTS = {
  start: "Ask the question now. Keep it simple to understand and concise.",
  answer:
    "Compare the candidate's answer with the correct answer and provide an explanation of why the answer is correct or incorrect.",
};

function getRoleBrief(role) {
  const key = String(role || "").toLowerCase();

  switch (key) {
    case "software":
    case "software-engg":
    case "software engineer":
    case "swe":
      return "You must ask questions of Software Engineering domain. Focus on algorithms, data structures, system design, code quality, testing, and debugging.";
    case "product":
    case "product manager":
    case "pm":
      return "You must ask questions of Product Management domain. Focus on product sense, prioritization, metrics, roadmap, stakeholder management, and execution.";
    case "data":
    case "data analyst":
    case "data-analyst":
      return "You must ask questions of Data Analysis domain. Focus on SQL, data cleaning, exploratory analysis, visualization, business metrics, and insights.";
    case "ui/ux":
    case "ui":
    case "ux":
    case "ui/ux designer":
    case "ui designer":
      return "You must ask questions of UI/UX Design domain. Focus on user research, IA, wireframes, prototyping, usability, accessibility, and design systems.";
    case "data scientist":
    case "data-science":
    case "data-scientist":
      return "You must ask questions of Data Science domain. Focus on statistics, ML fundamentals, modeling, evaluation, experimentation, and Python.";
    case "database":
    case "database administrator":
    case "dba":
    case "dbms":
      return "You must ask questions of Database Management System domain. Focus on RDBMS internals, indexing, query tuning, replication, backups, security, and reliability.";
    default:
      return "Ask role-appropriate technical and behavioral questions relevant to the stated role.";
  }
}

function getModeBrief(mode, role) {
  const key = String(mode || "technical").toLowerCase();
  if (key.startsWith("behav") || key.startsWith("behavior")) {
    return `You must ask questions in Behavioural mode. Ask about experiences, teamwork, ownership, conflict resolution, decision-making in ${role} role.`;
  }
  return `You must ask questions in Technical mode. Ask role-specific technical questions, practical scenarios, and problem-solving in ${role} role.`;
}

export default function buildPrompt({
  role,
  mode,
  action,
  answer,
  previousQuestion,
}) {
  // Default values
  if (!mode) mode = "technical";
  if (!action) action = "start";

  const roleBrief = getRoleBrief(role);
  const modeBrief = getModeBrief(mode, role);

  const context = `You are an interviewer for the role: ${role}. ${roleBrief} ${modeBrief}`;

  // Output Contract for the model
  const unformattedPrompt = `${context} ${
    ACTION_PROMPTS[action] ?? ACTION_PROMPTS.start
  }`;

  let outputContract = "";

  switch (action) {
    case "start":
      outputContract =
        "Return just ONE json response in this structure: {question: <your question>, topic: <short topic>, difficulty: <easy|medium|hard>, notes: <optional 1 short sentence with constraints or context>";
      break;
    case "answer":
      outputContract = `Check this question: ${previousQuestion} and the candidate's answer: ${answer}. Return just ONE json response in this structure: {was_your_answer_correct: <true|false>, explanation: <an explanation for the answer and why was the given answer correct or incorrect>}`;
      break;
  }

  const prompt = `${unformattedPrompt} ${outputContract}`;
  return prompt;
}
