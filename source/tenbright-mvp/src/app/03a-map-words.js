  // ---------- the map's words by place and grade: the owner's script edits (Dec 24, 2026; docs/content-audit/script-edits-2026-12-24.md) ----------
  // tag: the chip under the name; l: the lines (the tile shows the first, the card all of them, and Pip reads them); b: a list.
  // A grade without words of its own uses `all`. Every line must be true of what that place teaches in that grade.
  // Kept out: racing a clock, speed, "champion / master / smart" labels (hard rule 5) and one place with two names.
  const MAP_WORDS = {
    meadows: {
      all: { tag: 'Number Mountain', l: ['Climb, count, and discover how numbers are built!'] },
      1: { tag: 'Learn About Numbers', l: ['Count, build, and read numbers!'] },
      3: { tag: 'Let’s Build Big Numbers!', l: ['Learn how to read, write, and round numbers.', 'Discover how hundreds, tens, and ones work together to make bigger numbers!'], b: ['Ones are single things.', 'Tens are groups of 10.', 'Hundreds are groups of 100.'] }
    },
    river: {
      all: { tag: 'Number Adventure', l: ['Add numbers together and take some away!'] },
      1: { tag: 'Adding and Taking Away', l: ['Learn how to put numbers together and take some away!'] },
      3: { tag: 'Let’s Make Numbers Work Together!', l: ['Learn how to add numbers together and take numbers away.', 'Solve math problems with numbers, pictures, and everyday examples!'] },
      4: { tag: 'Add It Up and Take It Away!', l: ['Discover how numbers work together!', 'Add numbers to find the total.', 'Subtract numbers to see what is left.', 'Learn fun ways to solve bigger math problems!', 'Let’s make every number count!'] },
      5: { tag: 'Add It Up and Take It Away!', l: ['Discover how numbers join together and split apart!', 'Add numbers to find how many you have.', 'Subtract numbers to see how many are left.', 'Ready to make numbers work together?'] }
    },
    orchard: {
      all: { tag: 'Groups and Sharing Adventure', l: ['Make equal groups and share them fairly!'] },
      1: { tag: 'Multiplication and Division', l: ['Learn to make equal groups and share things fairly!'] },
      2: { tag: 'Multiplication and Division', l: ['Learn how to make equal groups, count groups, and share things fairly!'] },
      3: { tag: 'Let’s Explore Groups of Numbers!', l: ['Learn how to multiply and divide using equal groups.', 'Multiplication helps us add equal groups.', 'Division helps us share things fairly!'] },
      4: { tag: 'Multiply, Divide, and Reach New Heights!', l: ['Discover how multiplication and division work!', 'Learn to make equal groups, share things fairly, and solve number puzzles.', 'Ready to climb the mountain?', 'Let’s make math an adventure!'] }
    },
    falls: {
      all: { l: ['See how one whole can be shared into equal parts!'] },
      1: { tag: 'Learning About Fractions', l: ['Discover how one whole can be split into equal parts!'] },
      3: { tag: 'Let’s Explore Fractions!', l: ['Discover how one whole can be split into equal parts!', 'Learn about halves, thirds, and fourths.', 'See how smaller pieces can come together to make a whole!'] },
      4: { tag: 'Discover the Magic of Fractions!', l: ['Learn how to split a whole into equal parts!', 'Explore halves, thirds, fourths, and more.', 'Discover how fractions help us share things fairly.', 'Can you spot fractions all around you?', 'Let’s explore the world of fractions!'] }
    },
    docks: {
      all: { l: ['Discover what happens when numbers have a decimal point!'] },
      1: { tag: 'Learning About Decimals', l: ['Discover how numbers can have a decimal point!'] },
      4: { tag: 'Set Sail into the World of Decimals!', l: ['Discover numbers with decimal points!', 'Learn what tenths and hundredths mean.', 'Learn how to read decimals and how to compare them.', 'Ready to sail through the sea of decimals?', 'Let’s make every decimal count!'] }
    },
    shapes: {
      1: { tag: 'Learning About Shapes', l: ['Explore shapes, sides, and corners with Zuri!'] },
      3: { tag: 'Let’s Explore Shapes with Zuri!', l: ['Join Zuri on a space adventure!', 'Discover different shapes, and learn about their sides and corners.'] },
      4: { tag: 'Blast Off into the World of Shapes!', l: ['Explore amazing shapes, discover different angles, and learn how lines work.', 'Join Zuri as you uncover the secrets of geometry!', 'Can you spot shapes hiding all around you?', 'Ready for a shape-tastic adventure?', 'Let’s blast off!'] }
    },
    workshop: {
      all: { l: ['Measure things, find their size, and explore shapes with Zuri!'] },
      1: { tag: 'Learning to Measure', l: ['Measure how long, tall, and wide things are.', 'Explore with Zuri!'] },
      3: { tag: 'Let’s Measure the World with Zuri!', l: ['Join Zuri and discover how to measure things around you!'], b: ['Length: How long or tall is something?', 'Perimeter: How far is it around a shape?', 'Area: How much space is inside a shape?'] },
      4: { tag: 'Measure It, Build It, and Explore!', l: ['Join Zuri and discover how to measure the world around you!', 'Measure how long things are, how heavy they are, and how much time they take.', 'Learn how to change big units into small units.', 'Let’s get measuring!'] }
    },
    clock: {
      all: { l: ['Learn to tell time and find out how long things take!'] },
      1: { tag: 'Learning to Tell Time', l: ['Learn to read clocks and tell the time!'] },
      2: { tag: 'Time and Clock Skills', l: ['Learn to tell time!', 'Can you read the clock?'], b: ['Read clocks and tell time.', 'Learn about hours and minutes.', 'Discover how to plan your day.'] },
      3: { tag: 'Climb the Tower of Time!', l: ['Learn to read clocks and tell time.', 'Discover how many minutes or hours have passed.', 'See how time helps us plan our day!', 'Ready to climb? Let’s go!'] },
      4: { tag: 'Unlock the Secrets of Time!', l: ['Learn to read clocks, tell time, and find how much time has passed.', 'Discover how minutes and hours help us plan our day!'] }
    },
    village: {
      all: { l: ['Find missing numbers, spot patterns, and solve fun puzzles with Pip!'] },
      1: { l: ['Find the missing number, discover patterns, and solve fun puzzles with Pip!'] },
      2: { l: ['Become a number detective!', 'Find missing numbers, discover patterns, and solve Pip’s tricky puzzles.', 'Can you solve the mystery?'], b: ['Find the missing number.', 'Discover what number comes next.', 'Spot patterns in numbers.', 'Solve fun number riddles with Pip.', 'Use clues to crack secret number puzzles.'] },
      3: { tag: 'Find the Missing Number!', l: ['Become a number detective!', 'Find missing numbers, discover fun patterns, and solve tricky puzzles with Pip.', 'Can you crack the code and solve the mystery?', 'Put on your thinking cap.', 'The clues are waiting!'] }
    },
    market: {
      all: { l: ['Count your coins, shop for fun things, and learn how to give change!'] },
      1: { l: ['Learn how to count coins, make change, and understand prices!'] },
      2: { tag: 'Let’s Become Money Explorers!', l: ['Learn how to count coins and solve money stories.', 'Discover how to use money when buying things!'] },
      3: { tag: 'Let’s Go on a Money Adventure!', l: ['Look at prices and figure out how much money you need to buy something.', 'Discover how a shop earns money.', 'Can you become a careful shopper?', 'Ready? Let’s make every penny count!'] },
      4: { tag: 'Become a Money Explorer!', l: ['Learn how to use money!', 'Count dollars and cents, and figure out the right change.', 'Save for a goal, and discover how businesses earn money.', 'Ready to go on a money adventure?', 'Let’s make every dollar count!'] }
    },
    bridge: {
      all: { tag: 'Math Mystery Bridge', l: ['Read a story, think it through, and solve the puzzle!'] },
      1: { tag: 'Problem Solving Skills', l: ['Turn everyday stories into math problems.', 'Learn how to understand the problem.', 'Choose to add or take away, and find the answer!'] },
      2: { tag: 'Let’s Solve the Story!', l: ['Read fun little stories, find the math clues, and use numbers to solve problems.', 'Turn everyday situations into math adventures!'] },
      3: { tag: 'Become a Math Detective!', l: ['Read fun stories, search for clues, and use math to solve everyday problems!', 'Think carefully, choose the right numbers, and figure out the answer.', 'Can you solve the mystery?', 'Let’s find out!'] },
      4: { tag: 'Become a Math Detective!', l: ['Read exciting stories, look for clues, and use math to solve everyday problems!', 'Can you find the clues and solve the mystery?'] },
      5: { tag: 'Turn Stories into Math!', l: ['Read fun stories, find the clues, and use math to solve everyday problems!', 'Can you figure out the answer?', 'Put your thinking skills to work!'] }
    },
    adventures: { all: { tag: 'Saving, Spending, and Running a Business', l: ['Sell pretend lemonade, earn pretend money, and save for something you want!'] } },
    island: { all: { tag: 'Build and Create', l: ['Build your own island with Zuri and Pip!'] } },
    lab: { all: { tag: 'Build with Math', l: ['Use math to build bridges, houses, gardens, and lemonade stands!'] } },
    games: { all: { tag: 'Think, Solve, and Play!', l: ['Play fun math games and solve puzzles with Pip and Zuri!'] } },
    line: { all: { tag: 'Understanding Numbers', l: ['Find where numbers belong on the number line!'] } }
  };
  const destWords = (id, fg) => { const w = MAP_WORDS[id] || {}, x = w[fg] || w.all || {}, d = DEST[id]; return { tag: x.tag || d.subject, l: x.l || [d.desc], b: x.b || [] }; };
  const destEnd = (t) => (/[.!?]$/.test(t) ? t : t + '.');
  const destSay = (id, fg) => { const w = destWords(id, fg); return [destName(id), w.tag].concat(w.l, w.b).map(destEnd).join(' '); };
  // every different thing Pip can read on the map, for the recordings
  const destSayAll = () => [...new Set([].concat(...Object.keys(DEST).map((id) => ['all', 1, 2, 3, 4, 5].map((g) => destSay(id, g)))))];

  // ---------- Pip's idea: what it is, a line or two, and a tip (the skill's own hack, or the owner's words for making a ten) ----------
  const PIP_IDEA = {
    learn: { name: 'Discover a new math trick!', any: ['Ready to learn something new?'], ten: ['Ready to learn something new?', 'Let’s explore a fun way to add 2-digit numbers!', 'Learn how to make a group of 10 first.', 'This trick can make adding easier!'], tip: 'Find numbers that make 10. Add the leftover numbers next.' },
    practice: { name: 'Keep practicing!', any: ['The more you practice, the easier it becomes!', 'Don’t give up! Try a new way.'], ten: ['Keep practicing adding 2-digit numbers by making a group of 10 first.', 'The more you practice, the easier adding becomes!'], tip: 'Don’t give up! Try a new way, and make a ten.' },
    check: { name: 'Light up your learning!', any: ['Ready to light up another lantern?'], ten: ['Ready to light up another lantern?', 'Practice adding 2-digit numbers by making a group of 10 first.', 'Each problem you solve helps you learn this math trick!'], tip: 'Make a ten, add the rest, and watch your lantern shine!' },
    remediate: { name: 'Look closer at the clues!', any: ['Let’s become number detectives!', 'Look closely at every clue.'], ten: ['Let’s become number detectives!', 'Learn how to add 2-digit numbers by making a group of 10 first.', 'Look for the numbers that can team up to make adding easier!'], tip: 'Find the numbers that make 10. Then add the rest!' },
    review: { name: 'Mix it up!', any: ['Let’s mix up what you know!'], ten: ['Let’s make adding easier!', 'Learn how to add 2-digit numbers by making a group of 10 first.'], tip: 'Make a ten, then add what is left. You’ve got this!' }
  };
  const ideaWords = (na) => { const p = PIP_IDEA[na.kind], ten = na.skill === 'AS05'; return { name: p.name, l: ten ? p.ten : p.any, tip: ten ? p.tip : (C[na.skill] || {}).strategy || '' }; };
  function ideaNote(na) {
    const w = ideaWords(na);
    return `<div class="idea-note"><div><p class="idea-skill">${esc(E.SKILLS[na.skill].name)}</p><p>${w.l.map((x) => `<span>${x}</span>`).join(' ')}</p>${w.tip ? `<p><b>Pip’s tip:</b> <span>${escM(w.tip)}</span></p>` : ''}</div><button class="kbtn icon" data-act="say" data-text="${esc(w.l.concat(w.tip || []).join(' '))}" aria-label="Listen to Pip’s idea">${icoSpeaker}</button></div>`;
  }
  const PIP_HELLO = 'Hi there, Explorer! I’m so happy you’re here! Get ready to have fun, discover new things, and learn something amazing. Your next adventure starts now!';
