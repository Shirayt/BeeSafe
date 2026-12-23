/* The English version of texts.js: the same structure. Open index.en.html. */
window.DECK_TEXTS.en = {
  dir: 'ltr',
  title: 'BeeSafe',

  speaker: {
    heading: 'Speaker view',
    now: 'Now',
    next: 'Next slide',
    last: 'This is the last slide',
    total: 'Total time',
    slide: 'This slide',
    planned: 'planned',
    start: 'Start',
    pause: 'Pause',
    reset: 'Reset',
    keys: 'Right arrow or space: next · Left arrow: back · T: timer · R: reset',
    popupBlocked: 'The browser blocked the separate window, so the speaker view is shown here. S closes it.',
  },

  slides: {
    opening: {
      seconds: 9,
      name: 'BeeSafe',
      tagline: 'Practice staying safe online',
      event: 'QueenB BeSafe Hackathon · 23.12.2026',
      team: ['Shira', 'Adi', 'Malka', 'Dima', 'Doaa'],
      speech:
        "Hi, we're Shira, Adi, Malka, Dima and Doaa, and we built BeeSafe: an adventure that teaches children to stay safe online.",
    },

    problem: {
      seconds: 13,
      title: 'Danger has no warning sign',
      chatName: 'Star_Gamer12',
      chat: [
        { text: 'Hi! I saw you on the server' },
        { text: "You're a really good player" },
        { text: 'Which school do you go to?', flag: true },
        { text: 'Just keep this between us, OK?', flag: true },
      ],
      chatNote: 'From “The Too-Nice Stranger”',
      points: ['Starts nice', 'Gets personal', 'Becomes a secret'],
      punch: "Hearing about it isn't enough. You practice.",
      speech:
        "Online danger starts with a nice message. Only later comes a small question that's too personal. To spot that moment in real time, hearing about it isn't enough. You have to practice.",
    },

    why: {
      seconds: 17,
      title: 'Duty brings them in. Fun keeps them.',
      sides: [
        {
          name: 'They arrive by duty',
          points: ['School or organization', 'The whole class, not a few', 'With a guiding adult'],
        },
        {
          name: 'They stay for fun',
          points: ['Games, not a quiz', 'Points, streaks and outfits', 'Get it wrong, try again'],
        },
      ],
      punch: 'So we reach children who would never search for it',
      speech:
        "Why this product? No child downloads an app about online danger. So we reach them through duty: their school or organization, the whole class. But duty alone doesn't teach. What keeps them is fun: a real game they want to keep playing.",
    },

    solution: {
      seconds: 10,
      title: 'A safe place to practice',
      shotAlt: 'The BeeSafe unit map',
      path: ['Investigate', 'Spot', 'Stop', 'Help'],
      points: [
        'Every unit is a path of four games',
        'A personal certificate at the end',
        'In the browser, on computer and phone',
      ],
      speech:
        'Every unit is a path through the hive: investigate, spot, stop, and help a friend. At the end waits a personal certificate.',
    },

    games: {
      seconds: 13,
      title: 'Four games, four skills',
      games: [
        { name: 'The Case File', skill: 'Connect the clues', tech: 'React' },
        { name: 'Bee Kingdom', skill: 'Spot the red flag', tech: 'three.js' },
        { name: 'Time Machine', skill: 'Stop in time', tech: 'PixiJS' },
        { name: 'Helping Swarm', skill: 'Stand by a friend', tech: 'Canvas 2D' },
      ],
      speech:
        'In the Case File you connect clues. In the Bee Kingdom you spot red flags. In the Time Machine you stop a chat in time. In the Helping Swarm you stand by a friend.',
    },

    template: {
      seconds: 14,
      title: 'One document. Four games.',
      file: 'unit.json',
      titleKey: 'title',
      units: ['The Too-Nice Stranger', 'Words That Hurt', 'What I Share', 'The Feed and Me'],
      parts: [
        { key: 's1', game: 'The Case File' },
        { key: 's2', game: 'Bee Kingdom' },
        { key: 's3', game: 'Time Machine' },
        { key: 's4', game: 'Helping Swarm' },
      ],
      punch: 'New topic = new document. Zero code changes.',
      speech:
        'Our main technical idea: no game knows its topic. A whole unit is one JSON document, with a part for each game. A new topic is a new document, with no code changes.',
    },

    generic: {
      seconds: 14,
      title: 'The engine stays. The story changes.',
      fixedLabel: 'stays',
      storyLabel: 'changes',
      engines: [
        { game: 'The Case File', rule: 'Connect two clues' },
        { game: 'Bee Kingdom', rule: 'Red flag, or safe?' },
        { game: 'Time Machine', rule: 'Stop at the right moment' },
        { game: 'Helping Swarm', rule: 'Collect what helps' },
      ],
      units: [
        {
          name: 'The Too-Nice Stranger',
          stories: [
            "Noa's phone",
            "Let's keep it a secret between us, OK?",
            'Which school do you go to?',
            'Listen without judging',
          ],
        },
        {
          name: 'Words That Hurt',
          stories: [
            'What happened to Omer?',
            'Haha, did you see his haircut?',
            "If you tell on us, you're next",
            'Sit with him at recess',
          ],
        },
        {
          name: 'What I Share',
          stories: [
            "What do Gil's posts reveal about his home?",
            'Always allow access to your location?',
            'What a view! Which street is that?',
            'Show her how to turn off location',
          ],
        },
        {
          name: 'The Feed and Me',
          stories: [
            'Why does Noy feel not good enough?',
            'One more video? (1.5 hours already)',
            'Only 6 likes? Haha',
            'Suggest a day without screens',
          ],
        },
      ],
      speech:
        "It works because each game trains an action, not a topic. Stopping in time fits a stranger's question, and also a threat in the class group. The action stays, the story changes.",
    },

    generator: {
      seconds: 28,
      title: "The AI writes. We don't trust it.",
      teacherIn: { title: 'Teacher', text: 'topic and age' },
      model: { title: 'AI model', text: 'writes a draft' },
      gates: [
        { title: 'Shape', text: 'fits the template?' },
        { title: 'Policy', text: 'no links or numbers' },
        { title: 'Safety', text: 'suitable content?' },
      ],
      retry: 'Failed? Back for repair. Up to 3 tries.',
      teacherOut: ['Teacher reviews', 'Publishes', 'Assigns'],
      speech:
        "And if a unit is a document, AI can write it. The teacher picks a topic and an age, and an OpenAI model writes a draft. But we don't trust it. The draft passes three gates on our server: structure, policy and moderation. If one fails, the model gets the list of problems, up to three attempts. Then the teacher reviews, publishes and assigns. Without their approval, nothing reaches the children.",
    },

    architecture: {
      seconds: 18,
      title: 'Every layer has one job',
      client: { name: 'Browser', tech: ['React', 'TypeScript', 'PixiJS', 'three.js'] },
      serverLabel: 'Node.js + Express server',
      layers: [
        { name: 'routes', role: 'finds the way' },
        { name: 'controllers', role: 'is it valid?' },
        { name: 'services', role: 'the rules' },
        { name: 'repositories', role: 'read and save only' },
      ],
      database: { name: 'Supabase', tech: 'Postgres' },
      shared: { name: 'shared', role: 'the same types and validation on both sides' },
      speech:
        'On the server, every layer has one job: routing, checking, rules, and storage. So we can replace the storage or the AI provider without touching the rules. Browser and server share the same types and validation.',
    },

    stack: {
      seconds: 21,
      title: 'Why these technologies?',
      items: [
        { tech: 'React', why: 'Reusable parts, and each game loads only when needed' },
        { tech: 'TypeScript', why: 'One language on both sides, and mistakes caught early' },
        { tech: 'three.js', why: 'A 3D world, in one game only, to stay light' },
        { tech: 'PixiJS', why: 'Smooth 2D animation, using the graphics card' },
        { tech: 'Canvas 2D', why: 'A whole swarm in motion, with no extra library' },
        { tech: 'Supabase', why: 'Tables for classes, JSON for units, and ready sign-in' },
      ],
      speech:
        'We picked a tool for each job. React for reusable parts, with each game loaded only when needed. TypeScript, one language for both sides. three.js in one game only, to stay light. PixiJS for smooth animation, a plain canvas for the swarm. And Supabase for tables, JSON documents and sign-in.',
    },

    security: {
      seconds: 13,
      title: 'These are children. Security comes first.',
      core: 'Only the server reads data',
      items: [
        { title: 'RLS on every table', text: 'closed to the browser' },
        { title: 'ID number not stored', text: 'only its fingerprint' },
        { title: 'Progress, not answers', text: 'is what the teacher sees' },
        { title: 'No student data', text: 'is sent to the generator' },
      ],
      chat: "QueenB's AI chat is off until its safety is approved",
      speech:
        "These are children. Only the server reaches the database, ID numbers aren't stored, and teachers see progress, not answers. QueenB's AI chat stays off until professionals approve its safety.",
    },

    added: {
      seconds: 14,
      title: "What's new here?",
      beforeLabel: 'Usually',
      afterLabel: 'In BeeSafe',
      rows: [
        { before: 'A one-time lecture', after: 'Practice they return to' },
        { before: 'Content fixed in advance', after: 'A unit on what just happened' },
        { before: "Knowing what's right", after: 'Spotting, stopping, helping' },
        { before: 'Unsupervised AI', after: 'AI writes, teacher approves' },
      ],
      punch: "It's the combination that's new",
      speech:
        "What's the added value? Something happened in class? The teacher creates a unit about it, and it reaches the children as four games, not a worksheet. The combination is new: play, a fit to the class, and a teacher who approves.",
    },

    value: {
      seconds: 7,
      title: 'Who gains from it?',
      shotAlt: "The teacher's class page, with demo data",
      shotNote: 'The demo class (the interface is in Hebrew)',
      cards: [
        { who: 'Children', text: 'Practice without fear of mistakes' },
        { who: 'Teachers', text: 'A ready unit and a clear picture' },
        { who: 'Schools', text: 'One site that grows by topic' },
      ],
      speech:
        "Children practice without fear, teachers see the whole picture, and the school's site grows with it.",
    },

    features: {
      seconds: 8,
      title: 'The little details',
      items: [
        { icon: 'globe', name: 'Hebrew and Arabic' },
        { icon: 'speech', name: 'Your wording' },
        { icon: 'tag', name: 'Name your bee' },
        { icon: 'hanger', name: 'Outfit closet' },
        { icon: 'flame', name: 'Daily streak' },
        { icon: 'cup', name: 'Certificate to keep' },
        { icon: 'mic', name: 'Say “Stop!” aloud' },
        { icon: 'bulb', name: 'Hints from QueenB' },
        { icon: 'moon', name: 'Dark mode' },
        { icon: 'sound', name: 'Optional sounds' },
        { icon: 'feather', name: 'Reduced motion' },
        { icon: 'devices', name: 'Computer and phone' },
      ],
      speech:
        'And the little details: Hebrew and Arabic, your own wording, a named bee, dark mode, even stopping time by voice.',
    },

    next: {
      seconds: 11,
      title: 'Where we fly next',
      steps: [
        { name: 'Full English', text: 'site and units' },
        { name: 'Game library', text: 'teachers choose' },
        { name: 'Measured impact', text: 'in real classes' },
        { name: 'QueenB app', text: 'chat, once approved' },
        { name: 'Ministry of Education', text: 'direct link' },
      ],
      speech:
        "Next: a game library, an app to chat with QueenB, once approved, and a direct link to the Ministry of Education. Now, let's see it work.",
    },

    video: {
      seconds: 90,
      title: 'BeeSafe in action',
      placeholder: 'The video goes here',
      placeholderNote: 'presentation/demo.mp4',
      speech: "The video plays by itself. Don't speak. When it ends: right arrow to the thank-you slide.",
    },

    closing: {
      seconds: 0,
      title: 'Thank you!',
      line: 'Practice today, for the real moment',
      questions: "We'd love your questions",
      speech: "Thank you! We'd love your questions. (Right arrow opens the questions appendix.)",
    },
  },

  appendix: {
    title: 'Questions and answers',
    hint: 'Click a question, or press its number',
    label: 'Appendix',
    back: 'All questions',
    speech:
      'Appendix. Press the number of a question (0 for question 10), or click it. Inside an answer, Q goes back to the list.',
    items: [
      {
        q: 'What if the AI writes something wrong?',
        a: [
          'Three gates on the server: structure, policy and moderation',
          'After 3 failed attempts, no draft is shown',
          'The teacher approves every game before publishing',
        ],
      },
      {
        q: 'Do you depend on one AI provider?',
        a: [
          "No. It's OpenAI today, through an adapter we can replace",
          'The key stays on the server',
          'No key or no moderator? The generator turns off',
        ],
      },
      {
        q: "Safety games exist. What's different?",
        a: [
          "True, and some are good, like Google's Interland",
          'Here, teachers create a new unit on what came up in class',
          "They assign it and see their class's progress",
        ],
      },
      {
        q: 'How do you protect privacy?',
        a: [
          'ID numbers are not stored or logged',
          'Teachers see progress, not answers',
          "Only the class's own teacher sees the class",
        ],
      },
      {
        q: "Why is QueenB's chat off?",
        a: [
          'It was built and tested locally',
          'Its safety lists are waiting for professional approval',
          'Until then QueenB gives hints written in advance',
        ],
      },
      {
        q: 'How did you test that it works?',
        a: [
          'Unit, API and browser tests (Playwright)',
          'The same tests for local storage and Postgres',
          'They all run automatically on every pull request',
        ],
      },
      {
        q: 'Can it handle a whole class?',
        a: [
          'Games run in the browser, and scores are saved at the end',
          "A class's progress takes a fixed number of queries",
          'Before wide use, the sign-in limit has to be raised',
        ],
      },
      {
        q: 'What about the microphone?',
        a: [
          "It's optional: the “Stop!” button does the same",
          "Speech recognition is the browser's, and Chrome sends the voice to Google",
          'So permissions must be checked before use in schools',
        ],
      },
      {
        q: 'Have you proven it affects children?',
        a: [
          "Not yet. It's a prototype, and we haven't measured impact",
          'The system already saves what each student completed',
          'Measuring in real classes must come before any claim',
        ],
      },
      {
        q: 'How much work is another language?',
        a: [
          'Interface and unit texts live in files, not in code',
          'Hebrew and Arabic already work',
          'Progress is shared by all languages of a unit',
        ],
      },
    ],
  },
};
