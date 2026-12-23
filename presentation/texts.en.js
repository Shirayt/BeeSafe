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
  audience: {
    students: 'For students',
    teachers: 'For teachers',
  },
  slides: {
    opening: {
      seconds: 10,
      name: 'BeeSafe',
      tagline: 'Online safety through play',
      event: 'BeSafe Hackathon by QueenB · AppsFlyer',
      team: ['Adi', 'Dima', 'Doaa', 'Malka', 'Shira'],
      mentorLabel: 'Our mentor',
      mentor: 'Sapir',
      speech:
        "Hi, we're Adi, Dima, Doaa, Malka and Shira, with our mentor, Sapir. We built BeeSafe, a game that teaches children to stay safe online.",
    },
    problem: {
      seconds: 13,
      audience: 'students',
      title: '“Another online safety talk?”',
      board: ['Online Safety', 'Lesson 14, page 32'],
      points: ['Boring', 'No effort', 'No real learning'],
      speech:
        "Let's start with the students. For most of them, online safety is just another lecture. It's boring, so they tune out, and very little of it stays with them.",
    },
    teacher: {
      seconds: 14,
      audience: 'teachers',
      title: 'It’s not easy for teachers either',
      cards: [
        {
          icon: 'wrench',
          name: 'Engaging lessons are hard to create',
        },
        {
          icon: 'lock',
          name: 'Existing lessons don’t always fit',
        },
        {
          icon: 'clock',
          name: 'Adapting them takes too long',
        },
      ],
      speech:
        "It's not easy for teachers either. Creating an engaging digital lesson is hard. Existing ones come with fixed content that may not suit the class, and adapting them takes too long.",
    },
    product: {
      seconds: 15,
      title: 'One platform, two solutions',
      sides: [
        {
          audience: 'students',
          rows: [
            ['Boring?', 'They learn by playing'],
            ['No effort?', 'They earn points and rewards'],
            ['No real learning?', 'They practice, not just listen'],
          ],
        },
        {
          audience: 'teachers',
          rows: [
            ['Hard to create?', 'Choose a topic, AI writes it'],
            ['Doesn’t fit?', 'A new lesson for any topic'],
            ['No time?', 'Just review and publish'],
          ],
        },
      ],
      speech:
        'BeeSafe solves both problems. Students learn by playing, so they practice instead of just listening. Teachers choose a topic, get a complete lesson, review it, and share it with their class.',
    },
    why: {
      seconds: 14,
      title: 'They come because they have to. They stay because it’s fun.',
      sides: [
        {
          name: 'They have to',
          points: ['It’s part of school', 'The whole class takes part', 'A teacher guides them'],
        },
        {
          name: 'They want to',
          points: ['An experience, not a lecture', 'Made for a digital generation', 'Safe to make mistakes'],
        },
      ],
      punch: 'Serious content, in a form children enjoy',
      speech:
        "Children come to BeeSafe because their school asks them to, so we reach the whole class. But they stay because it's fun. It's an experience, not a lecture, and it speaks the language of their digital world.",
    },
    games: {
      seconds: 18,
      audience: 'students',
      title: 'Four games, four skills',
      games: [
        {
          name: 'The Case File',
          skill: 'Understand the topic',
        },
        {
          name: 'Bee Kingdom',
          skill: 'Spot the warning signs',
        },
        {
          name: 'Time Machine',
          skill: 'React in real time',
        },
        {
          name: 'Helping Swarm',
          skill: 'Support a friend',
        },
      ],
      speech:
        'How does it work? Every unit has four games, and each builds a different skill. In the Case File, they understand the topic. In Bee Kingdom, they spot the warning signs. In the Time Machine, they react in real time. And in Helping Swarm, they support a friend.',
      punch: 'Skills that stay with them after the game',
    },
    buddy: {
      seconds: 25,
      audience: 'students',
      title: 'Meet QueenB, your personal guide',
      names: ['QueenB', 'Honey', 'Zuzu'],
      nameHint: 'Choose her name',
      skins: [
        {
          color: '#FFD23F',
        },
        {
          color: '#FF7F6E',
          xp: 40,
        },
        {
          color: '#C6EB5A',
          xp: 80,
        },
        {
          color: '#D96BC6',
          xp: 120,
        },
      ],
      skinHint: 'Earn points to unlock new looks',
      cards: [
        {
          icon: 'pin',
          name: 'Knows where you are',
          text: 'and gives hints that fit',
        },
        {
          icon: 'bulb',
          name: 'Hints, not answers',
          text: 'so students think for themselves',
        },
        {
          icon: 'shield',
          name: 'Respects privacy',
          text: 'chats are never saved',
        },
        {
          icon: 'people',
          name: 'Knows when to get help',
          text: 'and points to a trusted adult',
        },
      ],
      teacher: {
        badge: 'Coming soon',
        name: 'Class insights for teachers',
        text: 'What to discuss in class, without naming any student',
      },
      status: 'The AI chat will open to students once its safety is approved',
      speech:
        "QueenB is with students all the way. She knows where they are in the game and gives them a hint, never the answer. Chats aren't saved, and if something serious comes up, she sends them to a trusted adult. The AI chat will open once its safety is approved. And soon, teachers will get class insights, without any names.",
    },
    generic: {
      seconds: 24,
      audience: 'teachers',
      title: 'Same games. Any topic.',
      steps: ['Teacher picks a topic and age', 'AI writes the lesson', 'Teacher reviews and publishes'],
      engines: [
        {
          game: 'The Case File',
          rule: 'Connect two clues',
        },
        {
          game: 'Bee Kingdom',
          rule: 'Red flag or safe?',
        },
        {
          game: 'Time Machine',
          rule: 'Stop at the right moment',
        },
        {
          game: 'Helping Swarm',
          rule: 'Collect what helps',
        },
      ],
      units: [
        {
          name: 'The Too-Nice Stranger',
          stories: [
            "Noa's phone",
            'Let’s keep it a secret between us, OK?',
            'Which school do you go to?',
            'Listen without judging',
          ],
        },
        {
          name: 'Words That Hurt',
          stories: [
            'What happened to Omer?',
            'Haha, did you see his haircut?',
            'If you tell on us, you’re next',
            'Sit with him at recess',
          ],
        },
        {
          name: 'What I Share',
          stories: [
            'What do Gil’s posts give away?',
            'Allow location access all the time?',
            'Great view! What street is that?',
            'Show her how to turn off location',
          ],
        },
        {
          name: 'My Feed and Me',
          stories: [
            'Why does Noy feel she’s not good enough?',
            'One more video? (It’s been 90 minutes)',
            'Only 6 likes? Haha',
            'Suggest a screen-free day',
          ],
        },
      ],
      speech:
        "Now, the teacher's side. A teacher picks a topic and an age group, and AI writes the whole lesson. This works because each game teaches an action, not a topic. Look what happens when I switch lessons: the same four games, with completely different content. And nothing reaches students until the teacher has reviewed it.",
    },
    phone: {
      seconds: 26,
      audience: 'students',
      title: 'A closer look: The Case File',
      hintLabel: 'Hint',
      linkLabel: 'Match!',
      cases: [
        {
          unit: 'The Too-Nice Stranger',
          a: {
            app: 'Pixo',
            text: 'Danny sent you a gift!',
          },
          b: {
            app: 'Messages',
            text: 'After I gave you a gift, I thought you trusted me.',
          },
          hint: 'Look for a match in Messages',
          answer: 'The gift was a way to pressure her',
        },
        {
          unit: 'Words That Hurt',
          a: {
            app: 'Messages',
            text: 'If you tell the teacher, it will only get worse',
          },
          b: {
            app: 'Notes',
            text: 'I left two groups.',
          },
          hint: 'Look for a match in Notes',
          answer: 'The threat was meant to keep Omer quiet',
        },
        {
          unit: 'What I Share',
          a: {
            app: 'Instagram',
            text: 'A story that shows the street name',
          },
          b: {
            app: 'Gallery',
            text: 'A photo of the front door, with the building number',
          },
          hint: 'Look for a match in Gallery',
          answer: 'Two small details reveal a full address',
        },
        {
          unit: 'My Feed and Me',
          a: {
            app: 'Notes',
            text: 'I checked my likes 14 times today',
          },
          b: {
            app: 'Gallery',
            text: 'A screenshot of a post she deleted',
          },
          hint: 'Look for a match in Gallery',
          answer: 'Likes don’t measure your worth',
        },
      ],
      player: {
        name: 'What the student does',
        steps: [
          'Explores the phone and collects clues',
          'Connects two clues',
          'Chooses the right explanation',
          'Solves the case with three matches',
        ],
      },
      system: {
        name: 'What the system does',
        steps: [
          'Loads the clues and connections of any lesson',
          'Builds the phone around them',
          'Creates hints from the connections',
        ],
      },
      speech:
        "Let's take a closer look at the Case File. Students explore a phone, connect two clues and choose the right explanation. If they get stuck, a hint tells them where to look. Behind the scenes, the game knows nothing about the story. It loads a list of clues and connections, and uses it to build the phone and the hints. That's why any new lesson fits right in.",
    },
    stack: {
      seconds: 24,
      title: 'AI writes. Our algorithms decide.',
      flows: [
        {
          name: 'Lesson generator',
          steps: [
            'Topic and age',
            'AI draft',
            'Structure check',
            'Policy check',
            'Content check',
            'Teacher review',
          ],
          ai: 1,
          note: 'If a check fails, the AI gets a list of what to fix, for up to 3 attempts',
        },
        {
          name: 'QueenB’s chat',
          steps: ['Message', 'Safety check', 'Ready-made answer?', 'Game context', 'AI reply', 'Reply check'],
          ai: 4,
          note: 'Sensitive messages skip the AI and get a fixed, safe reply',
        },
      ],
      items: [
        {
          tech: 'three.js',
          why: '3D world',
        },
        {
          tech: 'PixiJS',
          why: 'Smooth 2D animation',
        },
        {
          tech: 'Canvas 2D',
          why: 'Swarm game',
        },
        {
          tech: 'Supabase',
          why: 'Database and sign-in',
        },
      ],
      speech:
        'The heart of our technology is the logic around the AI. Every AI draft goes through three checks: structure, policy and content. If one fails, the AI gets a list of what to fix, for up to three attempts. In the chat, a safety check comes first, so sensitive messages never reach the AI.',
    },
    unique: {
      seconds: 14,
      title: 'What makes us different?',
      cells: [
        {
          icon: 'spark',
          name: 'A new lesson whenever you need it',
        },
        {
          icon: 'target',
          name: 'Real practice, not just theory',
        },
        {
          icon: 'people',
          name: 'Teachers stay in control',
        },
      ],
      gap: 'Parents and teachers didn’t grow up in this digital world',
      punch: 'We show them what matters and what to look for',
      speech:
        "What makes us different? Parents and teachers didn't grow up in this digital world, so it's hard for them to know what to focus on. BeeSafe gives them a clear place to start.",
    },
    features: {
      seconds: 6,
      title: 'Designed for everyone',
      big: [
        {
          icon: 'globe',
          name: 'Multiple languages',
        },
        {
          icon: 'mic',
          name: 'Voice recognition',
        },
        {
          icon: 'speech',
          name: 'Personalized text',
        },
        {
          icon: 'moon',
          name: 'Light and dark mode',
        },
        {
          icon: 'feather',
          name: 'Accessibility',
        },
      ],
      small: [
        {
          icon: 'flame',
          name: 'Daily streak',
        },
        {
          icon: 'cup',
          name: 'Personal certificate',
        },
        {
          icon: 'bulb',
          name: 'Hints',
        },
        {
          icon: 'hanger',
          name: 'Outfits',
        },
        {
          icon: 'tag',
          name: 'Name your bee',
        },
        {
          icon: 'sound',
          name: 'Sound effects',
        },
        {
          icon: 'devices',
          name: 'Computer and phone',
        },
      ],
      speech: 'We designed it for everyone, with multiple languages, voice recognition and accessibility.',
    },
    next: {
      seconds: 7,
      title: 'What’s next?',
      steps: [
        {
          name: 'Ministry of Education',
          text: 'Direct integration',
        },
        {
          name: 'QueenB app',
          text: 'Ongoing support',
        },
        {
          name: 'Game library',
          text: 'More games to choose from',
        },
      ],
      speech:
        "What's next? The Ministry of Education, a QueenB app, and a game library. Now, let's see BeeSafe in action.",
    },
    video: {
      seconds: 90,
      title: 'BeeSafe in action',
      placeholder: 'Demo video',
      placeholderNote: 'presentation/demo.mp4',
      speech: 'The video starts on its own. No talking here. When it ends, press the right arrow.',
    },
    closing: {
      seconds: 0,
      title: 'Thank you!',
      line: 'Practice today. Be ready tomorrow.',
      questions: 'Any questions?',
      scan: 'Scan to try it yourself',
      qrAlt: 'QR code to the BeeSafe site',
      login: {
        teacher: 'Teacher login',
        student: 'Student login',
        id: 'ID number',
        password: 'Password',
      },
      speech:
        "Thank you! Scan the code to try BeeSafe yourself, as a teacher or as a student. We'd be happy to answer your questions.",
    },
  },
};
