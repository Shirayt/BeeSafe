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
      seconds: 22,
      title: 'One platform, two solutions',
      sides: [
        {
          audience: 'students',
          points: ['They learn by playing', 'They earn points and rewards', 'They practice, not just listen'],
        },
        {
          audience: 'teachers',
          points: ['Choose a topic, AI writes it', 'A new lesson for any topic', 'Just review and publish'],
        },
      ],
      speech:
        "BeeSafe solves both problems. Students come because their school asks them to, but they stay because it's fun. They learn by playing, earn points, and practice instead of just listening. Teachers choose a topic, AI writes the lesson, and all they have to do is review it and share it with their class.",
    },
    games: {
      seconds: 21,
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
      seconds: 27,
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
      cards: [
        {
          icon: 'pin',
          name: 'Knows where you are',
        },
        {
          icon: 'bulb',
          name: 'Hints, not answers',
        },
        {
          icon: 'shield',
          name: 'Respects privacy',
        },
        {
          icon: 'people',
          name: 'Knows when to get help',
        },
      ],
      teacher: {
        badge: 'Coming soon',
        name: 'Class insights for teachers',
      },
      status: 'The AI chat will open to students once its safety is approved',
      speech:
        "QueenB is with students all the way. She knows where they are in the game and gives them a hint, never the answer. Chats aren't saved, and if something serious comes up, she sends them to a trusted adult. Students can name her and unlock new looks. The AI chat will open once its safety is approved. And soon, teachers will get class insights, without any names.",
    },
    generic: {
      seconds: 24,
      audience: 'teachers',
      title: 'Same games. Any topic.',
      steps: ['Topic', 'AI', 'Teacher review'],
      engines: [
        {
          game: 'The Case File',
        },
        {
          game: 'Bee Kingdom',
        },
        {
          game: 'Time Machine',
        },
        {
          game: 'Helping Swarm',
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
      seconds: 28,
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
      ],
      player: {
        name: 'The student',
        steps: ['Collect', 'Connect', 'Explain'],
      },
      system: {
        name: 'The system',
        steps: ['Load', 'Build', 'Hint'],
      },
      speech:
        "Let's take a closer look at the Case File. Students explore a phone, collect clues, connect two of them and explain the connection. If they get stuck, a hint tells them where to look. Behind the scenes, the game knows nothing about the story. It loads a list of clues and connections, builds the phone from it, and creates the hints. That's why any new lesson fits right in.",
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
        },
        {
          name: 'QueenB’s chat',
          steps: ['Message', 'Safety check', 'Ready-made answer?', 'Game context', 'AI reply', 'Reply check'],
          ai: 4,
        },
      ],
      items: ['three.js', 'PixiJS', 'Canvas 2D', 'Supabase'],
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
