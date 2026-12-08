# Focus Board

**A personal learning and productivity management application.**

Focus Board helps learners organize their daily activities, structure their learning goals, build consistent habits, and track their progress — all in one place.

Rather than being just another to-do list, Focus Board is designed to help users turn learning intentions into structured, manageable actions.

## Overview

Learning something new requires more than finding good resources. It takes planning, consistency, time management, and the ability to recognize progress.

Focus Board aims to bring these elements together through a centralized workspace where users can organize tasks, plan learning sessions, manage goals, and reflect on their progress.

The application is being developed as part of a broader learning ecosystem alongside Pathfinder, Elevate, and AI Study Buddy.

## Planned Features

- **Dashboard:** A centralized overview of daily activities and progress.
- **Task Management:** Create, organize, prioritize, and track tasks.
- **Weekly Planner:** Schedule activities and manage weekly commitments.
- **Goals & Learning Roadmaps:** Break larger learning objectives into manageable milestones.
- **Focus Sessions:** Use timed study sessions to maintain concentration.
- **Habit Tracker:** Build consistent learning habits and monitor streaks.
- **Learning Journal:** Record notes, learning experiences, and daily reflections.
- **Analytics:** Visualize productivity, study time, and goal progress.
- **Personalization:** Customize application preferences and appearance.

*Features will be introduced incrementally as development progresses.*

## Technology Stack

| Technology   | Purpose                                |
| ------------ | -------------------------------------- |
| Next.js      | React framework and file-based routing |
| React        | User interface                         |
| TypeScript   | Type safety                            |
| Tailwind CSS | Styling                                |
| Lucide React | Icons                                  |
| Recharts     | Data visualization                     |
| localStorage | Local data persistence                 |

## Architecture

Focus Board is being developed as a frontend-first application.

For the initial version:

- Application data is stored locally in the browser.
- No backend or external database is required.
- User interactions and productivity calculations are handled on the frontend.
- The application is designed with future backend integration in mind.

Local storage means data is currently associated with the browser and device being used. Cross-device synchronization and user accounts are not part of the initial version.

## Project Structure

```text
focus-board/
├── app/
│   ├── tasks/
│   ├── planner/
│   ├── goals/
│   ├── focus/
│   ├── habits/
│   ├── journal/
│   ├── analytics/
│   └── settings/
├── components/
├── lib/
├── types/
├── public/
└── package.json
```

*The structure may evolve as development progresses.*

## Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm
- Git

### Installation

Clone the repository:

```bash
git clone LYOUR_REPOSITORY_UR
```

Navigate into the project directory:

```bash
cd focus-board
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

### Available Scripts

| Command         | Description                  |
| --------------- | ---------------------------- |
| `npm run dev`   | Start the development server |
| `npm run build` | Build the application        |
| `npm run lint`  | Run lint checks              |
| `npm run start` | Start the production server  |

## Development Roadmap

- [ ] Application layout and navigation
- [ ] Dashboard overview
- [ ] Task management
- [ ] Weekly planner
- [ ] Goals and learning roadmaps
- [ ] Focus timer
- [ ] Habit tracking
- [ ] Learning journal and daily reflections
- [ ] Productivity analytics
- [ ] Settings and personalization
- [ ] Data export
- [ ] Responsive design and testing
- [ ] Future backend integration

## Future Direction

The long-term vision is to connect Focus Board with the other applications in the learning ecosystem:

- **Pathfinder:** Explore career directions and identify the skills to develop.
- **Elevate:** Discover learning resources and structured courses.
- **Focus Board:** Organize learning activities and track consistency.
- **AI Study Buddy:** Get help understanding concepts and learning difficult topics.

Each application will remain independently useful while contributing to a more connected learning experience.

## Contributing

Suggestions, feedback, and contributions are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test your implementation.
5. Submit a pull request.

## License

License information will be added when the project license is selected.

---

**Focus Board — Plan with purpose. Learn with consistency. Make progress.**
