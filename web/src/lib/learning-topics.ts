/** Editorial learning roadmaps. Course availability always comes from the live catalogue. */
export type LearningTopic = {
  slug: string; name: string; title: string; description: string; intro: string;
  audience: string; prerequisites: string; search: string; terms: string[];
  steps: {title: string; text: string}[];
  project: {title: string; text: string}; choose: string;
  questions: {q: string; a: string}[];
};
export const learningTopics: LearningTopic[] = [
  {
    slug: 'python', name: 'Python', title: 'Learn Python: a practical roadmap for beginners',
    description: 'Start learning Python with a beginner roadmap covering variables, functions, files and automation. Explore practice projects and available Python courses.',
    intro: 'Python is a useful first language for turning repetitive tasks into small programs. Start by solving a problem you recognise: organising a list, checking a file or summarising a report. Understanding what each line does matters more than memorising syntax.',
    audience: 'First-time programmers and professionals who want to automate everyday work.', prerequisites: 'Basic computer skills and a way to run Python, either locally or in a browser.', search: 'Python', terms: ['python'],
    steps: [
      {title: 'Work with values and decisions', text: 'Practise strings, numbers, lists and dictionaries. Use conditions to validate input and loops to process several items without repeating your code.'},
      {title: 'Build reusable functions', text: 'Split a task into small functions with clear inputs and outputs. Read error messages, test unexpected values and explain why your solution works.'},
      {title: 'Read files and automate a task', text: 'Load a CSV file, clean inconsistent entries and write a useful summary. Keep an untouched copy of the source so you can check your results.'},
    ],
    project: {title: 'Turn a spending CSV into a monthly summary', text: 'Group transactions by category, calculate totals and flag missing amounts. Include a short README explaining how to run your script and a small example file with invented transactions.'},
    choose: 'Look for exercises you can run yourself, clear explanations of errors and a project that combines several concepts. Check the prerequisites before choosing a course focused on data science or web frameworks.',
    questions: [{q: 'Do I need programming experience to learn Python?', a: 'You can start without programming experience. Choose beginner material that explains variables, conditions and functions before introducing libraries.'}, {q: 'What should I learn after Python basics?', a: 'Follow the problem you want to solve. File automation, data analysis and web development each use Python differently; finish a small project before choosing a specialism.'}],
  },
  {
    slug: 'web-development', name: 'Web development', title: 'Learn web development: HTML, CSS and JavaScript',
    description: 'Follow a practical web development roadmap from HTML and responsive CSS to JavaScript. Plan your first accessible website and compare available courses.',
    intro: 'A useful website starts with content people can understand and controls they can operate. Learn how a browser turns HTML, CSS and JavaScript into a page before adding a framework. That foundation makes layout problems and broken interactions easier to diagnose.',
    audience: 'Beginners who want to build websites, portfolios or interactive browser tools.', prerequisites: 'A browser, a text editor and confidence working with files and folders.', search: 'web development', terms: ['web development', 'html', 'css', 'javascript', 'react', 'frontend'],
    steps: [
      {title: 'Structure content with HTML', text: 'Use headings, landmarks, links and labelled form fields. Check that the page makes sense with styles disabled and can be navigated using a keyboard.'},
      {title: 'Make layouts responsive', text: 'Learn spacing, typography, Flexbox and Grid. Start with a narrow screen, then add room for larger layouts without fixing every element to a pixel width.'},
      {title: 'Add JavaScript interactions', text: 'Handle user input, update page content and work with asynchronous requests. Provide visible loading, empty and error states instead of assuming every request succeeds.'},
    ],
    project: {title: 'Build an accessible service-business website', text: 'Create a home page, services page and contact form with clear validation. Test the navigation on a small screen and with a keyboard, then document what you changed after testing.'},
    choose: 'Prioritise courses that cover browser fundamentals, accessibility and debugging. A portfolio project is more useful when you can explain its structure and behaviour without following a video line by line.',
    questions: [{q: 'Should I learn React before HTML and CSS?', a: 'Start with HTML, CSS and basic JavaScript. React builds on those skills, so understanding them helps you recognise what the framework is doing.'}, {q: 'What belongs in a first web portfolio?', a: 'Include a working project, the problem it solves and a short explanation of your decisions. Show responsive layouts and usable forms rather than only screenshots.'}],
  },
  {
    slug: 'data-analysis', name: 'Data analysis', title: 'Learn data analysis: spreadsheets, SQL and clear reporting',
    description: 'Learn how to clean data, ask useful questions, work with spreadsheets and SQL, and present findings. Explore a beginner data analysis learning roadmap.',
    intro: 'Data analysis is the practice of turning records into a defensible answer. A chart is only useful when you understand where its numbers came from, what is missing and which decision it supports. Begin with a clear question before choosing a tool.',
    audience: 'People working with reports, operations, sales or research who want stronger analytical skills.', prerequisites: 'Comfort with basic arithmetic and tabular data. Advanced mathematics is not required for the introductory steps.', search: 'data analysis', terms: ['data analysis', 'data analytics', 'excel', 'spreadsheet', 'sql', 'power bi'],
    steps: [
      {title: 'Clean and understand a table', text: 'Check column meanings, missing values, duplicate rows and units. Preserve the original data and record the rules you use to correct or exclude entries.'},
      {title: 'Ask questions with spreadsheets and SQL', text: 'Practise filtering, grouping, joins and summary calculations. Check totals before and after a join so duplicated records do not quietly change your answer.'},
      {title: 'Explain findings and limitations', text: 'Choose a chart that answers one question. Label units and time periods, and distinguish an observed relationship from a claim about what caused it.'},
    ],
    project: {title: 'Investigate a small public sales dataset', text: 'Compare monthly sales and product categories. Deliver a cleaned table, reproducible calculations and a one-page report with three findings, a limitation and a suggested next question.'},
    choose: 'Look for datasets, worked cleaning examples and assignments that ask you to interpret results. Check whether a course teaches spreadsheets, SQL or a reporting tool so it fits your current workflow.',
    questions: [{q: 'Should I start with Excel or SQL?', a: 'A spreadsheet is a practical starting point for inspecting small tables. Add SQL when you need to query related tables and make repeated analysis easier to reproduce.'}, {q: 'Do I need Python for data analysis?', a: 'Many introductory reporting tasks can be done with spreadsheets and SQL. Python becomes useful when you need more automation or specialised analysis.'}],
  },
  {
    slug: 'artificial-intelligence', name: 'Artificial intelligence', title: 'Learn AI fundamentals and practical AI workflows',
    description: 'Build AI literacy with a roadmap covering model limits, prompting, evaluation and responsible workflows. Plan an AI project and explore available courses.',
    intro: 'Learning AI starts with knowing what a model can and cannot reliably do. Separate generating a plausible answer from checking that answer. A practical workflow includes a clear task, suitable inputs, evaluation criteria and a person responsible for the final result.',
    audience: 'Learners and professionals exploring AI tools, with an optional path into technical machine learning.', prerequisites: 'Basic digital skills for tool-based learning. Programming and statistics are useful for building and training models.', search: 'AI', terms: ['ai', 'artificial intelligence', 'machine learning', 'generative ai', 'ai agent', 'prompt engineering'],
    steps: [
      {title: 'Understand models and their limits', text: 'Learn the difference between training and inference, and recognise uncertainty, bias and fabricated details. Identify tasks that need an authoritative source or human review.'},
      {title: 'Design and evaluate prompts', text: 'Specify the task, context and output format. Compare results against a small set of examples, including difficult cases, rather than judging one impressive response.'},
      {title: 'Build a reviewed workflow', text: 'Decide which information can be shared with a tool. Add checks for factual claims, privacy and unexpected outputs before using the result in real work.'},
    ],
    project: {title: 'Create a source-checked document assistant', text: 'Use public documents to answer a narrow set of questions. Keep a test list, require supporting passages and record when the assistant should say it cannot find an answer.'},
    choose: 'Choose between AI literacy, using AI tools and technical machine learning before enrolling. Prefer material that demonstrates evaluation and limitations alongside successful outputs.',
    questions: [{q: 'Can I learn AI without coding?', a: 'You can learn AI literacy, prompting and tool evaluation without coding. Building custom applications or training models usually requires programming skills.'}, {q: 'How do I know whether an AI workflow is useful?', a: 'Define a measurable task and compare the workflow with your existing approach. Track errors and review time, as well as how quickly it produces an output.'}],
  },
  {
    slug: 'digital-marketing', name: 'Digital marketing', title: 'Learn digital marketing: audience, content and measurement',
    description: 'Plan your digital marketing learning path across audience research, SEO, content and campaign measurement. Build a campaign brief and explore courses.',
    intro: 'Digital marketing connects a specific audience with an offer they can understand. Start with the customer problem and the action you want someone to take. Choosing a channel comes after deciding what you are communicating and how you will measure the result.',
    audience: 'Small-business owners, content creators and beginners moving into marketing work.', prerequisites: 'An interest in customer research and clear writing. You can practise planning without buying advertisements.', search: 'digital marketing', terms: ['digital marketing', 'seo', 'social media', 'email marketing', 'marketing strategy'],
    steps: [
      {title: 'Research an audience and offer', text: 'Write down the customer problem, likely questions and competing options. Use real observations where possible and label assumptions you still need to test.'},
      {title: 'Plan content for a channel', text: 'Choose a channel that fits the audience and message. Draft useful content, a clear call to action and a destination page that fulfils the promise.'},
      {title: 'Measure meaningful outcomes', text: 'Distinguish reach and clicks from inquiries or purchases. Define success before launching, and compare results over a consistent reporting period.'},
    ],
    project: {title: 'Write a four-week campaign plan', text: 'Choose a small business, define one audience and create a content calendar with sample posts and a landing-page outline. Include a measurement plan and a review date.'},
    choose: 'Look for customer research, practical briefs and measurement exercises. Check which channels a course covers and avoid choosing solely on promises about rapid growth or guaranteed results.',
    questions: [{q: 'Do I need an advertising budget to start?', a: 'You can practise audience research, content planning, SEO fundamentals and reporting without paid advertising. Paid campaigns should have a defined budget and measurement plan.'}, {q: 'Is SEO the same as digital marketing?', a: 'SEO is one part of digital marketing. Other areas include email, social media, paid campaigns and conversion-focused content.'}],
  },
  {
    slug: 'content-management', name: 'Content management', title: 'Learn content management: planning, publishing and maintenance',
    description: 'Explore content strategy, editorial calendars, CMS publishing and content audits. Follow a practical content management roadmap and find relevant courses.',
    intro: 'Content management keeps information useful after the first draft is published. It combines planning, editing, publishing and maintenance so people can find the right information and trust that it is current. A good workflow makes ownership and review dates clear.',
    audience: 'Writers, website editors and teams responsible for publishing information consistently.', prerequisites: 'Basic writing and document-editing skills. Prior experience with a content management system is helpful but not essential.', search: 'content management', terms: ['content management', 'content strategy', 'editorial', 'wordpress', 'copywriting'],
    steps: [
      {title: 'Create a content inventory', text: 'List existing pages, their purpose and their intended readers. Identify duplicate, outdated or missing information before deciding what needs to be written next.'},
      {title: 'Build an editorial workflow', text: 'Define a brief, an owner, review steps and a publishing date. Use a style guide and consistent templates to reduce avoidable editing work.'},
      {title: 'Publish and maintain content', text: 'Practise headings, link text, image descriptions and CMS fields. Set review dates and track broken links or changing information after publication.'},
    ],
    project: {title: 'Design a small organisation’s content system', text: 'Create an inventory, a four-week editorial calendar and a reusable article template. Draft one article and document the approval and maintenance process that would keep it accurate.'},
    choose: 'Check whether the course focuses on strategy, writing or a particular CMS. Prefer hands-on publishing exercises that include accessibility and content maintenance, not only creating new pages.',
    questions: [{q: 'How is content management different from copywriting?', a: 'Copywriting focuses on the words and their purpose. Content management also covers organisation, workflow, publishing, ownership and keeping information up to date.'}, {q: 'Do I need to learn WordPress?', a: 'WordPress is one CMS option. Start with transferable skills such as page structure, editorial workflow and accessibility, then learn the platform your team uses.'}],
  },
  {
    slug: 'animation', name: 'Animation', title: 'Learn animation: timing, storyboards and motion projects',
    description: 'Start learning animation with a roadmap for timing, spacing, storyboarding and short motion projects. Compare 2D, 3D and motion graphics learning paths.',
    intro: 'Animation communicates through changes over time. Before choosing a complex tool, practise how timing, spacing and poses affect a simple movement. Short exercises let you spot problems and revise them without spending weeks on a large production.',
    audience: 'Visual storytellers, designers and beginners exploring 2D animation, 3D animation or motion graphics.', prerequisites: 'Patience for repeated revisions and access to an animation tool. Drawing skills help some approaches, but are not essential for every animation style.', search: 'animation', terms: ['animation', 'motion graphics', 'storyboard', 'blender', 'after effects'],
    steps: [
      {title: 'Practise timing and spacing', text: 'Animate a bouncing ball or a moving shape. Change the spacing between frames to show acceleration, weight and a convincing stop.'},
      {title: 'Plan a short visual story', text: 'Sketch the key poses and a storyboard before refining details. Make sure the action reads clearly even when the drawings or shapes are simple.'},
      {title: 'Refine and export a sequence', text: 'Review motion in playback, add only the details that support the idea and export for the intended screen size. Check that text stays readable.'},
    ],
    project: {title: 'Animate a ten-second explainer', text: 'Explain one everyday idea using a few shapes, a short storyboard and clear timing. Save a rough version and a revised version so your portfolio shows what you improved.'},
    choose: 'Decide whether you want character animation, 3D work or motion graphics. Check software requirements, and look for feedback on motion and storytelling as well as tool demonstrations.',
    questions: [{q: 'Should I begin with 2D or 3D animation?', a: 'Choose the style that fits the work you want to make and the equipment available to you. Timing, spacing and clear storytelling are useful in both.'}, {q: 'Do I need expensive software?', a: 'Begin with tools you can access reliably and check the course requirements before enrolling. Simple motion exercises do not require a full professional production setup.'}],
  },
  {
    slug: 'communication-skills', name: 'Communication skills', title: 'Build communication skills for writing and presentations',
    description: 'Practise business writing, active listening and clear presentations with a communication skills roadmap. Plan exercises and explore relevant courses.',
    intro: 'Clear communication helps another person understand what matters and what to do next. It starts with listening and choosing the right level of detail. Practise with real situations such as a project update, a difficult question or a short presentation.',
    audience: 'Students, team members and managers who want to write, listen and present more clearly.', prerequisites: 'No specialist tools are needed. Use a document editor and, if helpful, a phone to record practice presentations.', search: 'communication', terms: ['communication', 'public speaking', 'business writing', 'presentation', 'active listening'],
    steps: [
      {title: 'Listen and check understanding', text: 'Summarise another person’s point before responding. Ask a focused question when something is unclear instead of assuming you share the same interpretation.'},
      {title: 'Write for a specific reader', text: 'Lead with the purpose of your message. Use concrete details and a clear next action, then remove information that does not help the reader decide or respond.'},
      {title: 'Present an idea with structure', text: 'Build a short talk around one main message, supporting examples and a conclusion. Rehearse aloud and ask someone what they understood.'},
    ],
    project: {title: 'Prepare a three-minute project update', text: 'Write a short update covering progress, a challenge and a request. Present it aloud, collect feedback and revise the script to make the requested action easier to understand.'},
    choose: 'Look for practice tasks, examples and feedback opportunities. Communication improves through revision, so choose material that asks you to produce and review your own work.',
    questions: [{q: 'How can I practise public speaking on my own?', a: 'Record a short explanation, listen back and identify one change to make. Repeat the talk with that change, then ask a trusted person what they understood.'}, {q: 'Are communication skills useful in technical roles?', a: 'Technical work often involves explaining decisions, asking questions and documenting changes. Clear communication helps others use and evaluate your work.'}],
  },
  {
    slug: 'entrepreneurship', name: 'Entrepreneurship', title: 'Learn entrepreneurship: test an idea and plan a small business',
    description: 'Explore customer research, business models, pricing and small-business experiments. Follow an entrepreneurship roadmap and compare relevant courses.',
    intro: 'Entrepreneurship begins with testing whether a real customer has a problem worth solving. A business plan is more useful when its assumptions are visible and can be checked. Start with a small experiment before committing to a large launch.',
    audience: 'Aspiring business owners, freelancers and people exploring a new product or service.', prerequisites: 'A business idea or customer problem to investigate. You can start the research steps without forming a company.', search: 'entrepreneurship', terms: ['entrepreneurship', 'starting a business', 'small business', 'business model', 'sales and negotiation'],
    steps: [
      {title: 'Investigate the customer problem', text: 'Ask people how they currently handle the problem and what it costs them. Record evidence separately from opinions about whether your proposed idea sounds attractive.'},
      {title: 'Outline a workable offer', text: 'Describe the customer, the service or product and the main delivery costs. Make your pricing assumptions explicit and consider what would make the offer sustainable.'},
      {title: 'Run a small learning experiment', text: 'Choose a test with a clear question, a spending limit and a decision date. Review what happened before deciding whether to change, continue or stop.'},
    ],
    project: {title: 'Build a one-page business experiment', text: 'Define a customer problem, an offer and a low-cost test. Include interview questions, estimated delivery costs and a measurable signal that would justify the next step.'},
    choose: 'Prefer courses with customer discovery and practical cost exercises. Check whether examples fit a service business, a digital product or a physical product, since their operating needs differ.',
    questions: [{q: 'Do I need a finished product to start learning?', a: 'You can begin by researching a customer problem and comparing existing alternatives. Early experiments should help you decide what is worth building.'}, {q: 'Will an entrepreneurship course guarantee business success?', a: 'No course can guarantee a business outcome. Useful training helps you test assumptions, understand tradeoffs and make better-informed decisions.'}],
  },
  {
    slug: 'career-development', name: 'Career development', title: 'Plan your career development and build evidence of your skills',
    description: 'Create a practical career development plan covering skill gaps, portfolio evidence, CV writing and interview practice. Explore learning options on yizelearn.',
    intro: 'Career development connects a goal with evidence that you can do the work. Instead of collecting unrelated courses, compare the tasks in a target role with your current experience. Choose a small number of skills and create examples you can discuss clearly.',
    audience: 'People starting a career, changing direction or preparing for more responsibility in their current work.', prerequisites: 'A target role or area of interest and time to reflect on your existing experience.', search: 'career', terms: ['career', 'leadership', 'time management', 'personal development', 'interview', 'cv writing'],
    steps: [
      {title: 'Identify a focused skill gap', text: 'Read several relevant role descriptions and note recurring tasks. Separate essential skills from preferences, then compare them with specific examples from your experience.'},
      {title: 'Build evidence through practice', text: 'Choose a project, volunteer task or workplace improvement that uses the skill. Document your contribution, constraints and results without sharing private information.'},
      {title: 'Explain your experience clearly', text: 'Update your CV with concrete examples and rehearse answers about your decisions. Ask for feedback on whether your explanation shows what you personally did.'},
    ],
    project: {title: 'Create a four-week development plan', text: 'Pick one skill gap, schedule practice sessions and define a finished piece of work. Add a review date, a feedback partner and a short explanation you could use in an interview.'},
    choose: 'Choose learning that supports a specific task in your plan. Review the syllabus and practice requirements rather than treating a certificate alone as proof of readiness for a role.',
    questions: [{q: 'How do I choose which skill to learn first?', a: 'Start with a skill that appears repeatedly in the work you want to do and that you can practise now. A narrow goal makes it easier to finish and assess your progress.'}, {q: 'Can a course guarantee a job?', a: 'A course can support learning, but hiring depends on several factors. Combine study with practice, useful work examples, feedback and an appropriate job-search strategy.'}],
  },
];
export const learningPath = (slug: string) => `/learn/${slug}`;
export const getLearningTopic = (slug: string) => learningTopics.find(topic => topic.slug === slug);
