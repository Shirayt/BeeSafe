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

  audience: { students: 'For students', teachers: 'For teachers' },
  slides: {
    opening: {
      seconds: 10,
      name: 'BeeSafe',
      tagline: 'Practice staying safe online',
      event: 'BeSafe Hackathon by QueenB · 23.12.2026',
      team: ['Adi', 'Dima', 'Doaa', 'Malka', 'Shira'],
      mentorLabel: 'Our mentor',
      mentor: 'Sapir',
      speech:
        "Hi, we're Adi, Dima, Doaa, Malka and Shira. With our mentor, Sapir, we built BeeSafe: online safety lessons that feel like an adventure.",
    },
    problem: {
      seconds: 14,
      audience: 'students',
      title: '“Another safety class?”',
      board: ['Online safety', 'Lesson 14, page 32'],
      points: ['Boring', 'No effort', 'No insight'],
      punch: "What's boring doesn't stick",
      speech:
        "Let's start with the students. Online safety reaches them as one more lecture. It feels boring, so they make no effort, and learn without really understanding.",
    },
    teacher: {
      seconds: 15,
      audience: 'teachers',
      title: "It isn't easy for teachers either",
      cards: [
        { icon: 'wrench', name: 'Creating a fun lesson', text: 'hard, and takes tech skills' },
        { icon: 'lock', name: 'Existing courseware', text: 'fixed content, not always a fit' },
        { icon: 'clock', name: 'Fixing and adapting', text: 'takes a long time' },
      ],
      punch: 'Topics change fast. Courseware does not.',
      speech:
        "It isn't easy for teachers either. Creating new, engaging courseware is hard. What already exists comes with fixed content that doesn't necessarily fit the class, and fixing and adapting it takes a long time.",
    },
    product: {
      seconds: 15,
      title: 'BeeSafe: an answer for both sides',
      sides: [
        {
          audience: 'students',
          rows: [
            ['Boring?', 'Learn by playing'],
            ['No effort?', 'Earn, unlock, move on'],
            ['No insight?', 'Practice, not just listen'],
          ],
        },
        {
          audience: 'teachers',
          rows: [
            ['Hard to create?', 'Write a topic, AI builds'],
            ['Fixed content?', 'A lesson for any topic'],
            ['No time?', 'Review, publish, assign'],
          ],
        },
      ],
      punch: 'One platform for game-based lessons',
      speech:
        'BeeSafe is a platform for game-based lessons, and it answers both sides. Students learn by playing: they practice, earn and move forward. Teachers write a topic, get a new lesson, review it and assign it.',
    },
    why: {
      seconds: 13,
      title: 'They arrive by duty. They stay for fun.',
      sides: [
        {
          name: 'They arrive by duty',
          points: ['School or organization', 'The whole class, not a few', 'With a guiding adult'],
        },
        {
          name: 'They stay for fun',
          points: ['An experience, not a lecture', 'In the language of today', 'Get it wrong, try again'],
        },
      ],
      punch: "Engaging lessons, made for today's children",
      speech:
        "Children arrive by duty, through their school, so we reach the whole class. But they stay for fun: an engaging experience, in the language of the digital age they're growing up in.",
    },
    how: {
      seconds: 17,
      audience: 'students',
      title: 'How do we do it?',
      shotAlt: 'The BeeSafe unit map',
      path: ['Know the topic', 'Ways to spot', 'Act in real time', 'Role of others'],
      points: ['Every unit: four games', 'Every game builds another skill', 'The tools stay after the game'],
      speech:
        'How? Every unit has four games, each on another part of the lesson: knowing the topic, ways to spot danger, acting in real time, and the role of others. Each builds a different skill, and those tools stay with them for the future.',
    },
    games: {
      seconds: 10,
      audience: 'students',
      title: 'Four games, four skills',
      games: [
        { name: 'The Case File', skill: 'Know the topic' },
        { name: 'Bee Kingdom', skill: 'Ways to spot' },
        { name: 'Time Machine', skill: 'Act in real time' },
        { name: 'Helping Swarm', skill: 'Role of others' },
      ],
      speech:
        'In the Case File you understand. In the Bee Kingdom you spot. In the Time Machine you act. In the Helping Swarm you help a friend.',
    },
    buddy: {
      seconds: 22,
      audience: 'students',
      title: 'QueenB, a personal helper',
      names: ['QueenB', 'Honey', 'Zuzu'],
      nameHint: 'You choose the name',
      skins: [
        { color: '#FFD23F' },
        { color: '#FF7F6E', xp: 40 },
        { color: '#C6EB5A', xp: 80 },
        { color: '#D96BC6', xp: 120 },
      ],
      skinHint: 'Colors and outfits unlock with points',
      cards: [
        { icon: 'pin', name: 'Knows where you are', text: 'so the hint fits the stage' },
        { icon: 'bulb', name: 'A hint, not a solution', text: 'the student does the thinking' },
        { icon: 'shield', name: 'Keeps your privacy', text: 'chats are not saved or shown to teachers' },
        { icon: 'people', name: 'Knows her limits', text: 'serious? she refers to a professional' },
      ],
      teacher: {
        badge: 'Coming next',
        name: 'A class picture for the teacher',
        text: 'what to go over, based on most of the class, with no names',
      },
      status: 'The AI chat opens to children once its safety is approved',
      speech:
        "QueenB is with them all the way. She knows where the student is, and gives a fitting hint, not a solution. Chats aren't saved, and when something gets serious, she refers to a professional. You name her, and unlock outfits. The AI chat opens once its safety is approved. Next, teachers will get a class picture, with no names.",
    },
    generic: {
      seconds: 22,
      audience: 'teachers',
      title: 'Write a topic. Get a lesson.',
      steps: ['Teacher: topic and age', 'AI: writes the lesson', 'Teacher: reviews, publishes'],
      fixedLabel: 'the game stays',
      storyLabel: 'the content changes',
      engines: [
        { game: 'The Case File', rule: 'Connect two clues' },
        { game: 'Bee Kingdom', rule: 'Red flag, or safe?' },
        { game: 'Time Machine', rule: 'Stop in time' },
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
        'And the teacher? We generate lessons. Write a topic and an age, no technical skills needed, and AI writes the content. It works because our games are generic: each trains an action, not a topic. Look: the same four games, completely different content. And the teacher always reviews it first.',
    },
    phone: {
      seconds: 23,
      audience: 'students',
      title: 'Inside the Case File',
      hintLabel: 'Hint',
      linkLabel: 'Linked!',
      cases: [
        {
          unit: 'The Too-Nice Stranger',
          a: { app: 'Pixo', text: 'Danny sent you a gift!' },
          b: { app: 'Messages', text: 'After I gave you a gift, I thought you trusted me.' },
          hint: 'This clue links to something in Messages',
          answer: 'The gift was meant to create pressure',
        },
        {
          unit: 'Words That Hurt',
          a: { app: 'Messages', text: 'If you tell the teacher it will only get worse' },
          b: { app: 'Notes', text: 'I left two groups.' },
          hint: 'This clue links to something in Notes',
          answer: 'The threat was meant to silence Omer',
        },
        {
          unit: 'What I Share',
          a: { app: 'Instagram', text: 'A story with the street name' },
          b: { app: 'Gallery', text: 'The building entrance, with its number' },
          hint: 'This clue links to something in Gallery',
          answer: 'Two small details make a full address',
        },
        {
          unit: 'The Feed and Me',
          a: { app: 'Notes', text: 'I checked how many likes my post got 14 times today' },
          b: { app: 'Gallery', text: 'A screenshot of a deleted post' },
          hint: 'This clue links to something in Gallery',
          answer: "Likes don't decide what you're worth",
        },
      ],
      player: {
        name: 'What the student does',
        steps: [
          'Opens apps and collects clues',
          'Links two clues on the board',
          'Picks the right explanation',
          'Three links solve the case',
        ],
      },
      system: {
        name: 'What the system does',
        steps: [
          'Gets items and links from the lesson',
          'Builds a whole phone from them',
          'Works out hints from the links',
        ],
      },
      punch: 'New lesson = new items and links. Same game.',
      speech:
        "Inside the Case File, the student opens apps, collects clues, links two and picks the explanation. Stuck? The hint says where to look, not the answer. And the system? The game doesn't know the story. It gets a list of items and links, and builds the phone, the checks and the hints. So any new lesson fits.",
    },
    stack: {
      seconds: 22,
      title: 'The AI works. The algorithm decides.',
      flows: [
        {
          name: 'Lesson generator',
          steps: ['Topic, age', 'AI draft', 'Structure', 'Policy', 'Moderation', 'Teacher OK'],
          ai: 1,
          note: 'Failed? Back to the AI with a list of problems, up to 3 attempts',
        },
        {
          name: "QueenB's chat",
          steps: ['Message', 'Safety filter', 'Ready answer?', 'Game context', 'AI reply', 'Reply check'],
          ai: 4,
          note: 'Sensitive? A fixed reply that refers to an adult, with no AI',
        },
      ],
      items: [
        { tech: 'three.js', why: 'a 3D world' },
        { tech: 'PixiJS', why: 'smooth animation' },
        { tech: 'Canvas 2D', why: 'a moving swarm' },
        { tech: 'Supabase', why: 'data and sign-in' },
      ],
      speech:
        'The real technology is the algorithms around the AI. Every draft passes structure, policy and moderation. If it fails, it goes back with a list of problems, up to three attempts. In the chat, the safety filter comes before the AI, and a ready answer means no AI call at all.',
    },
    unique: {
      seconds: 14,
      title: 'What makes us unique?',
      cells: [
        { icon: 'spark', name: 'Lessons on demand', text: 'new topic, new lesson' },
        { icon: 'target', name: 'Training action', text: 'spot, stop, help' },
        { icon: 'people', name: 'Teacher decides', text: 'AI suggests, they approve' },
      ],
      gap: "Parents and teachers didn't grow up in this age",
      punch: 'We help them know what to focus on and how to spot it',
      speech:
        "Parents and teachers didn't grow up in this age. They don't always know what to focus on, or how to teach children to spot danger. BeeSafe gives them that, for any topic that comes up.",
    },
    features: {
      seconds: 6,
      title: 'And all the details around it',
      big: [
        { icon: 'globe', name: 'Multilingual support' },
        { icon: 'mic', name: 'Voice recognition' },
        { icon: 'speech', name: 'Personal wording' },
        { icon: 'moon', name: 'Display modes' },
        { icon: 'feather', name: 'Accessibility' },
      ],
      small: [
        { icon: 'flame', name: 'Daily streak' },
        { icon: 'cup', name: 'Personal certificate' },
        { icon: 'bulb', name: 'Hints' },
        { icon: 'hanger', name: 'Outfits' },
        { icon: 'tag', name: 'Name your bee' },
        { icon: 'sound', name: 'Sounds' },
        { icon: 'devices', name: 'Computer and phone' },
      ],
      speech:
        'Around it: multilingual support, voice recognition, personal wording, display modes, accessibility and more.',
    },
    next: {
      seconds: 7,
      title: 'Where we fly next',
      steps: [
        { name: 'Ministry of Education', text: 'a direct interface' },
        { name: 'QueenB app', text: 'ongoing support' },
        { name: 'Game library', text: 'generic, to choose from' },
      ],
      speech:
        "Next: a direct interface to the Ministry of Education, a QueenB app, and a library of games. Let's watch.",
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
      scan: 'Scan and try it yourself',
      qrAlt: 'QR code to the BeeSafe site',
      login: {
        teacher: 'Teacher sign-in',
        student: 'Student sign-in',
        id: 'ID number',
        password: 'Password',
      },
      speech:
        "Thank you! Scan the code and try it yourself, as a teacher or a student. We'd love your questions.",
    },
  },
};
