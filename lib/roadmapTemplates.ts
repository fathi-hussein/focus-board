export interface RoadmapTemplate {
  id: string;
  name: string;
  description: string;
  suggestedTitle: string;
  milestones: string[];
}

export const ROADMAP_TEMPLATES: RoadmapTemplate[] = [
  {
    id: "learn-python",
    name: "Learn Python",
    description: "Structured progression from core syntax to real-world projects.",
    suggestedTitle: "Learn Python",
    milestones: [
      "Python fundamentals",
      "Functions and data structures",
      "Object-oriented programming",
      "Working with files and APIs",
      "Real-world projects",
    ],
  },
  {
    id: "web-foundations",
    name: "Frontend Web Foundations",
    description: "Build fluency across semantic layout, styling, and interactive state.",
    suggestedTitle: "Master Frontend Web Development",
    milestones: [
      "Semantic HTML and accessible document structure",
      "Modern CSS layouts, grid, and responsive design",
      "JavaScript fundamentals, async logic, and DOM",
      "Component architecture and state management",
      "Ship a complete interactive web project",
    ],
  },
  {
    id: "deep-skill-sprint",
    name: "Structured Skill Roadmap",
    description: "A practical four-stage blueprint for any new technical or academic subject.",
    suggestedTitle: "Structured Learning Goal",
    milestones: [
      "Core concepts and terminology",
      "Guided exercises and small examples",
      "Independent practice without step-by-step hints",
      " Capstone mini-project and review notes",
    ],
  },
];