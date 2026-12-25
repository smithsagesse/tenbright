/* Tenbright math engine, MVP slice v0.1
 * The single source of math truth: every item, answer, worked step and
 * predicted wrong answer is computed here. No language model is involved.
 * Works in the browser (window.TBEngine) and in Node (module.exports).
 */
(function (root) {
  'use strict';
  // the shape catalog (src/shapes.js): names, sides, faces, edges and corners come from one place
  const SH = typeof module !== 'undefined' && module.exports ? require('./shapes.js') : root.TBShapes;

  // ---------- seeded random ----------
  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    const next = () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
    return {
      next,
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)]
    };
  }

  const digits = (n, places) => {
    const out = [];
    for (let i = 0; i < places; i++) { out.unshift(n % 10); n = Math.floor(n / 10); }
    return out; // most significant first
  };

  // ---------- misconception library (Phase 2, section 2, plus MVP additions) ----------
  const MISCONCEPTIONS = {
    M01: { name: 'Smaller-from-larger', parent: 'Takes the smaller digit from the larger one in each column instead of regrouping.', clue: 'A clue! Look at the ones. Is the top number big enough? If not, break a ten.' },
    M02: { name: 'Regroups but keeps the ten', parent: 'Breaks a ten into ones but forgets that one fewer ten is left.', clue: 'A clue! You broke one ten into ones. So there is 1 fewer ten now. How many tens are left?' },
    M04: { name: 'Zero minus a number', parent: 'Writes the bottom digit when the top digit is zero, instead of regrouping across the zero.', clue: 'A clue! We cannot take a number away from 0. Break one from the next place. Is that place 0 too? Break 100 into tens first.' },
    M05: { name: 'No column limit', parent: 'Writes a two-digit column sum in one place instead of making a ten.', clue: 'A clue! One place can hold only 9. Trade 10 of them for 1 in the next place.' },
    M06: { name: 'Lost the new ten', parent: 'Makes a ten from the ones but forgets to add it to the tens.', clue: 'A clue! You made a new ten from the ones. Add it to the tens too.' },
    M07: { name: 'Face value', parent: 'Reads a digit as its face value instead of its place value (the 7 in 372 as 7, not 70).', clue: 'A clue! Look at the place the digit is in. The place tells what it is worth.' },
    M08: { name: 'Dropped placeholder zero', parent: 'Leaves out a zero that holds an empty place (writes 35 for 305).', clue: 'A clue! Is any place empty? Write a 0 to hold its spot.' },
    M09: { name: 'Labels stuck together', parent: 'Writes place-value parts side by side (3 hundreds 4 tens 2 ones as 300402) instead of combining them.', clue: 'A clue! Write one digit for each place. Then read it as one number.' },
    M11: { name: 'Rounds by cutting off', parent: 'Rounds by dropping the last digit instead of choosing the closer ten or hundred.', clue: 'A clue! Find the closer number that ends in 0 or 00. Which one is closer on the number line?' },
    M12: { name: 'Counts the starting number', parent: 'Counts the starting number when counting on, so the answer comes out one short.', clue: 'A clue! Start counting on the next number.' },
    M13: { name: 'Wrong order in subtraction', parent: 'Subtracts in the wrong direction in a word problem.', clue: 'A clue! Which amount is bigger? Start there.' },
    M14: { name: 'Keyword trap', parent: 'Picks the operation from a word like "more" instead of from the story.', clue: 'A clue! Draw the story first. Is a part missing, or the whole?' },
    M15: { name: 'Times as plus', parent: 'Adds the two numbers instead of multiplying (4 × 3 = 7).', clue: 'A clue! Times means equal groups. Count every group.' },
    M16: { name: 'Zero and one rules mixed up', parent: 'Treats × 0 as keeping the number, or × 1 as making 1.', clue: 'A clue! Groups with nothing in them make how many?' },
    M18: { name: 'Neighbor fact', parent: 'Gives the answer to a nearby fact, one group short or one group extra.', clue: 'A clue! Count the groups again. Start from a fact you know.' },
    MC1: { name: 'Complement from 10 in every place', parent: 'Takes every digit from 10 when subtracting from 100, so the tens come out one too big.', clue: 'A clue! Take each digit from 9. Only the last digit comes from 10.' },
    MN1: { name: 'Ticks counted as ones', parent: 'Counts each tick on a number line as 1 even when the ticks jump by 10.', clue: 'A clue! How much is each jump on this line?' },
    MN3: { name: 'Forgot to take one group away', parent: 'Uses × 10 for × 9 but forgets to subtract one group.', clue: 'A clue! 9 groups is 10 groups take away one group.' },
    MN4: { name: 'Subtracts to find a missing factor', parent: 'Subtracts or adds to find a missing factor instead of thinking about equal groups.', clue: 'A clue! How many groups of that number make the total?' },
    MN5: { name: 'Lost the zero', parent: 'Multiplies by a multiple of ten but drops the zero (4 × 60 = 24).', clue: 'A clue! The answer is a number of tens. A number of tens ends in 0.' },
    MN6: { name: 'Stopped after one step', parent: 'Does the first step of a two-step problem and stops.', clue: 'A clue! The story has two parts. Did you do both?' },
    // Grade 1
    MP1: { name: 'Adds in a missing-part problem', parent: 'Adds the numbers shown instead of finding the missing part (7 + ? = 10 answered 17).', clue: 'A clue! The total is already there. Which part is missing?' },
    ME1: { name: 'Equals means "the answer is"', parent: 'Reads = as "write the answer next" instead of "is the same amount as" (6 + 2 = 5 + ? answered 8).', clue: 'A clue! = means both sides are the same amount.' },
    M1T: { name: 'Changed the ones, not the tens', parent: 'Changes the ones digit when adding or taking away tens (34 + 10 answered 35).', clue: 'A clue! 10 is one ten. Which digit counts the tens?' },
    // Grade 3 to 5 fractions
    MF11: { name: 'Counted the other parts', parent: 'Counts the parts that are not shaded when naming a fraction.', clue: 'A clue! Count only the shaded parts for the top number.' },
    MF12: { name: 'Counted tick marks, not jumps', parent: 'Counts the tick marks on a number line, including 0, instead of the equal jumps.', clue: 'A clue! Count the jumps from 0, not the marks.' },
    MF1: { name: 'Adds to top and bottom', parent: 'Adds the same number to the top and bottom of a fraction to make an equivalent one (2/3 = 11/12).', clue: 'A clue! The bottom was multiplied. Do the same to the top.' },
    MF2: { name: 'Bigger bottom, bigger fraction', parent: 'Thinks a fraction with a bigger denominator is bigger (1/8 > 1/4).', clue: 'A clue! More pieces in the whole means each piece is smaller.' },
    MF3: { name: 'Adds the bottoms too', parent: 'Adds the denominators when adding fractions (1/5 + 2/5 = 3/10).', clue: 'A clue! The pieces stay the same size. Only count them.' },
    MF4: { name: 'Whole number added to the top', parent: 'Turns a mixed number into a fraction by adding the whole number to the top (2 1/4 = 3/4).', clue: 'A clue! Each whole is cut into pieces. How many pieces are in all the wholes?' },
    MF6: { name: 'Mixed tenths and hundredths', parent: 'Adds tenths and hundredths without changing tenths into hundredths first.', clue: 'A clue! 1 tenth is 10 hundredths. Change the tenths first.' },
    MF7: { name: 'Added tops without a common bottom', parent: 'Adds the numerators of fractions with different denominators without renaming them first.', clue: 'A clue! The pieces are different sizes. Make them the same size first.' },
    MF8: { name: 'Divided the other way', parent: 'Divides the larger number by the smaller one in a sharing problem (3 shared by 4 written as 4/3).', clue: 'A clue! Each person gets less than one whole. What goes on top?' },
    MF9: { name: 'Multiplied across the wrong way', parent: 'Multiplies the top of one fraction by the bottom of the other.', clue: 'A clue! Multiply top by top and bottom by bottom.' },
    MF10: { name: 'Made the pieces bigger', parent: 'Divides the denominator when dividing a unit fraction by a whole number, making pieces bigger instead of smaller.', clue: 'A clue! Sharing a piece makes smaller pieces. Does the bottom number grow?' },
    // decimals
    MD1: { name: 'Hundredths as tenths', parent: 'Writes a number of hundredths below 10 as tenths (7/100 written as 0.7).', clue: 'A clue! Hundredths need two places after the point.' },
    MD2: { name: 'Longer decimal is bigger', parent: 'Thinks the decimal with more digits is bigger (0.38 > 0.4).', clue: 'A clue! Compare tenths first, like comparing hundreds first.' },
    MD3: { name: 'Added zeros to a decimal', parent: 'Multiplies a decimal by 10, 100 or 1,000 by writing zeros at the end instead of moving the digits.', clue: 'A clue! Times 10, 100 or 1,000 moves the digits left. Move the digits, not just add zeros.' },
    MD4: { name: 'Tenths and hundredths swapped', parent: 'Mixes up the tenths and hundredths places.', clue: 'A clue! First come tenths. Next come hundredths.' },
    MD5: { name: 'Lined up the last digits', parent: 'Lines up the last digits instead of the decimal points when adding or subtracting decimals.', clue: 'A clue! Line up the decimal points first.' },
    MD6: { name: 'Decimal point in the wrong place', parent: 'Multiplies or divides correctly but puts the decimal point in the wrong place.', clue: 'A clue! Count the decimal places. Does the size of the answer make sense?' },
    MD7: { name: 'Dividing always makes smaller', parent: 'Thinks dividing always makes a number smaller, so multiplies when dividing by a fraction or decimal under 1.', clue: 'A clue! How many of those small pieces fit in one whole?' },
    // grade 4 and 5 operations
    MX1: { name: 'Products written side by side', parent: 'Multiplies each digit but writes the products side by side instead of adding them with their place values.', clue: 'A clue! Each part has a place value. Add the parts together.' },
    MX2: { name: 'Only tens by tens and ones by ones', parent: 'Multiplies tens by tens and ones by ones but skips the two cross parts (23 × 45 = 815).', clue: 'A clue! The rectangle has four parts. Did you find all four?' },
    MR1: { name: 'Remainder too big', parent: 'Leaves a remainder as big as the divisor, so one more group would still fit.', clue: 'A clue! Could one more group fit in what is left?' },
    MY1: { name: 'Counted coins, not their value', parent: 'Counts how many coins there are instead of adding what each coin is worth.', clue: 'A clue! Each coin has its own value. Add the cents, not the coins.' },
    MY2: { name: 'Change digit by digit', parent: 'Finds change from a dollar by taking each digit from 10 instead of counting up to 100 cents.', clue: 'A clue! A dollar is 100 cents. Count up from the price to 100.' },
    MT1: { name: 'Clock hands swapped', parent: 'Reads the long hand as the hour and the short hand as the minutes.', clue: 'A clue! The short hand shows the hour. The long hand shows the minutes.' },
    MT2: { name: 'Next hour', parent: 'Reads the hour as the number the short hand is moving toward, not the one it has passed.', clue: 'A clue! Look at the number the short hand just passed.' },
    MT3: { name: 'Clock number as minutes', parent: 'Reads the number the long hand points to as the minutes, instead of counting by 5s.', clue: 'A clue! Each number on the clock is 5 more minutes. Count by 5s.' },
    MT4: { name: 'Time as hundreds', parent: 'Subtracts times like whole numbers, as if an hour had 100 minutes.', clue: 'A clue! An hour has 60 minutes, not 100. Count on to the next hour first.' },
    MM1: { name: 'Read the end, not the length', parent: 'Reads the number at the end of an object on a ruler instead of counting the units from where it starts.', clue: 'A clue! It does not start at 0. Count the units from the start to the end.' },
    MM2: { name: 'Only two sides', parent: 'Adds only the two given sides of a rectangle instead of all four for the perimeter.', clue: 'A clue! The perimeter goes all the way around. A rectangle has 4 sides.' },
    MM3: { name: 'Area and perimeter mixed', parent: 'Finds the distance around when the question asks for the squares inside, or the other way around.', clue: 'A clue! Area counts the squares inside. Perimeter is the distance around the edge.' },
    MG1: { name: 'Right angle as 100', parent: 'Treats a right angle as 100 degrees instead of 90.', clue: 'A clue! A right angle is 90 degrees, not 100.' },
    MG2: { name: 'Up before across', parent: 'Reads how far up a point is before how far across on a grid.', clue: 'A clue! Go across first, then up.' },
    MW1: { name: 'Revenue as profit', parent: 'Gives all the money that came in when the question asks for the profit left after costs.', clue: 'A clue! That is all the money in. What is left after costs?' },
    MW2: { name: 'Forgot a cost', parent: 'Takes away one cost but not another one in the story.', clue: 'A clue! Look again. Is there another cost?' },
    MW3: { name: 'Added the costs', parent: 'Adds the costs to the money that came in instead of taking them away.', clue: 'A clue! Costs are money going out. Take them away.' },
    MW4: { name: 'Growth added once', parent: 'Adds the first year\u2019s growth again instead of growing the new, bigger amount.', clue: 'A clue! This year, find one tenth of the new, bigger amount.' },
    MW6: { name: 'Price, not the change', parent: 'Gives a price from the line when the question asks how much it changed.', clue: 'A clue! The question asks how much it changed. Take one price from the other.' },
    MW7: { name: 'Price, not the week', parent: 'Gives the highest price when the question asks which week.', clue: 'A clue! The question asks which week. Look below the highest point.' },
    MW5: { name: 'Whole instead of part', parent: 'Gives the whole company\u2019s profit to one owner instead of the owner\u2019s share of it.', clue: 'A clue! You own only some of the shares. Find your part.' },
    DG1: { name: 'Read the wrong row', parent: 'Reads the number for another group on a chart or graph instead of the group the question names.', clue: 'A clue! Find the group the question names, then read its number.' },
    DG2: { name: 'Counted pictures, not the scale', parent: 'Counts the pictures or the spaces on a graph instead of using what each one stands for.', clue: 'A clue! Look at the key. Each picture or space stands for more than 1.' },
    MM4: { name: 'Added the units', parent: 'Adds the number of big units to the number of small units in one, instead of multiplying.', clue: 'A clue! Each big unit holds the same number of small units. Multiply.' },
    MM5: { name: 'Used 100 for every unit', parent: 'Converts as if every big unit held 100 small units.', clue: 'A clue! Not every unit has 100 parts. Check how many small units make one big unit.' },
    DG6: { name: 'Length, not the count', parent: 'Gives the number on the line plot instead of counting the X marks above it.', clue: 'A clue! The number on the line is the length. Count the X marks above it.' },
    DG7: { name: 'The total, not each share', parent: 'Gives the total amount when the question asks how much each one gets after sharing equally.', clue: 'A clue! That is all of it together. Share it equally: divide by how many there are.' },
    MG3: { name: 'Read the other scale', parent: 'Reads the protractor row that starts at the wrong side.', clue: 'A clue! Start at the 0 where the first side lies. Read that row of numbers.' },
    MG4: { name: 'Read the end, not the angle', parent: 'Gives the number where the second side points when the first side is not on 0.', clue: 'A clue! The first side is not on 0. Take the start from the end.' },
    SH1: { name: 'Counted only what shows', parent: 'Counts only the faces, edges or corners in front, and forgets the ones at the back.', clue: 'A clue! Some faces hide at the back. Think of turning the shape around.' },
    SH2: { name: 'Edges and corners mixed up', parent: 'Counts the corners when the question asks for edges, or the edges when it asks for corners.', clue: 'A clue! An edge is a line where two faces meet. A corner is a point.' },
    SH3: { name: 'Counted only the pieces shown', parent: 'Counts the pieces already in the picture instead of how many fill the whole shape.', clue: 'A clue! Imagine filling the whole outline. How many pieces fit?' },
    MM6: { name: 'Multiplied to a bigger unit', parent: 'Multiplies when changing to a bigger unit, so the number grows instead of shrinking.', clue: 'A clue! A bigger unit needs fewer of them. Divide.' },
    DG3: { name: 'Left out a group', parent: 'Leaves out one group when finding how many in all.', clue: 'A clue! In all means every group. Did you add them all?' },
    // the missing topics (Dec 25, 2026)
    MF13: { name: 'Kept the same top number', parent: 'Keeps the top number the same when the parts get smaller, so the amount changes.', clue: 'A clue! The parts got smaller. It takes more of them to cover the same amount.' },
    MM7: { name: 'Counted the other unit', parent: 'Counts the small units when the question asks for the big ones, or the big ones when it asks for the small ones.', clue: 'A clue! Look at the unit in the question. Count only that one.' },
    PT1: { name: 'Added the gap instead of multiplying', parent: 'Adds the same gap between two patterns, when one pattern is a number of times as big as the other.', clue: 'A clue! The gap keeps growing. How many times as big is each number in B?' },
    MO1: { name: 'Left to right only', parent: 'Works from left to right and ignores parentheses or the order of operations.', clue: 'A clue! Parentheses first, then times, then plus and minus.' }
  };

  // ---------- the 52-skill competency map (Phase 2, section 1) plus the T3 strategy ----------
  const S = (name, region, prereqs, ccss, extra) => Object.assign({ name, region, prereqs, ccss }, extra || {});
  // Grade 1 (added): number sense and facts that the Grade 2 skills build on
  const SKILLS_G1 = {
    C101: S('Count to 120', 'meadows', [], '1.NBT.A.1'),
    C102: S('Add within 10', 'river', [], '1.OA.C.6'),
    C103: S('Subtract within 10', 'river', ['C102'], '1.OA.C.6'),
    C104: S('Pairs that make 10', 'river', ['C102'], '1.OA.C.6'),
    C105: S('Doubles and near doubles', 'river', ['C102'], '1.OA.C.6'),
    C106: S('Add three numbers', 'river', ['C104'], '1.OA.B.3'),
    C107: S('Find the missing number', 'river', ['C104', 'C103'], '1.OA.D.8'),
    C108: S('What the equal sign means', 'village', ['C107'], '1.OA.D.7'),
    C109: S('Tens and ones', 'meadows', ['C101'], '1.NBT.B.2'),
    C110: S('Compare 2-digit numbers', 'meadows', ['C109'], '1.NBT.B.3'),
    C111: S('10 more and 10 less', 'meadows', ['C109'], '1.NBT.C.5'),
    C112: S('Add tens and ones to a 2-digit number', 'river', ['C109', 'C102'], '1.NBT.C.4'),
    C113: S('Subtract multiples of 10', 'river', ['C111'], '1.NBT.C.6'),
    C114: S('Story problems within 20', 'bridge', ['C102', 'C103'], '1.OA.A.1')
  };
  const SKILLS_CORE = {
    PV01: S('10 ones make 1 ten', 'meadows', [], '2.NBT.A.1a'),
    PV02: S('10 tens make 100', 'meadows', ['PV01'], '2.NBT.A.1b'),
    PV03: S('Read and build 3-digit numbers', 'meadows', ['PV02'], '2.NBT.A.1'),
    PV04: S('Value of a digit by its place', 'meadows', ['PV03'], '2.NBT.A.1'),
    PV05: S('Expanded form', 'meadows', ['PV04'], '2.NBT.A.3'),
    PV06: S('Number names to 1,000', 'meadows', ['PV03'], '2.NBT.A.3'),
    PV07: S('Count and skip-count by 5, 10, 100', 'meadows', ['PV03'], '2.NBT.A.2'),
    PV08: S('Zero holds a place', 'meadows', ['PV04'], '2.NBT.A.1'),
    PV09: S('Tens and ones, many ways', 'meadows', ['PV05'], '2.NBT.A.1'),
    PV10: S('Compare 3-digit numbers', 'meadows', ['PV04'], '2.NBT.A.4'),
    PV11: S('Numbers on a number line', 'meadows', ['PV07'], '2.MD.B.6'),
    PV12: S('Add or subtract 10 or 100', 'meadows', ['PV04', 'PV07'], '2.NBT.B.8'),
    PV13: S('Round to the nearest 10', 'meadows', ['PV11'], '3.NBT.A.1'),
    PV14: S('Round to the nearest 100', 'meadows', ['PV13'], '3.NBT.A.1'),
    AS01: S('Add and subtract within 20', 'river', [], '2.OA.B.2'),
    AS02: S('Make a ten', 'river', ['AS01'], '2.OA.B.2'),
    AS03: S('Fact families', 'river', ['AS01'], '2.OA.B.2'),
    AS04: S('Add 2-digit numbers, no regrouping', 'river', ['PV04', 'AS01'], '2.NBT.B.5'),
    AS05: S('Add 2-digit numbers by making a ten', 'river', ['AS04', 'PV01', 'AS02'], '2.NBT.B.5'),
    AS06: S('Subtract 2-digit numbers, no regrouping', 'river', ['PV04', 'AS03'], '2.NBT.B.5'),
    AS07: S('Subtract 2-digit numbers by breaking a ten', 'river', ['AS06', 'PV09'], '2.NBT.B.5'),
    AS08: S('Add up to four 2-digit numbers', 'river', ['AS05'], '2.NBT.B.6'),
    AS09: S('Make a round number', 'river', ['AS05'], '2.NBT.B.9'),
    AS10: S('Count up to find a difference', 'river', ['AS07', 'PV11'], '2.NBT.B.9'),
    AS11: S('Add 3-digit numbers with regrouping', 'river', ['AS05', 'PV02'], '2.NBT.B.7'),
    AS12: S('Subtract 3-digit numbers with regrouping', 'river', ['AS07', 'PV09'], '2.NBT.B.7'),
    AS13: S('Subtract across zeros', 'river', ['AS12', 'PV08'], '3.NBT.A.2'),
    AS14: S('Standard algorithm for addition', 'river', ['AS11'], '3.NBT.A.2'),
    AS15: S('Standard algorithm for subtraction', 'river', ['AS12', 'AS13'], '3.NBT.A.2'),
    AS16: S('Estimate and check', 'river', ['PV13', 'PV14', 'AS14'], '3.OA.D.8'),
    AS17: S('Tell why a way works', 'river', ['AS09', 'AS07'], '2.NBT.B.9'),
    MU01: S('Odd and even by pairing', 'orchard', ['AS01'], '2.OA.C.3'),
    MU02: S('Arrays as repeated addition', 'orchard', ['AS08'], '2.OA.C.4'),
    MU03: S('Multiply as equal groups', 'orchard', ['MU02'], '3.OA.A.1'),
    MU04: S('Skip-count to multiply', 'orchard', ['MU03', 'PV07'], '3.OA.A.1'),
    MU05: S('Turn-around facts', 'orchard', ['MU03'], '3.OA.B.5'),
    MU06: S('Facts with 2, 5 and 10', 'orchard', ['MU04'], '3.OA.C.7'),
    MU07: S('Facts with 0 and 1', 'orchard', ['MU03'], '3.OA.B.5'),
    MU08: S('Doubling: facts with 4 and 8', 'orchard', ['MU06'], '3.OA.B.5'),
    MU09: S('Facts with 3 and 6', 'orchard', ['MU06', 'MU08'], '3.OA.C.7'),
    MU10: S('Facts with 9: ten groups take away one', 'orchard', ['MU06'], '3.OA.B.5'),
    MU11: S('Facts with 7: split into 5 and 2', 'orchard', ['MU06'], '3.OA.B.5'),
    MU12: S('Square facts and the rest', 'orchard', ['MU09', 'MU10', 'MU11'], '3.OA.C.7'),
    MU13: S('Find the missing factor', 'orchard', ['MU12'], '3.OA.A.4'),
    MU14: S('Multiply by multiples of 10', 'orchard', ['MU06', 'PV04'], '3.NBT.A.3'),
    MU15: S('Patterns in the times table', 'orchard', ['MU12'], '3.OA.D.9'),
    MU16: S('All facts to 10 × 10', 'orchard', ['MU12'], '3.OA.C.7'),
    WP01: S('Put-together and take-apart stories', 'bridge', ['AS04', 'AS06'], '2.OA.A.1'),
    WP02: S('Part-part-whole stories', 'bridge', ['AS03'], '2.OA.A.1'),
    WP03: S('Compare stories', 'bridge', ['AS10'], '2.OA.A.1'),
    WP04: S('Equal-groups stories', 'bridge', ['MU03'], '3.OA.A.3'),
    WP05: S('Two-step stories', 'bridge', ['WP01', 'WP02', 'WP03'], '3.OA.D.8'),
    T3:   S('All from 9 and the last from 10', 'village', ['AS07'], '2.NBT.B.9', { strategy: true })
  };
  // Grade 3 fractions (added so Grade 4 fractions have their foundation)
  const SKILLS_G3F = {
    F301: S('Fractions of a whole', 'falls', ['MU03'], '3.NF.A.1'),
    F302: S('Fractions on a number line', 'falls', ['F301'], '3.NF.A.2')
  };
  // Grade 4 (added)
  const SKILLS_G4 = {
    F401: S('Place value to a million', 'meadows', ['PV04', 'PV12'], '4.NBT.A.2'),
    F402: S('Compare big numbers', 'meadows', ['F401', 'PV10'], '4.NBT.A.2'),
    F403: S('Round big numbers', 'meadows', ['F401', 'PV14'], '4.NBT.A.3'),
    F404: S('Add and subtract big numbers', 'river', ['AS14', 'AS15', 'F401'], '4.NBT.B.4'),
    F405: S('Multiply by a 1-digit number', 'orchard', ['MU14', 'MU16'], '4.NBT.B.5'),
    F406: S('Multiply 2-digit by 2-digit', 'orchard', ['F405'], '4.NBT.B.5'),
    F407: S('Divide with remainders', 'orchard', ['MU13'], '4.NBT.B.6'),
    F408: S('Divide by a 1-digit number', 'orchard', ['F407', 'F405'], '4.NBT.B.6'),
    F409: S('Factors and multiples', 'orchard', ['MU13'], '4.OA.B.4'),
    F410: S('Prime or composite', 'orchard', ['F409'], '4.OA.B.4'),
    F411: S('Times as many', 'bridge', ['MU16', 'WP04'], '4.OA.A.2'),
    F412: S('Number patterns', 'village', ['MU04', 'AS14'], '4.OA.C.5'),
    F413: S('Equivalent fractions', 'falls', ['F302', 'MU16'], '4.NF.A.1'),
    F414: S('Compare fractions', 'falls', ['F413'], '4.NF.A.2'),
    F415: S('Add and subtract fractions', 'falls', ['F302'], '4.NF.B.3'),
    F416: S('Mixed numbers', 'falls', ['F415', 'MU16'], '4.NF.B.3'),
    F417: S('Fraction times a whole number', 'falls', ['F415', 'MU16'], '4.NF.B.4'),
    F418: S('Tenths, hundredths and decimals', 'docks', ['F413', 'PV04'], '4.NF.C.6'),
    F419: S('Compare decimals', 'docks', ['F418'], '4.NF.C.7')
  };
  // Grade 5 (added)
  const SKILLS_G5 = {
    F501: S('Expressions with parentheses', 'village', ['MU16', 'AS14'], '5.OA.A.1'),
    F502: S('Multiply and divide by 10, 100, 1,000', 'meadows', ['F401', 'F418'], '5.NBT.A.2'),
    F503: S('Decimals to thousandths', 'docks', ['F418'], '5.NBT.A.3'),
    F504: S('Compare decimals to thousandths', 'docks', ['F503', 'F419'], '5.NBT.A.3'),
    F505: S('Round decimals', 'docks', ['F503', 'F403'], '5.NBT.A.4'),
    F506: S('Multiply multi-digit numbers', 'orchard', ['F406'], '5.NBT.B.5'),
    F507: S('Divide by a 2-digit number', 'orchard', ['F408', 'F506'], '5.NBT.B.6'),
    F508: S('Add and subtract decimals', 'docks', ['F503', 'F404'], '5.NBT.B.7'),
    F509: S('Multiply decimals', 'docks', ['F508', 'F502'], '5.NBT.B.7'),
    F510: S('Divide decimals', 'docks', ['F509'], '5.NBT.B.7'),
    F511: S('Add and subtract unlike fractions', 'falls', ['F414', 'F415'], '5.NF.A.1'),
    F512: S('Fractions as division', 'falls', ['F416', 'F407'], '5.NF.B.3'),
    F513: S('Multiply fractions', 'falls', ['F417', 'F413'], '5.NF.B.4'),
    F514: S('Divide with unit fractions', 'falls', ['F513', 'F512'], '5.NF.B.7'),
    F515: S('Volume of a box', 'orchard', ['F406'], '5.MD.C.5')
  };
  // Grade 1 skills lead into the Grade 2 map
  [['PV01', 'C109'], ['AS01', 'C105'], ['AS01', 'C107'], ['PV10', 'C110'], ['PV12', 'C111'], ['AS04', 'C112'], ['AS06', 'C113'], ['WP01', 'C114']].forEach(([id, pre]) => SKILLS_CORE[id].prereqs.push(pre));
  // Tenbright 2.0 Phase 7: money (coins as math objects, never a reward) and time
  const SKILLS_P7 = {
    MY01: S('Coin values', 'market', ['C104'], '2.MD.C.8'),
    MY02: S('Count coins', 'market', ['MY01', 'PV07'], '2.MD.C.8'),
    MY03: S('Money stories', 'market', ['MY02', 'AS05'], '2.MD.C.8'),
    MY04: S('Make change from a dollar', 'market', ['MY03', 'AS10'], '4.MD.A.2'),
    TM01: S('Hour and half hour', 'clock', ['C101'], '1.MD.B.3'),
    TM02: S('Time to 5 minutes', 'clock', ['TM01', 'PV07'], '2.MD.C.7'),
    TM03: S('Time to the minute', 'clock', ['TM02'], '3.MD.A.1'),
    TM04: S('How much time passed', 'clock', ['TM03', 'AS10'], '3.MD.A.1'),
    // measurement and geometry
    MS01: S('Measure with a ruler', 'workshop', ['C101'], '2.MD.A.1'),
    MS02: S('Compare lengths', 'workshop', ['MS01', 'AS10'], '2.MD.A.4'),
    MS03: S('Perimeter', 'workshop', ['MS01', 'AS05'], '3.MD.D.8'),
    MS04: S('Area of a rectangle', 'workshop', ['MS03', 'MU03'], '3.MD.C.7'),
    GE01: S('Name shapes by their sides', 'shapes', ['C101'], '2.G.A.1'),
    GE02: S('Angles that fit together', 'shapes', ['GE01', 'AS10'], '4.MD.C.7'),
    GE03: S('Points on a grid', 'shapes', ['GE01', 'PV07'], '5.G.A.2'),
    // Money & Wealth Adventures (owner approved Nov 26, 2026): the math of money, with pretend money only
    FN01: S('Price times how many', 'market', ['MU06', 'MY03'], '3.OA.A.3'),
    FN02: S('Money in, money out and profit', 'market', ['FN01', 'WP05'], '3.OA.D.8'),
    FN04: S('Saving plan: weeks to a goal', 'market', ['FN01', 'F408'], '4.OA.A.3'),
    FN03: S('Dollars and cents', 'market', ['F418', 'MY04'], '4.MD.A.2'),
    FN05: S('Share of a company', 'market', ['F417'], '4.NF.B.4'),
    FN06: S('Unit price', 'market', ['FN03', 'F510'], '5.NBT.B.7'),
    FN07: S('Growth year by year', 'market', ['F513', 'F404'], '5.NF.B.4'),
    FN08: S('Read a price line', 'market', ['GE03', 'F508'], '5.G.A.2')
  };
  // Data and graphs (Dec 1, 2026, after three expert reviews): new leaves appended last, in Zuri's Measurement Workshop.
  // No existing skill lists them as a prerequisite and the Discovery Adventure does not ask them, so saved progress and
  // placement results do not change; they open through refreshUnlocks when their prerequisites are lit.
  const SKILLS_DA = {
    DA01: S('Count with a tally chart', 'workshop', ['C102', 'C103', 'C114'], '1.MD.C.4'),
    DA02: S('Picture and bar graphs', 'workshop', ['DA01', 'AS03', 'WP02'], '2.MD.D.10'),
    DA03: S('Graphs with a scale', 'workshop', ['DA02', 'MU06'], '3.MD.B.3'),
    // Dec 1, 2026, second slice: also new leaves, appended last
    MS06: S('Convert to smaller units', 'workshop', ['MU16', 'F405', 'MS01'], '4.MD.A.1'),
    DA04: S('Line plots', 'workshop', ['DA02', 'MS01'], '2.MD.D.9'),
    // Dec 1, 2026, third slice: line plots with fractions (answers are top numbers, as in the fraction skills)
    DA05: S('Line plots with halves and quarters', 'workshop', ['DA04', 'F302'], '3.MD.B.4'),
    DA06: S('Add and subtract on a line plot', 'workshop', ['DA05', 'F415', 'F416'], '4.MD.B.4'),
    DA07: S('Share equally from a line plot', 'workshop', ['DA06', 'F512'], '5.MD.B.2'),
    // Dec 1, 2026, fourth slice: shapes and measuring (new leaves; Zuri guides GE and MS)
    GE04: S('Equal shares', 'shapes', ['GE01'], '2.G.A.3'),
    MS07: S('Liquid volume and mass', 'workshop', ['MS01', 'WP04'], '3.MD.A.2'),
    GE07: S('Kinds of angles and lines', 'shapes', ['GE02'], '4.G.A.1'),
    // Dec 1, 2026, fifth slice
    GE05: S('Kinds of quadrilaterals', 'shapes', ['GE01'], '3.G.A.1'),
    GE08: S('Lines of symmetry', 'shapes', ['GE01', 'GE07'], '4.G.A.3'),
    // shape families (5.G.B.3-4): The app's trapezoid definition (owner, Dec 23, 2026): at least
    // one pair of opposite sides is parallel, so every parallelogram, rectangle, rhombus and square is a trapezoid too
    GE06: S('Shape families', 'shapes', ['GE05'], '5.G.B.3'),
    // Grade 1 measuring (Dec 1, 2026): ordering lengths and measuring with same-size units
    MS09: S('Order by length', 'workshop', ['C101'], '1.MD.A.1'),
    MS08: S('Measure with paper clips', 'workshop', ['C101', 'C103'], '1.MD.A.2'),
    GE09: S('Measure angles with a protractor', 'shapes', ['GE07', 'GE02'], '4.MD.C.6'),
    MS10: S('Convert units both ways', 'workshop', ['MS06', 'F408'], '5.MD.A.1'),
    // Shape Families completion (Dec 1, 2026): flat and solid shapes, faces, edges and corners, polygons to 10 sides and
    // making shapes from shapes. Pictures come from the shape engine (src/shapes.js), so a picture cannot disagree with
    // the math. Heptagon to decagon go past 2.G.A.1 (which stops at hexagons): an extension, flagged for the specialist.
    GE10: S('Flat shapes all around', 'shapes', ['C101'], '1.G.A.1'),
    GE11: S('Solid shapes', 'shapes', ['GE10'], '1.G.A.2'),
    GE14: S('Make shapes from shapes', 'shapes', ['GE10'], '1.G.A.2'),
    GE12: S('Faces, edges and corners', 'shapes', ['GE11', 'GE01'], '2.G.A.1'),
    GE13: S('Shapes with up to 10 sides', 'shapes', ['GE01'], '3.G.A.1'),
    // Every Number Has a Friend (owner approved Dec 11, 2026, "Approve as recommended"; docs/NUMBER_FRIENDS.md):
    // number bonds as skills of their own, taught before facts are memorized. New leaves appended last, like the data
    // skills: no existing skill lists them, so saved progress and the Discovery Adventure do not change.
    NB01: S('Number bonds to 10', 'river', ['C102'], '1.OA.C.6'),
    NB02: S('Number bonds to 20', 'river', ['NB01', 'C104'], '2.OA.B.2'),
    // Phase 3 (Dec 11, 2026): division facts as a friend of multiplying (3.OA.A.2, 3.OA.B.6, 3.OA.C.7); a new leaf
    DV01: S('Division facts within 100', 'orchard', ['MU13'], '3.OA.C.7'),
    // The missing topics (owner, Dec 25, 2026: "Build missing topics"): the Common Core standards the map did not teach yet.
    // New leaves appended last: no older skill needs them, so saved progress and the Discovery Adventure do not change.
    FR01: S('Equal fractions', 'falls', ['F302'], '3.NF.A.3'),
    FR02: S('Compare fractions with the same top or bottom', 'falls', ['FR01'], '3.NF.A.3'),
    FR03: S('Fraction stories: add and take away', 'falls', ['F511'], '5.NF.A.2'),
    FR04: S('Fraction stories: multiply', 'falls', ['F513'], '5.NF.B.6'),
    FR05: S('Multiply to get more or less', 'falls', ['F513'], '5.NF.B.5'),
    EX01: S('Math sentences from words', 'village', ['F501'], '5.OA.A.2'),
    PT01: S('Compare two patterns', 'village', ['F412'], '5.OA.B.3'),
    GE15: S('Halves and fourths', 'shapes', ['GE10'], '1.G.A.3'),
    WP06: S('Stories with three numbers', 'bridge', ['C106', 'C114'], '1.OA.A.2'),
    MS11: S('Estimate lengths', 'workshop', ['MS01'], '2.MD.A.3'),
    MS12: S('Measure with two units', 'workshop', ['MS01'], '2.MD.A.2'),
    GE16: S('Right triangles', 'shapes', ['GE07'], '4.G.A.2'),
    MS13: S('Find a missing side', 'workshop', ['MS04', 'MU13'], '4.MD.A.3')
  };
  const SKILLS = Object.assign({}, SKILLS_G1, SKILLS_CORE, SKILLS_G3F, SKILLS_G4, SKILLS_G5, SKILLS_P7, SKILLS_DA);
  const SKILL_ORDER = Object.keys(SKILLS);

  // ---------- item generators ----------
  // Each returns { skill, format, prompt, a, b, op, answer, choices?, predicted:{Mxx:'answer'}, steps:[], model }
  function addPredictions(a, b, places) {
    const da = digits(a, places), db = digits(b, places);
    // M05: each column sum written whole, no carrying
    let m05 = '';
    for (let i = 0; i < places; i++) m05 += String(da[i] + db[i]);
    m05 = String(parseInt(m05, 10));
    // M06: carry ignored, each column mod 10
    let m06 = '';
    for (let i = 0; i < places; i++) m06 += String((da[i] + db[i]) % 10);
    m06 = String(parseInt(m06, 10));
    return { M05: m05, M06: m06 };
  }
  function subPredictions(a, b, places) {
    const da = digits(a, places), db = digits(b, places);
    // M01: |top - bottom| per column
    let m01 = '';
    for (let i = 0; i < places; i++) m01 += String(Math.abs(da[i] - db[i]));
    m01 = String(parseInt(m01, 10));
    // M02: regroups (adds 10 to a short column) but never decrements the next column
    let m02 = '';
    for (let i = 0; i < places; i++) {
      const top = da[i] < db[i] ? da[i] + 10 : da[i];
      m02 += String(top - db[i]);
    }
    m02 = String(parseInt(m02, 10));
    return { M01: m01, M02: m02 };
  }

  // "What is the value of the 6 in 365?" has one right answer only when the asked digit appears once (content review M1,
  // Dec 23, 2026). Keeps the drawn place when it can, else takes the next place that works; -1 when none does.
  function askOnce(ds, pos, from) {
    for (let k = 0; k < ds.length - from; k++) { const p = from + (pos - from + k) % (ds.length - from); if (ds[p] !== 0 && ds.filter((x) => x === ds[p]).length === 1) return p; }
    return -1;
  }
  const GEN = {
    PV03(r) {
      const h = r.int(1, 9), t = r.pick([0, r.int(1, 9), r.int(1, 9)]), o = r.int(0, 9);
      const n = 100 * h + 10 * t + o;
      const fmt = r.pick(['count', 'build']);
      const predicted = {};
      if (t === 0) predicted.M08 = String(10 * h + o);
      if (fmt === 'build') {
        return { skill: 'PV03', format: 'build', prompt: 'Show ' + n + ' on the soroban.', target: n, answer: String(n), predicted, steps: [h + ' hundreds, ' + t + ' tens, ' + o + ' ones'], model: { type: 'soroban', value: 0 } };
      }
      return { skill: 'PV03', format: 'number', prompt: 'What number do the blocks show?', answer: String(n), predicted, steps: [h + ' hundreds is ' + 100 * h, t + ' tens is ' + 10 * t, o + ' ones is ' + o, 'Together: ' + n], model: { type: 'blocks', h, t, o } };
    },
    PV04(r) {
      let n, pos;
      do { n = r.int(101, 999); pos = r.int(0, 2); } while (digits(n, 3)[pos] === 0);
      pos = askOnce(digits(n, 3), pos, 0);
      if (pos < 0) return GEN.PV04(r);
      const d = digits(n, 3)[pos];
      const value = d * [100, 10, 1][pos];
      const placeName = ['hundreds', 'tens', 'ones'][pos];
      const predicted = {};
      if (pos < 2) predicted.M07 = String(d);
      return { skill: 'PV04', format: 'number', prompt: 'What is the value of the ' + d + ' in ' + n + '?', highlight: { n, pos }, answer: String(value), predicted, steps: ['The ' + d + ' is in the ' + placeName + ' place.', d + ' ' + placeName + ' is ' + value + '.'], model: { type: 'blocks', h: digits(n, 3)[0], t: digits(n, 3)[1], o: digits(n, 3)[2] } };
    },
    PV10(r) {
      let a = r.int(100, 999), b = r.int(100, 999);
      const kind = r.int(0, 4);
      if (kind === 0) b = a; // equal case sometimes
      if (kind === 1) { b = digits(a, 3)[0] * 100 + r.int(0, 99); } // same hundreds
      const ans = a > b ? '>' : a < b ? '<' : '=';
      if (a !== b && r.next() < 0.4) {
        const big = Math.max(a, b), small = Math.min(a, b);
        return { skill: 'PV10', format: 'number', prompt: 'Type the greater number: ' + a + ' or ' + b + '?', a, b, answer: String(big), predicted: {}, steps: ['Compare hundreds first, then tens, then ones.', big + ' > ' + small], model: { type: 'compare', a, b } };
      }
      return { skill: 'PV10', format: 'choice', prompt: 'Which sign makes it true?', a, b, answer: ans, choices: ['<', '=', '>'], predicted: {}, steps: ['Compare hundreds first, then tens, then ones.', a + ' ' + ans + ' ' + b], model: { type: 'compare', a, b } };
    },
    PV12(r) {
      const step = r.pick([10, 100]);
      const op = r.pick(['+', '-']);
      let n;
      if (op === '+') n = r.int(100, 999 - step); else n = r.int(100 + step, 999);
      const answer = op === '+' ? n + step : n - step;
      const predicted = { M07: String(op === '+' ? n + step / 10 : n - step / 10) };
      return { skill: 'PV12', format: 'number', prompt: (op === '+' ? step + ' more than ' : step + ' less than ') + n + ' is?', a: n, b: step, op, answer: String(answer), predicted, steps: ['Only the ' + (step === 10 ? 'tens' : 'hundreds') + ' digit changes.', String(answer)], model: { type: 'blocks', h: digits(n, 3)[0], t: digits(n, 3)[1], o: digits(n, 3)[2] } };
    },
    AS04(r) {
      let a, b;
      do { a = r.int(10, 89); b = r.int(10, 89); } while ((a % 10) + (b % 10) > 9 || a + b > 99);
      return addItem('AS04', a, b, 2);
    },
    AS05(r) {
      let a, b;
      do { a = r.int(11, 89); b = r.int(11, 89); } while ((a % 10) + (b % 10) < 10 || a + b > 99);
      return addItem('AS05', a, b, 2);
    },
    AS06(r) {
      let a, b;
      do { a = r.int(20, 99); b = r.int(10, a - 1); } while ((a % 10) < (b % 10));
      return subItem('AS06', a, b, 2);
    },
    AS07(r) {
      let a, b;
      do { a = r.int(21, 99); b = r.int(11, a - 1); } while ((a % 10) >= (b % 10) || a - b < 10);
      return subItem('AS07', a, b, 2);
    },
    AS11(r) {
      let a, b;
      do { a = r.int(101, 899); b = r.int(101, 899); } while (a + b > 999 || ((a % 10) + (b % 10) < 10 && (Math.floor(a / 10) % 10) + (Math.floor(b / 10) % 10) < 10));
      return addItem('AS11', a, b, 3);
    },
    AS12(r) {
      let a, b;
      do { a = r.int(200, 999); b = r.int(101, a - 1); } while (!((a % 10) < (b % 10) || (Math.floor(a / 10) % 10) < (Math.floor(b / 10) % 10)) || a - b < 100 || hasZeroBorrow(a, b));
      return subItem('AS12', a, b, 3);
    },
    MU03(r) {
      let g, s;
      do { g = r.int(2, 5); s = r.int(2, 5); } while (g === 2 && s === 2);
      return { skill: 'MU03', format: 'number', prompt: g + ' groups of ' + s + '. How many in all?', a: g, b: s, op: '×', answer: String(g * s), predicted: { M15: String(g + s) }, steps: [g + ' × ' + s + ' means ' + g + ' groups of ' + s + '.', Array(g).fill(s).join(' + ') + ' = ' + g * s], model: { type: 'groups', g, s } };
    },
    MU06(r) {
      const f = r.pick([2, 5, 10]), x = r.int(1, 10);
      const [a, b] = r.next() < 0.5 ? [x, f] : [f, x];
      const predicted = {};
      if (a + b !== a * b) predicted.M15 = String(a + b);
      return { skill: 'MU06', format: 'number', prompt: a + ' × ' + b + ' = ?', a, b, op: '×', answer: String(a * b), predicted, steps: ['Skip-count by ' + f + ', ' + x + ' times.', String(a * b)], model: { type: 'array', rows: a, cols: b } };
    },
    T3(r) {
      const base = r.pick([100, 100, 1000]);
      let n;
      do { n = r.int(base === 100 ? 11 : 101, base - 1); } while (n % 10 === 0);
      const places = base === 100 ? 2 : 3;
      const d = digits(n, places);
      const correct = base - n;
      const wrong = d.map((x) => 10 - x).join('');
      const predicted = {};
      if (wrong !== String(correct)) predicted.MC1 = String(parseInt(wrong, 10));
      const work = d.map((x, i) => (i < places - 1 ? '9 − ' + x + ' = ' + (9 - x) : '10 − ' + x + ' = ' + (10 - x)));
      return { skill: 'T3', format: 'number', prompt: base + ' − ' + n + ' = ?', a: base, b: n, op: '−', answer: String(correct), predicted, steps: work.concat(['So ' + base + ' − ' + n + ' = ' + correct]), model: { type: 'complement', base, n } };
    }
  };

  // ---------- generators for the rest of the 52-skill map ----------
  const NAMES = ['Ava', 'Kofi', 'Mei', 'Diego', 'Amara', 'Liam', 'Priya', 'Noah', 'Zara', 'Mateo', 'Hana', 'Elijah', 'Sofia', 'Kai', 'Nia', 'Omar'];
  const THINGS = ['beads', 'stickers', 'shells', 'marbles', 'stamps', 'leaves', 'cards', 'acorns'];
  // the picture for each story object (src/art/obj/<key>.svg): the owner's rule, Nov 27, 2026 – show what is being learned
  const OBJ = { beads: 'bead', stickers: 'sticker', shells: 'shell', marbles: 'marble', stamps: 'stamp', leaves: 'leaf', cards: 'card', acorns: 'acorn',
    pizzas: 'pizza', pies: 'pie', 'loaves of bread': 'bread', melons: 'melon', pencil: 'pencil', sticker: 'sticker', ruler: 'ruler', marker: 'marker',
    book: 'book', 'toy car': 'toy-car', juice: 'juice', kite: 'kite', melon: 'melon', notebook: 'notebook', ball: 'ball', game: 'game', 'bike bell': 'bike-bell',
    'book set': 'book-set', pencils: 'pencil', stickers2: 'sticker', erasers: 'eraser', ribbon: 'ribbon', crayon: 'crayon', bags: 'bag', boxes: 'box', baskets: 'basket' };
  // the fewest coins and bills for an amount (cents / whole dollars), largest first
  const coinsFor = (c) => { const out = []; [25, 10, 5, 1].forEach((v) => { while (c >= v) { out.push(v); c -= v; } }); return out; };
  const billsFor = (d) => { const out = []; [20, 10, 5, 1].forEach((v) => { while (d >= v) { out.push(v); d -= v; } }); return out; };
  const blocksOf = (n) => ({ type: 'blocks', h: Math.floor(n / 100), t: Math.floor(n / 10) % 10, o: n % 10 });
  // counting on starts at the bigger number, as every lesson and hack says (test/count_on.test.js)
  const countOn = (a, b) => 'Start at ' + Math.max(a, b) + ' and count on ' + Math.min(a, b) + '.';
  const num = (skill, prompt, answer, predicted, steps, model, extra) => {
    const p = {};
    Object.keys(predicted || {}).forEach((k) => { if (predicted[k] === null || predicted[k] === undefined) return; const v = normalize(String(predicted[k])); if (v !== String(answer) && !Object.values(p).includes(v)) p[k] = v; });
    return Object.assign({ skill, format: 'number', prompt, answer: String(answer), predicted: p, steps, model }, extra || {});
  };
  // Number bonds (Every Number Has a Friend): a whole and two parts. Three kinds: a missing part, a missing whole, and
  // taking away as a friend question (9 − 4: think 4 + ? = 9). Model { type: 'bond', whole, parts, hide } draws the bond
  // (hide: 1 = the second part is unknown, 'w' = the whole is unknown).
  function bondItem(skill, r, lo, hi) {
    const w = r.int(lo, hi);
    let p = r.int(1, w - 1);
    if (w > 10 && r.next() < 0.3) p = 10;
    if (w > 10 && p < 2) p = 2;
    const o = w - p, k = r.next();
    if (k < 0.4) return num(skill, 'The whole is ' + w + '. One part is ' + p + '. What is the other part?', o, { MP1: w + p }, ['Think: ' + p + ' and what make ' + w + '?', p + ' + ' + o + ' = ' + w + ', so ' + w + ' − ' + p + ' = ' + o], { type: 'bond', whole: w, parts: [p, o], hide: 1 }, { a: w, b: p, op: '−' });
    if (k < 0.65) return num(skill, 'The parts are ' + p + ' and ' + o + '. What is the whole?', w, { M12: w - 1 }, ['Put the two parts together.', p + ' + ' + o + ' = ' + w], { type: 'bond', whole: w, parts: [p, o], hide: 'w' }, { a: p, b: o, op: '+' });
    return num(skill, w + ' − ' + p + ' = ?', o, { MP1: w + p }, ['Think adding: ' + p + ' + ? = ' + w + '.', p + ' + ' + o + ' = ' + w + ', so ' + w + ' − ' + p + ' = ' + o], { type: 'bond', whole: w, parts: [p, o], hide: 1 }, { a: w, b: p, op: '−' });
  }
  // extra.because: the sentence that ties a sentence answer back to the question ("That is why we break a ten.")
  const textChoice = (skill, prompt, answer, wrong, steps, model, r, extra) => {
    const choices = [answer].concat(wrong);
    for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
    return Object.assign({ skill, format: 'choice', textChoices: true, prompt, answer, choices, predicted: {}, steps, model }, extra || {});
  };
  const NAMES_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const NAMES_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numberName(n) {
    const h = Math.floor(n / 100), rest = n % 100;
    const parts = [];
    if (h) parts.push(NAMES_ONES[h] + ' hundred');
    if (rest) parts.push(rest < 20 ? NAMES_ONES[rest] : NAMES_TENS[Math.floor(rest / 10)] + (rest % 10 ? '-' + NAMES_ONES[rest % 10] : ''));
    return parts.join(' ') || 'zero';
  }
  const roundTo = (n, b) => Math.floor((n + b / 2) / b) * b;
  // data and graphs: things with pictures (art/obj) and with a translated word in every language
  const DATA_THINGS = ['shells', 'leaves', 'acorns', 'beads', 'marbles', 'stamps', 'stickers', 'cards'];
  function dataCats(r, n, lo, hi, maxTotal) {
    for (let tries = 0; tries < 200; tries++) {
      const things = DATA_THINGS.slice().sort(() => r.next() - 0.5).slice(0, n), vals = [];
      while (vals.length < n) { const v = r.int(lo, hi); if (!vals.includes(v)) vals.push(v); }
      if (vals.reduce((a, b) => a + b, 0) <= maxTotal) return things.map((t, i) => ({ t, n: vals[i] }));
    }
    return DATA_THINGS.slice(0, n).map((t, i) => ({ t, n: lo + i }));
  }
  const SHARE_NAMES = { 2: 'halves', 3: 'thirds', 4: 'fourths' };
  // quadrilaterals as drawn (picture 'quad'): right angles and pairs of parallel sides of the drawing
  const QUADS = {
    square: { sides: 'All 4 sides are the same length.', why: 'It has 4 right angles too, so it is a square.', right: 4, par: 2 },
    rectangle: { sides: 'Opposite sides are the same length.', why: 'It has 4 right angles, so it is a rectangle.', right: 4, par: 2 },
    rhombus: { sides: 'All 4 sides are the same length.', why: 'It has no right angles, so it is a rhombus.', right: 0, par: 2 },
    trapezoid: { sides: 'One pair of opposite sides is parallel.', why: 'One pair is enough, so it is a trapezoid.', right: 0, par: 1 }
  };
  const QUAD_FACTS = [
    ['Is every square a rectangle?', 'Yes', 'A square has 4 right angles, so it is a rectangle too.'],
    ['Is every rectangle a square?', 'No', 'Some rectangles have sides that are not all the same length.'],
    ['Is every square a rhombus?', 'Yes', 'A square has 4 sides of the same length. So it is a rhombus too.'],
    ['Is a trapezoid a quadrilateral?', 'Yes', 'It has 4 sides, so it is a quadrilateral.'],
    ['Is every quadrilateral a rectangle?', 'No', 'Some quadrilaterals have no right angles.']
  ];
  // shape families: which names fit every shape of each kind (inclusive definitions)
  // ---------- Shape Families completion: shared lists ----------
  const SHAPE_COLORS = ['pink', 'blue', 'green', 'yellow', 'orange', 'purple', 'teal'];
  const FLAT1 = ['circle', 'oval', 'triangle', 'square', 'rectangle', 'trapezoid', 'semicircle', 'hexagon'];
  const SOLID1 = ['cube', 'cuboid', 'sphere', 'cylinder', 'cone', 'squarepyramid'];
  const SOLID2 = ['cube', 'cuboid', 'triprism', 'squarepyramid', 'tripyramid', 'hexprism', 'pentpyramid'];
  const SOLID_FACE = { cube: 'square', cuboid: 'rectangle', triprism: 'rectangle', squarepyramid: 'square', tripyramid: 'triangle', hexprism: 'hexagon', pentpyramid: 'pentagon' };
  // a square, a rectangle and a rhombus are trapezoids too, so "trapezoid" is never offered as a wrong name for one
  const isTrap = (id) => ((SH.SHAPES_2D[id] || {}).family || []).includes('trapezoid');
  const wrongName = (id) => (name) => !(name === 'trapezoid' && isTrap(id));
  const shuf = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const aName = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w; // "an oval", "an octagon"
  const countTo = (n) => Array.from({ length: n }, (_, i) => i + 1).join(', ');
  // why a flat shape has its name: what a child can see (sides, corners, round parts)
  function flatSteps(id) {
    const D = SH.SHAPES_2D[id];
    const look = { circle: 'It is round all the way around, with no corners.', oval: 'It is round, but stretched. It has no corners.', semicircle: 'It has 1 curved side and 1 straight side.', square: 'It has 4 equal sides. It has 4 square corners.', rectangle: 'It has 4 straight sides and 4 square corners.', trapezoid: 'It has 4 straight sides. 2 sides across from each other go the same way.' }[id] || 'It has ' + D.sides + ' straight sides and ' + D.vertices + ' corners.';
    return [look, 'So it is ' + aName(D.name) + '.'];
  }
  function solidSteps(id) {
    const look = { cube: 'Every face is a square.', cuboid: 'Its faces are rectangles.', sphere: 'It is round all over, like a ball. It has no flat faces.', cylinder: 'It has 2 flat circle faces and a curved side.', cone: 'It has 1 flat circle face. Its curved side comes to a point.', squarepyramid: 'The bottom is a square. The triangles meet at a point.' }[id];
    return [look, 'So it is a ' + SH.SHAPES_3D[id].name + '.'];
  }
  // what makes a shape its shape (1.G.A.1: defining, not color, size or which way it turns)
  const FLAT_FACTS = [
    ['Zuri turns this square. Is it still a square?', 'Yes', 'Turning a shape does not change its sides or corners. It is still a square.', 'square', 45],
    ['Zuri makes this triangle bigger. Is it still a triangle?', 'Yes', 'It still has 3 straight sides and 3 corners. Size does not change the name.', 'triangle', 0],
    ['Zuri colors this rectangle a new color. Is it still a rectangle?', 'Yes', 'Color does not change the sides or corners. It is still a rectangle.', 'rectangle', 0],
    ['Does a circle have corners?', 'No', 'A circle is round all the way around. It has no corners.', 'circle', 0],
    ['Does a triangle have 4 sides?', 'No', 'A triangle has 3 sides and 3 corners.', 'triangle', 0],
    ['Is this shape a square?', 'No', 'Its sides are not all the same length. It is a rectangle.', 'rectangle', 0]
  ];
  const FAMILY = {
    square: { clue: 'A shape has 4 sides of the same length and 4 right angles.', has: 'It has 4 equal sides and 4 right angles.', why: 'So it is a square, the most exact name.', names: ['quadrilateral', 'parallelogram', 'rectangle', 'rhombus'] },
    rectangle: { clue: 'A shape has 4 right angles. But its sides are not all the same length.', has: 'It has 4 right angles.', why: 'Its sides are not all equal, so it is a rectangle, not a square.', names: ['quadrilateral', 'parallelogram', 'rectangle'] },
    rhombus: { clue: 'A shape has 4 sides of the same length, but no right angles.', has: 'It has 4 equal sides.', why: 'It has no right angles, so it is a rhombus, not a square.', names: ['quadrilateral', 'parallelogram', 'rhombus'] },
    parallelogram: { clue: 'A shape has 2 pairs of parallel sides. It has no right angles. Its sides are not all the same length.', has: 'It has 2 pairs of parallel sides.', why: 'It has no right angles. Its 4 sides are not all equal. So it is a parallelogram.', names: ['quadrilateral', 'parallelogram'] }
  };
  const FAMILY_FACTS = [
    ['Is every square a parallelogram?', 'Yes', 'A square has 2 pairs of parallel sides, so it is a parallelogram.'],
    ['Is every rectangle a parallelogram?', 'Yes', 'A rectangle has 2 pairs of parallel sides, so it is a parallelogram.'],
    ['Is every rhombus a parallelogram?', 'Yes', 'A rhombus has 2 pairs of parallel sides, so it is a parallelogram.'],
    ['Is every rhombus a square?', 'No', 'A square needs 4 right angles. Some rhombuses have none.'],
    ['Is every parallelogram a rectangle?', 'No', 'A rectangle needs 4 right angles. Some parallelograms have none.'],
    ['Is every parallelogram a quadrilateral?', 'Yes', 'A parallelogram has 4 sides, so it is a quadrilateral.'],
    ['Is every rectangle a rhombus?', 'No', 'A rhombus needs 4 equal sides. Some rectangles do not have them.'],
    // the owner's trapezoid definition (Dec 23, 2026): one pair of parallel sides is enough
    ['Is every parallelogram a trapezoid?', 'Yes', 'A parallelogram has 2 pairs of parallel sides. One pair is enough for a trapezoid.'],
    ['Is every rectangle a trapezoid?', 'Yes', 'A rectangle has 2 pairs of parallel sides. One pair is enough for a trapezoid.'],
    ['Is every square a trapezoid?', 'Yes', 'A square has 2 pairs of parallel sides. One pair is enough for a trapezoid.'],
    ['Is every rhombus a trapezoid?', 'Yes', 'A rhombus has 2 pairs of parallel sides. One pair is enough for a trapezoid.'],
    ['Is every trapezoid a parallelogram?', 'No', 'A parallelogram needs 2 pairs of parallel sides. Some trapezoids have only one pair.'],
    ['Is every trapezoid a rectangle?', 'No', 'A rectangle needs 4 right angles. Some trapezoids have none.'],
    ['Is every quadrilateral a trapezoid?', 'No', 'A trapezoid needs at least one pair of parallel sides. Some quadrilaterals have none.']
  ];
  // lines of symmetry of each drawn shape (picture 'sym')
  const SYM = { square: 4, rectangle: 2, triangle: 3, hexagon: 6, parallelogram: 0, pentagon: 5 };
  // a length in quarters, written as a child reads it on a line plot: 3 -> "3/4", 9 -> "2 1/4", 8 -> "2"
  const quarterName = (q) => { const w = Math.floor(q / 4), f = q % 4; return f ? (w ? w + ' ' : '') + f + '/4' : String(w); };
  // converting units: big unit, small unit, how many small in one big, the big unit's singular
  const UNIT_PAIRS = [['feet', 'inches', 12, 'foot'], ['yards', 'feet', 3, 'yard'], ['meters', 'centimeters', 100, 'meter'], ['kilograms', 'grams', 1000, 'kilogram'], ['hours', 'minutes', 60, 'hour'], ['minutes', 'seconds', 60, 'minute']];
  const UNIT_ONE = { inches: 'inch', feet: 'foot', centimeters: 'centimeter', grams: 'gram', minutes: 'minute', seconds: 'second' };
  // two different groups, the bigger first
  function pickPair(r, cats) { const a = r.pick(cats); let b; do { b = r.pick(cats); } while (b === a); return a.n > b.n ? [a, b] : [b, a]; }

  Object.assign(GEN, {
    PV01(r) {
      const t = r.int(1, 8), o = r.int(10, 19);
      const n = 10 * t + o;
      return num('PV01', t + ' tens and ' + o + ' ones. How many in all?', n, { M09: String(t) + String(o) }, [o + ' ones make 1 ten and ' + (o - 10) + ' ones.', 'That is ' + (t + 1) + ' tens and ' + (o - 10) + ' ones.', 'Together: ' + n], { type: 'blocks', h: 0, t, o }, { a: t, b: o });
    },
    PV02(r) {
      const h = r.int(1, 7), t = r.int(10, 19);
      const n = 100 * h + 10 * t;
      return num('PV02', h + ' hundreds and ' + t + ' tens. What number is that?', n, { M09: String(h) + String(t) }, [t + ' tens make 100 and ' + (t - 10) + ' tens.', 'That is ' + (h + 1) + ' hundreds and ' + (t - 10) + ' tens.', 'Together: ' + n], { type: 'blocks', h, t, o: 0 });
    },
    PV05(r) {
      const h = r.int(1, 9), t = r.pick([0, r.int(1, 9), r.int(1, 9)]), o = r.int(1, 9);
      const n = 100 * h + 10 * t + o;
      const parts = [100 * h].concat(t ? [10 * t] : []).concat([o]);
      return num('PV05', parts.join(' + ') + ' = ?', n, { M08: t === 0 ? String(10 * h + o) : null, M09: parts.join('') }, ['Hundreds: ' + h + ', tens: ' + t + ', ones: ' + o, String(n)], blocksOf(n));
    },
    PV06(r) {
      const h = r.int(1, 9), t = r.pick([0, r.int(1, 9)]), o = r.int(0, 9);
      const n = 100 * h + 10 * t + o;
      return num('PV06', 'Type the number: ' + numberName(n) + '.', n, { M08: t === 0 && o ? String(10 * h + o) : null, M09: String(100 * h) + (n % 100 ? String(n % 100) : '') }, [numberName(n) + ' is ' + h + ' hundreds, ' + t + ' tens, ' + o + ' ones.', String(n)], blocksOf(n));
    },
    PV07(r) {
      const step = r.pick([5, 10, 100]);
      let start;
      if (step === 100) start = r.int(1, 5) * 100 + r.pick([0, r.int(1, 99)]);
      else if (step === 10) start = r.int(10, 90) * 10 + r.int(0, 9);
      else start = r.int(10, 150) * 5;
      const seq = [start, start + step, start + 2 * step];
      const ans = start + 3 * step;
      return num('PV07', 'Count by ' + step + 's: ' + seq.join(', ') + ', ?', ans, { MN1: String(seq[2] + 1) }, ['Each jump adds ' + step + '.', seq[2] + ' + ' + step + ' = ' + ans], { type: 'numberline', from: start, step, marks: 4, arrowAt: null });
    },
    PV08(r) {
      const h = r.int(1, 9), o = r.int(1, 9);
      const n = 100 * h + o;
      return num('PV08', h + ' hundreds and ' + o + ' ones. What number is that?', n, { M08: String(10 * h + o), M09: String(100 * h) + String(o) }, ['There are no tens, so the tens place holds a zero.', String(n)], { type: 'blocks', h, t: 0, o });
    },
    PV09(r) {
      const n = r.int(120, 989);
      const t = Math.floor(n / 10), o = n % 10;
      return num('PV09', n + ' is how many tens and ' + o + ' ones?', t, { M07: String(t % 10) }, [n + ' has ' + Math.floor(n / 100) + ' hundreds and ' + (t % 10) + ' tens.', 'Each hundred is 10 tens, so that is ' + t + ' tens.'], blocksOf(n));
    },
    PV11(r) {
      const step = r.pick([10, 10, 100]);
      const from = step === 10 ? r.int(1, 8) * 100 : 0;
      const k = r.int(1, 9);
      const ans = from + k * step;
      return num('PV11', 'What number is at the arrow?', ans, { MN1: String(from + k) }, ['The line starts at ' + from + ' and each jump is ' + step + '.', k + ' jumps of ' + step + ' is ' + k * step + '.', from + ' + ' + k * step + ' = ' + ans], { type: 'numberline', from, step, marks: 11, arrowAt: k });
    },
    PV13(r) {
      let n;
      do { n = r.int(11, 989); } while (n % 10 === 0);
      const ans = roundTo(n, 10);
      return num('PV13', 'Round ' + n + ' to the nearest 10.', ans, { M11: String(Math.floor(n / 10) * 10) }, ['It is between ' + Math.floor(n / 10) * 10 + ' and ' + (Math.floor(n / 10) * 10 + 10) + '.', n % 10 === 5 ? 'The ones digit is 5. That is halfway. We round halfway up, to ' + ans + '.' : 'The ones digit is ' + (n % 10) + ', so it is closer to ' + ans + '.'], { type: 'numberline', from: Math.floor(n / 10) * 10, step: 1, marks: 11, arrowAt: n % 10 });
    },
    PV14(r) {
      let n;
      do { n = r.int(110, 989); } while (n % 100 === 0 || n % 100 === 50 && r.next() < 0.7);
      const ans = roundTo(n, 100);
      return num('PV14', 'Round ' + n + ' to the nearest 100.', ans, { M11: String(Math.floor(n / 100) * 100) }, ['It is between ' + Math.floor(n / 100) * 100 + ' and ' + (Math.floor(n / 100) * 100 + 100) + '.', n % 100 === 50 ? n + ' is exactly halfway. We round halfway up, to ' + ans + '.' : 'Look at the tens: ' + (Math.floor(n / 10) % 10) + '. So it is closer to ' + ans + '.'], { type: 'numberline', from: Math.floor(n / 100) * 100, step: 10, marks: 11, arrowAt: (n % 100) / 10 });
    },
    AS01(r) {
      if (r.next() < 0.5) {
        const a = r.int(2, 12), b = r.int(2, 20 - a);
        return num('AS01', a + ' + ' + b + ' = ?', a + b, { M12: String(a + b - 1) }, [countOn(a, b), a + ' + ' + b + ' = ' + (a + b)], { type: 'tenframe', a, b }, { a, b, op: '+' });
      }
      const a = r.int(8, 20), b = r.int(2, a - 1);
      return num('AS01', a + ' − ' + b + ' = ?', a - b, { M12: String(a - b + 1) }, ['Start at ' + a + ' and count back ' + b + '.', a + ' − ' + b + ' = ' + (a - b)], { type: 'tenframe', a, b: 0 }, { a, b, op: '−' });
    },
    AS02(r) {
      const a = r.int(6, 9), b = r.int(11 - a, 9);
      const need = 10 - a;
      return num('AS02', a + ' + ' + b + ' = ?', a + b, { M12: String(a + b - 1) }, ['Take ' + need + ' from the ' + b + ' to make 10.', '10 + ' + (b - need) + ' = ' + (a + b)], { type: 'tenframe', a, b }, { a, b, op: '+' });
    },
    AS03(r) {
      const a = r.int(3, 9), b = r.int(3, 9), c = a + b;
      const k = r.int(0, 2);
      if (k === 0) return num('AS03', 'If ' + a + ' + ' + b + ' = ' + c + ', then ' + c + ' − ' + b + ' = ?', a, { M14: String(c + b) }, ['Adding and subtracting undo each other.', c + ' − ' + b + ' = ' + a], { type: 'bar', whole: c, parts: [a, b], unknown: 0 }, { a: c, b, op: '−' });
      if (k === 1) return num('AS03', 'If ' + a + ' + ' + b + ' = ' + c + ', then ' + c + ' − ' + a + ' = ?', b, { M14: String(c + a) }, ['Adding and subtracting undo each other.', c + ' − ' + a + ' = ' + b], { type: 'bar', whole: c, parts: [a, b], unknown: 1 }, { a: c, b: a, op: '−' });
      return num('AS03', a + ' + ? = ' + c, b, { M14: String(a + c) }, ['What do you add to ' + a + ' to make ' + c + '?', c + ' − ' + a + ' = ' + b], { type: 'bar', whole: c, parts: [a, b], unknown: 1 });
    },
    AS08(r) {
      const n = r.pick([3, 3, 4]);
      let xs, sum;
      do { xs = Array.from({ length: n }, () => r.int(11, 39)); sum = xs.reduce((s, x) => s + x, 0); } while (sum > 140 || xs.reduce((s, x) => s + x % 10, 0) < 10);
      const onesSum = xs.reduce((s, x) => s + x % 10, 0), tensSum = xs.reduce((s, x) => s + Math.floor(x / 10), 0);
      const noCarry = (tensSum % 10) * 10 + (onesSum % 10) + (tensSum >= 10 ? 100 : 0);
      return num('AS08', xs.join(' + ') + ' = ?', sum, { M06: String(noCarry), M05: String(tensSum) + String(onesSum) }, ['Ones: ' + xs.map((x) => x % 10).join(' + ') + ' = ' + onesSum, 'Tens: ' + xs.map((x) => Math.floor(x / 10)).join(' + ') + ' = ' + tensSum + ' tens', tensSum * 10 + ' + ' + onesSum + ' = ' + sum], { type: 'addlist', xs }, { op: '+', list: xs });
    },
    AS09(r) {
      let a, b;
      do { a = r.int(1, 8) * 10 + r.pick([8, 9]); b = r.int(11, 79); } while (a + b > 99 || (a % 10) + (b % 10) < 10);
      const up = 10 - (a % 10);
      if (r.next() < 0.45) {
        return textChoice('AS09', a + ' + ' + b + ' is the same as which?', (a + up) + ' + ' + (b - up), [(a + up) + ' + ' + (b + up), (a - (a % 10)) + ' + ' + b, (a + up) + ' + ' + b], ['Give ' + up + ' from ' + b + ' to ' + a + '.', a + ' + ' + up + ' = ' + (a + up) + ' and ' + b + ' − ' + up + ' = ' + (b - up) + '.'], { type: 'numberline', from: a - (a % 10), step: 1, marks: 11, arrowAt: a % 10 }, r);
      }
      const it = addItem('AS09', a, b, 2);
      it.steps = ['Make ' + a + ' a round number: ' + a + ' + ' + up + ' = ' + (a + up) + '.', 'Take ' + up + ' from ' + b + ': ' + (b - up) + '.', (a + up) + ' + ' + (b - up) + ' = ' + (a + b)];
      return it;
    },
    AS10(r) {
      let a, b;
      do { b = r.int(31, 95); a = r.int(12, b - 11); } while ((b % 10) >= (a % 10));
      const it = subItem('AS10', b, a, 2);
      const toTen = 10 - (a % 10), nextTen = a + toTen;
      it.prompt = 'How far is it from ' + a + ' to ' + b + '?';
      it.steps = ['Hop from ' + a + ' to ' + nextTen + ': ' + toTen + '.', 'Hop from ' + nextTen + ' to ' + b + ': ' + (b - nextTen) + '.', toTen + ' + ' + (b - nextTen) + ' = ' + (b - a)];
      it.model = { type: 'numberline', from: Math.floor(a / 10) * 10, step: 10, marks: Math.ceil(b / 10) - Math.floor(a / 10) + 1, arrowAt: null, hops: [a, nextTen, b] };
      it.predicted.M14 = String(a + b);
      return it;
    },
    AS13(r) {
      let a, b;
      do {
        const h = r.int(2, 9);
        a = r.next() < 0.6 ? h * 100 : h * 100 + r.int(1, 9);
        b = r.int(101, a - 1);
      } while (a - b < 10 || (b % 10) <= (a % 10) || (Math.floor(b / 10) % 10) === 0);
      const it = subItem('AS13', a, b, 3);
      const da = digits(a, 3), db = digits(b, 3);
      let m04 = '';
      for (let i = 0; i < 3; i++) m04 += String(da[i] === 0 ? db[i] : Math.abs(da[i] - db[i]));
      const v = String(parseInt(m04, 10));
      if (v !== it.answer && !Object.values(it.predicted).includes(v)) it.predicted.M04 = v;
      return it;
    },
    AS14(r) {
      let a, b;
      do { a = r.int(100, 899); b = r.int(10, 899); } while (a + b > 999);
      return addItem('AS14', a, b, 3);
    },
    AS15(r) {
      let a, b;
      do { a = r.int(200, 999); b = r.int(10, a - 10); } while (a - b < 10);
      const it = subItem('AS15', a, b, 3);
      return it;
    },
    AS16(r) {
      let a, b;
      do { a = r.int(110, 790); b = r.int(110, 790); } while (a + b > 999 || a % 100 === 50 || b % 100 === 50);
      const est = roundTo(a, 100) + roundTo(b, 100);
      return num('AS16', 'Round each number to the nearest 100, then add. About how much is ' + a + ' + ' + b + '?', est, { M11: String(Math.floor(a / 100) * 100 + Math.floor(b / 100) * 100) }, [a + ' rounds to ' + roundTo(a, 100) + '. ' + b + ' rounds to ' + roundTo(b, 100) + '.', roundTo(a, 100) + ' + ' + roundTo(b, 100) + ' = ' + est, 'The exact answer is ' + (a + b) + '. The estimate is ' + est + '. They are less than 100 apart, so the answer makes sense.'], { type: 'compare', a, b });
    },
    AS17(r) {
      const k = r.int(0, 2);
      if (k === 0) {
        let a, b;
        do { a = r.int(11, 79); b = r.int(11, 79); } while ((a % 10) + (b % 10) < 10 || a + b > 99);
        const s = (a % 10) + (b % 10);
        return textChoice('AS17', 'In ' + a + ' + ' + b + ', the ones make ' + s + '. Why do we write a 1 in the tens?', s + ' ones make 1 ten' + (s === 10 ? '' : ' and ' + (s - 10) + (s === 11 ? ' one' : ' ones')) + '.', ['We always write a 1 there.', 'The number ' + s + ' starts with a 1.', 'The tens are bigger.'], ['Ten ones are the same amount as one ten.', s + ' ones = 1 ten and ' + (s - 10) + ' ones.'], { type: 'add', a, b, places: 2 }, r, { because: 'That is why we write a 1 in the tens.' });
      }
      if (k === 1) {
        let a, b;
        do { a = r.int(31, 99); b = r.int(11, a - 10); } while ((a % 10) >= (b % 10));
        return textChoice('AS17', 'In ' + a + ' − ' + b + ', why do we break a ten?', (a % 10) + ' ' + (a % 10 === 1 ? 'one is' : 'ones are') + ' not enough to take ' + (b % 10) + ' away.', ['We always do it.', a + ' is bigger than ' + b + '.', 'The answer must be even.'], ['We need more ones, so we trade 1 ten for 10 ones.'], { type: 'sub', a, b, places: 2 }, r, { because: 'That is why we break a ten.' });
      }
      let a, b;
      do { a = r.int(31, 79); b = r.int(11, 49); } while ((a % 10) + (b % 10) < 10 || a + b > 99);
      const s = (a % 10) + (b % 10);
      return num('AS17', 'In ' + a + ' + ' + b + ', the ones make ' + s + '. How many tens move to the tens place?', 1, { M05: String(s) }, [s + ' ones is 1 ten and ' + (s - 10) + ' ones.', 'The 1 ten moves to the tens place.'], { type: 'add', a, b, places: 2 });
    },
    MU01(r) {
      const n = r.int(6, 30);
      if (r.next() < 0.5 && n % 2 === 0) return num('MU01', n + ' children make pairs. How many pairs?', n / 2, { M15: String(n * 2) }, [n + ' is even: everyone has a partner.', n + ' ÷ 2 = ' + n / 2], { type: 'pairs', n });
      return textChoice('MU01', 'Is ' + n + ' odd or even?', n % 2 === 0 ? 'even' : 'odd', [n % 2 === 0 ? 'odd' : 'even'], [n % 2 === 0 ? 'Every dot has a partner, so it is even.' : 'One dot is left over, so it is odd.'], { type: 'pairs', n }, r);
    },
    MU02(r) {
      let rows, cols;
      do { rows = r.int(2, 5); cols = r.int(2, 6); } while (rows === 2 && cols === 2);
      return num('MU02', rows + ' rows of ' + cols + '. How many dots?', rows * cols, { M15: String(rows + cols) }, [Array(rows).fill(cols).join(' + ') + ' = ' + rows * cols], { type: 'array', rows, cols }, { a: rows, b: cols, op: '×' });
    },
    MU04(r) {
      const f = r.pick([2, 3, 4, 5, 10]), x = r.int(2, 9);
      const seq = Array.from({ length: x }, (_, i) => f * (i + 1));
      return num('MU04', 'Skip-count by ' + f + ', ' + x + ' times. Where do you land?', f * x, { M15: String(f + x), M18: String(f * (x - 1)) }, ['Count: ' + seq.join(', '), x + ' × ' + f + ' = ' + f * x], { type: 'numberline', from: 0, step: f, marks: x + 1, arrowAt: null, hops: seq }, { a: x, b: f, op: '×' });
    },
    MU05(r) {
      let a, b;
      do { a = r.int(2, 9); b = r.int(2, 9); } while (a === b || (a === 2 && b === 2));
      return num('MU05', a + ' × ' + b + ' = ' + a * b + '. So ' + b + ' × ' + a + ' = ?', a * b, { M15: String(a + b) }, ['Turn the array on its side: same dots.', b + ' × ' + a + ' = ' + a * b], { type: 'array', rows: b, cols: a }, { a: b, b: a, op: '×' });
    },
    MU07(r) {
      const z = r.pick([0, 1]), x = r.int(2, 10);
      const [a, b] = r.next() < 0.5 ? [x, z] : [z, x];
      return num('MU07', a + ' × ' + b + ' = ?', a * b, { M16: String(z === 0 ? x : 1), M15: String(a + b) }, [z === 0 ? 'Groups with nothing in them make 0.' : 'One group of ' + x + ' is ' + x + '.', a + ' × ' + b + ' = ' + a * b], z === 0 ? { type: 'groups', g: Math.max(a, 1), s: 0 } : { type: 'groups', g: a, s: b }, { a, b, op: '×' });
    },
    MU08(r) { return factItem('MU08', r.pick([4, 8]), r.int(2, 10), r); },
    MU09(r) { return factItem('MU09', r.pick([3, 6]), r.int(2, 10), r); },
    MU10(r) {
      const it = factItem('MU10', 9, r.int(2, 10), r);
      const x = it.a === 9 ? it.b : it.a;
      if (String(10 * x) !== it.answer) it.predicted.MN3 = String(10 * x);
      it.steps = ['10 × ' + x + ' = ' + 10 * x + '.', 'Take away one group of ' + x + ': ' + 10 * x + ' − ' + x + ' = ' + 9 * x];
      return it;
    },
    MU11(r) {
      const it = factItem('MU11', 7, r.int(2, 10), r);
      const x = it.a === 7 ? it.b : it.a;
      it.steps = ['Split 7 into 5 and 2.', '5 × ' + x + ' = ' + 5 * x + ' and 2 × ' + x + ' = ' + 2 * x + '.', 5 * x + ' + ' + 2 * x + ' = ' + 7 * x];
      return it;
    },
    MU12(r) {
      const a = r.int(3, 9), b = r.next() < 0.3 ? a : r.int(3, 9);
      return factItem('MU12', a, b, r, true);
    },
    MU13(r) {
      const a = r.int(2, 9), x = r.int(2, 9);
      const p = a * x;
      return num('MU13', a + ' × ? = ' + p, x, { MN4: String(p - a) }, ['How many groups of ' + a + ' make ' + p + '?', a + ' × ' + x + ' = ' + p + ', so ? = ' + x], { type: 'array', rows: x, cols: a }, { a: p, b: a, op: '÷' });
    },
    MU14(r) {
      const a = r.int(2, 9), t = r.int(2, 9);
      return num('MU14', a + ' × ' + t * 10 + ' = ?', a * t * 10, { MN5: String(a * t), M15: String(a + t * 10) }, [t * 10 + ' is ' + t + ' tens.', a + ' × ' + t + ' tens = ' + a * t + ' tens = ' + a * t * 10], { type: 'blocks', h: 0, t: Math.min(t, 9), o: 0 }, { a, b: t * 10, op: '×' });
    },
    MU15(r) {
      const a = r.int(2, 9), b = r.int(2, 9);
      if (r.next() < 0.5) {
        const p = a * b;
        return textChoice('MU15', 'Is ' + a + ' × ' + b + ' odd or even?', p % 2 === 0 ? 'even' : 'odd', [p % 2 === 0 ? 'odd' : 'even'], [a % 2 === 0 || b % 2 === 0 ? 'Times an even number is always even.' : 'Odd times odd is odd.', a + ' × ' + b + ' = ' + p], { type: 'array', rows: a, cols: b }, r);
      }
      const x = r.int(2, 10), p = 9 * x;
      const ds = String(p).split('').reduce((s, d) => s + Number(d), 0);
      return num('MU15', 'In the 9s table, 9 × ' + x + ' = ' + p + '. Add its digits. What do you get?', ds, {}, [String(p).split('').join(' + ') + ' = ' + ds, 'The digits of 9s facts up to 9 × 10 add to 9.'], { type: 'array', rows: Math.min(x, 9), cols: 9 });
    },
    MU16(r) { return factItem('MU16', r.int(2, 10), r.int(2, 10), r, true); },
    WP01(r) {
      const name = r.pick(NAMES), thing = r.pick(THINGS);
      const start = r.int(15, 60), change = r.int(8, 35);
      const k = r.int(0, 2);
      if (k === 0) return num('WP01', name + ' had ' + start + ' ' + thing + '. ' + name + ' found ' + change + ' more. How many ' + thing + ' now?', start + change, { M14: String(Math.abs(start - change)) }, ['Start ' + start + ', add ' + change + '.', start + ' + ' + change + ' = ' + (start + change)], { type: 'bar', obj: OBJ[thing], whole: start + change, parts: [start, change], unknown: -1 });
      if (k === 1) { const s2 = start + change; return num('WP01', name + ' had ' + s2 + ' ' + thing + ' and gave away ' + change + '. How many are left?', start, { M14: String(s2 + change) }, ['Start ' + s2 + ', take away ' + change + '.', s2 + ' − ' + change + ' = ' + start], { type: 'bar', obj: OBJ[thing], whole: s2, parts: [start, change], unknown: 0 }); }
      const end = start + change;
      return num('WP01', name + ' had ' + start + ' ' + thing + ', then found some more. Now there are ' + end + '. How many more did ' + name + ' find?', change, { M14: String(start + end) }, ['The whole is ' + end + ' and one part is ' + start + '.', end + ' − ' + start + ' = ' + change], { type: 'bar', obj: OBJ[thing], whole: end, parts: [start, change], unknown: 1 });
    },
    WP02(r) {
      const thing = r.pick(THINGS);
      const p1 = r.int(12, 60), p2 = r.int(12, 39);
      if (r.next() < 0.5) return num('WP02', 'A box has ' + p1 + ' red ' + thing + ' and ' + p2 + ' blue ' + thing + '. How many in all?', p1 + p2, { M14: String(Math.abs(p1 - p2)) }, ['Both parts make the whole.', p1 + ' + ' + p2 + ' = ' + (p1 + p2)], { type: 'bar', obj: OBJ[thing], whole: p1 + p2, parts: [p1, p2], unknown: -1 });
      return num('WP02', 'There are ' + (p1 + p2) + ' ' + thing + '. ' + p1 + ' are red and the rest are blue. How many are blue?', p2, { M14: String(p1 + p2 + p1) }, ['The whole is ' + (p1 + p2) + '. One part is ' + p1 + '.', (p1 + p2) + ' − ' + p1 + ' = ' + p2], { type: 'bar', obj: OBJ[thing], whole: p1 + p2, parts: [p1, p2], unknown: 1 });
    },
    WP03(r) {
      const n1 = r.pick(NAMES); let n2; do { n2 = r.pick(NAMES); } while (n2 === n1);
      const thing = r.pick(THINGS);
      const small = r.int(12, 50), diff = r.int(6, 30), big = small + diff;
      return num('WP03', n1 + ' has ' + big + ' ' + thing + '. ' + n2 + ' has ' + small + '. How many more does ' + n1 + ' have?', diff, { M14: String(big + small) }, ['Compare: find the difference.', big + ' − ' + small + ' = ' + diff], { type: 'compareBar', obj: OBJ[thing], big, small });
    },
    WP04(r) {
      const g = r.int(2, 9), s = r.int(2, 9);
      const box = r.pick(['bags', 'boxes', 'baskets', 'rows']);
      const thing = r.pick(THINGS);
      return num('WP04', 'There are ' + g + ' ' + box + ' with ' + s + ' ' + thing + ' in each. How many ' + thing + ' in all?', g * s, { M15: String(g + s) }, [g + ' groups of ' + s + '.', g + ' × ' + s + ' = ' + g * s], { type: 'groups', obj: OBJ[thing], g, s });
    },
    WP05(r) {
      const name = r.pick(NAMES), thing = r.pick(THINGS);
      const a = r.int(20, 60), b = r.int(10, 30), c = r.int(5, Math.min(a + b - 5, 40));
      return num('WP05', name + ' had ' + a + ' ' + thing + ' and got ' + b + ' more. Then ' + c + ' were given away. How many now?', a + b - c, { MN6: String(a + b) }, ['Step 1: ' + a + ' + ' + b + ' = ' + (a + b) + '.', 'Step 2: ' + (a + b) + ' − ' + c + ' = ' + (a + b - c) + '.'], { type: 'bar', obj: OBJ[thing], whole: a + b, parts: [a, b], unknown: -1 });
    }
  });

  // money written with two decimal places (cents), from a whole number of cents
  const money = (cents) => Math.floor(cents / 100) + '.' + String(cents % 100).padStart(2, '0');
  // four weekly prices in whole dollars, with at least one rise and one fall, all different
  function priceWeeks(r) {
    let p;
    do { p = Array.from({ length: 4 }, () => r.int(3, 12)); } while (new Set(p).size < 4 || ![0, 1, 2].some((i) => p[i + 1] > p[i]) || ![0, 1, 2].some((i) => p[i + 1] < p[i]));
    return p;
  }
  const SHAPES = [{ n: 3, name: 'triangle' }, { n: 4, name: 'quadrilateral' }, { n: 5, name: 'pentagon' }, { n: 6, name: 'hexagon' }];
  const COINS = [{ v: 1, one: 'penny', many: 'pennies' }, { v: 5, one: 'nickel', many: 'nickels' }, { v: 10, one: 'dime', many: 'dimes' }, { v: 25, one: 'quarter', many: 'quarters' }];
  // read a clock: the short hand gives the hour it has passed, the long hand the minutes (5 for each number)
  function clockItem(skill, h, m, r) {
    const t = (hh, mm) => hh + ':' + String(mm).padStart(2, '0'), ans = t(h, m);
    const num5 = Math.floor(m / 5), extra = m % 5;
    const wrong = {};
    const swapped = num5 === 0 ? null : t(num5, h === 12 ? 0 : h * 5); // MT1
    const nextH = m >= 30 ? t(h === 12 ? 1 : h + 1, m) : null; // MT2
    const asNum = m % 5 === 0 && num5 > 0 && num5 < 10 ? t(h, num5) : null; // MT3
    if (swapped && swapped !== ans) wrong.MT1 = swapped;
    if (nextH && nextH !== ans) wrong.MT2 = nextH;
    if (asNum && asNum !== ans && !Object.values(wrong).includes(asNum)) wrong.MT3 = asNum;
    const pool = Object.values(wrong);
    for (let k = 0; pool.length < 3 && k < 20; k++) { const x = t(r.int(1, 12), skill === 'TM01' ? r.pick([0, 30]) : skill === 'TM02' ? r.int(0, 11) * 5 : r.int(0, 59)); if (x !== ans && !pool.includes(x)) pool.push(x); }
    const choices = [ans].concat(pool.slice(0, 3));
    for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
    const steps = ['The short hand shows the hour. It has passed ' + h + ', so the hour is ' + h + '.'];
    if (m === 0) steps.push('The long hand points straight up at 12. That means 0 minutes, o’clock.');
    else if (m === 30) steps.push('The long hand points down at 6. That is half past, 30 minutes.');
    else if (extra === 0) steps.push('The long hand points to ' + num5 + '. Count by 5s, once for each number. ' + num5 + ' × 5 = ' + m);
    else steps.push('The long hand is ' + extra + (extra === 1 ? ' mark' : ' marks') + ' past ' + (num5 || 12) + '. Count by 5s to ' + (num5 || 12) + ', then by 1s. ' + 5 * num5 + ' + ' + extra + ' = ' + m);
    // a typed answer too: how many minutes past the hour
    if (m > 0 && r.next() < 0.4) {
      steps.push('So it is ' + m + (m === 1 ? ' minute' : ' minutes') + ' past ' + h + '.');
      const p = {}; if (m % 5 === 0 && num5 > 0 && num5 !== m) p.MT3 = String(num5);
      return { skill, format: 'number', prompt: 'How many minutes past ' + h + ' is it?', answer: String(m), predicted: p, steps, model: { type: 'clock', h, m } };
    }
    steps.push('So the time is ' + ans + '.');
    return { skill, format: 'choice', textChoices: true, prompt: 'What time does the clock show?', answer: ans, choices, predicted: wrong, steps, model: { type: 'clock', h, m } };
  }
  function factItem(skill, f, x, r, any) {
    const [a, b] = any || r.next() < 0.5 ? [x, f] : [f, x];
    const predicted = { M15: String(a + b), M18: String(a * (b - 1)) };
    return num(skill, a + ' × ' + b + ' = ?', a * b, predicted, [a + ' groups of ' + b + '.', a + ' × ' + b + ' = ' + a * b], { type: 'array', rows: a, cols: b }, { a, b, op: '×' });
  }

  function hasZeroBorrow(a, b) {
    // keep AS12 free of subtract-across-zero cases (that is AS13, not in this slice)
    const da = digits(a, 3), db = digits(b, 3);
    return da[1] === 0 && da[2] < db[2];
  }

  function addItem(skill, a, b, places) {
    const da = digits(a, places), db = digits(b, places);
    const steps = [];
    let carry = 0;
    const names = ['thousands', 'hundreds', 'tens', 'ones'].slice(4 - places);
    for (let i = places - 1; i >= 0; i--) {
      const s = da[i] + db[i] + carry;
      steps.push(names[i] + ': ' + da[i] + ' + ' + db[i] + (carry ? ' + 1' : '') + ' = ' + s + (s > 9 ? ', make a ten' : ''));
      carry = s > 9 ? 1 : 0;
    }
    steps.push(a + ' + ' + b + ' = ' + (a + b));
    const predicted = addPredictions(a, b, places);
    Object.keys(predicted).forEach((k) => { if (predicted[k] === String(a + b)) delete predicted[k]; });
    return { skill, format: 'number', prompt: a + ' + ' + b + ' = ?', a, b, op: '+', answer: String(a + b), predicted, steps, model: { type: 'add', a, b, places } };
  }

  function subItem(skill, a, b, places) {
    const da = digits(a, places).slice(), db = digits(b, places);
    const names = ['thousands', 'hundreds', 'tens', 'ones'].slice(4 - places);
    const steps = [];
    for (let i = places - 1; i >= 0; i--) {
      if (da[i] < db[i]) {
        da[i - 1] -= 1; da[i] += 10;
        steps.push('Break a ' + names[i - 1].replace(/s$/, '') + ': ' + names[i] + ' become ' + da[i]);
      }
      steps.push(names[i] + ': ' + da[i] + ' − ' + db[i] + ' = ' + (da[i] - db[i]));
    }
    steps.push(a + ' − ' + b + ' = ' + (a - b));
    const predicted = subPredictions(a, b, places);
    Object.keys(predicted).forEach((k) => { if (predicted[k] === String(a - b)) delete predicted[k]; });
    return { skill, format: 'number', prompt: a + ' − ' + b + ' = ?', a, b, op: '−', answer: String(a - b), predicted, steps, model: { type: 'sub', a, b, places } };
  }

  // ---------- helpers for the added grades ----------
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  // decimals are kept as whole numbers of 10^-dp so every answer is exact
  const dec = (int, dp) => {
    if (!dp) return String(int);
    let s = String(Math.abs(int)).padStart(dp + 1, '0');
    s = s.slice(0, -dp) + '.' + s.slice(-dp);
    s = s.replace(/0+$/, '').replace(/\.$/, '');
    return (int < 0 ? '-' : '') + s;
  };
  const decPad = (int, dp) => { const s = String(int).padStart(dp + 1, '0'); return dp ? s.slice(0, -dp) + '.' + s.slice(-dp) : s; };
  const dpOf = (str) => (String(str).split('.')[1] || '').length;
  const FRAC_NAMES = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 100: ['hundredth', 'hundredths'] };
  const fracName = (d, n) => (FRAC_NAMES[d] ? FRAC_NAMES[d][n === 1 ? 0 : 1] : d + 'ths');
  const signOf = (x, y) => (x > y ? '>' : x < y ? '<' : '=');
  const signItem = (skill, aStr, bStr, ans, predicted, steps, model, extra) => {
    const p = {};
    Object.keys(predicted || {}).forEach((k) => { if (predicted[k] && predicted[k] !== ans) p[k] = predicted[k]; });
    return Object.assign({ skill, format: 'choice', signs: true, prompt: 'Which sign makes it true?', a: aStr, b: bStr, answer: ans, choices: ['<', '=', '>'], predicted: p, steps, model }, extra || {});
  };
  const PLACES6 = ['hundred thousands', 'ten thousands', 'thousands', 'hundreds', 'tens', 'ones'];
  const nameOf = (r) => r.pick(NAMES), thingOf = (r) => r.pick(THINGS);

  Object.assign(GEN, {
    // ===== Grade 1 =====
    C101(r) {
      const n = r.next() < 0.5 ? r.int(1, 11) * 10 - 1 : r.int(9, 118);
      const predicted = n % 10 === 9 && n >= 19 ? { M09: String(Math.floor(n / 10)) + '10' } : {};
      return num('C101', 'What number comes after ' + n + '?', n + 1, predicted, [n % 10 === 9 ? 'After 9 ones comes a new ten.' : 'Count one more.', n + ' + 1 = ' + (n + 1)], { type: 'numberline', from: n - 3, step: 1, marks: 6, arrowAt: 4, hide: 4 }, { a: n, b: 1, op: '+' });
    },
    C102(r) {
      const a = r.int(1, 8), b = r.int(1, 10 - a);
      return num('C102', a + ' + ' + b + ' = ?', a + b, { M12: a + b - 1 > 0 ? a + b - 1 : null }, [countOn(a, b), a + ' + ' + b + ' = ' + (a + b)], { type: 'tenframe', a, b }, { a, b, op: '+' });
    },
    C103(r) {
      const a = r.int(3, 10), b = r.int(1, a - 1);
      return num('C103', a + ' − ' + b + ' = ?', a - b, { M12: a - b + 1, M15: a + b }, ['Start with ' + a + ' and take away ' + b + '.', a + ' − ' + b + ' = ' + (a - b)], { type: 'tenframe', a, b: 0, remove: b }, { a, b, op: '−' });
    },
    C104(r) {
      const a = r.int(1, 9);
      return num('C104', a + ' + ? = 10', 10 - a, { MP1: 10 + a }, ['What do you add to ' + a + ' to make 10? Count the empty boxes.', '10 − ' + a + ' = ' + (10 - a)], { type: 'tenframe', a, b: 0 }, { a: 10, b: a, op: '−' });
    },
    NB01(r) { return bondItem('NB01', r, 5, 10); },
    // division facts: think multiplying (56 ÷ 7: 7 × ? = 56), sharing equally, making groups, and fact families
    DV01(r) {
      const b = r.int(2, 10), q = r.int(2, 10), a = b * q, k = r.next(), t = r.pick(THINGS);
      const last = b + ' × ' + q + ' = ' + a + ', so ' + a + ' ÷ ' + b + ' = ' + q, model = { type: 'divgroups', groups: q, each: b, left: 0 }, x = { a, b, op: '÷' };
      if (k < 0.4) return num('DV01', a + ' ÷ ' + b + ' = ?', q, { MN4: a - b, M18: q + 1 }, ['Think: ' + b + ' × ? = ' + a + '.', last], model, x);
      if (k < 0.6) return num('DV01', a + ' ' + t + ' are shared equally by ' + b + ' children. How many does each child get?', q, { MN4: a - b, M15: a + b }, ['Share ' + a + ' into ' + b + ' equal groups.', last], { type: 'divgroups', groups: b, each: q, left: 0 }, x); // sharing: one group for each child
      if (k < 0.8) return num('DV01', 'There are ' + a + ' ' + t + '. Put ' + b + ' in each bag. How many bags?', q, { MN4: a - b, M15: a + b }, ['How many groups of ' + b + ' make ' + a + '?', last], model, x);
      return num('DV01', 'If ' + b + ' × ' + q + ' = ' + a + ', then ' + a + ' ÷ ' + b + ' = ?', q, { M18: b }, ['Multiplying and dividing are a family.', last], model, x);
    },
    NB02(r) { return bondItem('NB02', r, 11, 20); },
    C105(r) {
      const a = r.int(2, 9), near = r.next() < 0.5;
      const b = near ? a + 1 : a;
      const steps = near ? [a + ' + ' + a + ' = ' + 2 * a + '.', b + ' is one more than ' + a + ', so ' + 2 * a + ' + 1 = ' + (a + b)] : ['Double ' + a + '.', a + ' + ' + a + ' = ' + 2 * a];
      return num('C105', a + ' + ' + b + ' = ?', a + b, { M18: near ? 2 * a : null, M12: a + b - 1 }, steps, { type: 'tenframe', a, b }, { a, b, op: '+' });
    },
    C106(r) {
      const x = r.int(1, 9), y = 10 - x, z = r.int(1, 9);
      const list = r.next() < 0.5 ? [x, z, y] : [x, y, z];
      return num('C106', list.join(' + ') + ' = ?', 10 + z, { M12: 9 + z }, ['Find two numbers that make 10: ' + x + ' + ' + y + ' = 10.', '10 + ' + z + ' = ' + (10 + z)], { type: 'addlist', xs: list }, { list, op: '+' });
    },
    C107(r) {
      const a = r.int(2, 12), c = r.int(a + 2, Math.min(20, a + 9));
      return num('C107', a + ' + ? = ' + c, c - a, { MP1: a + c }, ['Count on from ' + a + ' to ' + c + '.', c + ' − ' + a + ' = ' + (c - a)], { type: 'bar', whole: c, parts: [a, c - a], unknown: 1 }, { a: c, b: a, op: '−' });
    },
    C108(r) {
      const a = r.int(2, 9), b = r.int(1, 9), c = r.int(1, Math.min(9, a + b - 1));
      if (r.next() < 0.5) {
        const same = r.next() < 0.5;
        const d = same ? a + b - c : a + b - c + r.pick([-1, 1]);
        if (d < 0) return GEN.C108(r);
        const steps = [a + ' + ' + b + ' = ' + (a + b) + '.', c + ' + ' + d + ' = ' + (c + d) + '.', same ? 'Both sides are ' + (a + b) + ', so it is true.' : (a + b) + ' and ' + (c + d) + ' are not the same. So it is false.'];
        return textChoice('C108', 'Is ' + a + ' + ' + b + ' = ' + c + ' + ' + d + ' true or false?', same ? 'True' : 'False', [same ? 'False' : 'True'], steps, { type: 'pairsum', a, b, c, d }, r);
      }
      return num('C108', a + ' + ' + b + ' = ' + c + ' + ?', a + b - c, { ME1: a + b }, [a + ' + ' + b + ' = ' + (a + b) + '. Both sides must be ' + (a + b) + '.', (a + b) + ' − ' + c + ' = ' + (a + b - c)], { type: 'pairsum', a, b, c, d: '?' }, { a: a + b, b: c, op: '−' });
    },
    C109(r) {
      const t = r.int(1, 9), o = r.int(0, 9), n = 10 * t + o;
      if (r.next() < 0.5) return num('C109', 'How many tens are in ' + n + '?', t, { M07: o !== t ? o : null }, ['The left digit counts the tens.', n + ' is ' + t + ' tens and ' + o + ' ones. So there are ' + t + ' tens.'], { type: 'blocks', h: 0, t, o });
      return num('C109', t + ' tens and ' + o + ' ones. What number is that?', n, { M09: o ? null : String(t) }, [t + ' tens is ' + 10 * t + '.', 10 * t + ' + ' + o + ' = ' + n], { type: 'blocks', h: 0, t, o }, { a: 10 * t, b: o, op: '+' });
    },
    C110(r) {
      let a = r.int(10, 99), b = r.int(10, 99);
      if (r.next() < 0.4) b = Math.floor(a / 10) * 10 + r.int(0, 9);
      if (r.next() < 0.15) b = a;
      if (a !== b && r.next() < 0.4) {
        const big = Math.max(a, b), small = Math.min(a, b);
        return num('C110', 'Type the greater number: ' + a + ' or ' + b + '?', big, {}, ['Compare the tens first, then the ones.', big + ' > ' + small], { type: 'compare2', a, b }, { a, b });
      }
      return signItem('C110', String(a), String(b), signOf(a, b), {}, ['Compare the tens first, then the ones.', a + ' ' + signOf(a, b) + ' ' + b], { type: 'compare2', a, b });
    },
    C111(r) {
      const up = r.next() < 0.5, n = up ? r.int(10, 89) : r.int(20, 99), ans = up ? n + 10 : n - 10;
      return num('C111', (up ? '10 more than ' : '10 less than ') + n + ' is?', ans, { M1T: up ? n + 1 : n - 1 }, ['Only the tens digit changes.', n + (up ? ' + ' : ' − ') + '10 = ' + ans], { type: 'blocks', h: 0, t: Math.floor(n / 10), o: n % 10 }, { a: n, b: 10, op: up ? '+' : '−' });
    },
    C112(r) {
      if (r.next() < 0.5) {
        const n = r.int(11, 79), k = r.int(1, Math.floor((99 - n) / 10));
        const it = addItem('C112', n, 10 * k, 2);
        it.predicted.M1T = String(n + k);
        return it;
      }
      const n = r.int(11, 89), o = r.int(1, 9 - (n % 10) || 1);
      if ((n % 10) + o > 9) return GEN.C112(r);
      return addItem('C112', n, o, 2);
    },
    C113(r) {
      const a = 10 * r.int(2, 9), b = 10 * r.int(1, a / 10 - 1);
      const it = subItem('C113', a, b, 2);
      it.predicted.M1T = String(a - b / 10);
      return it;
    },
    C114(r) {
      const who = nameOf(r), thing = thingOf(r);
      if (r.next() < 0.5) {
        const a = r.int(3, 12), b = r.int(2, 20 - a);
        return num('C114', who + ' has ' + a + ' ' + thing + ' and finds ' + b + ' more. How many ' + thing + ' now?', a + b, { M14: a > b ? a - b : null }, ['Finding more makes the group bigger: add.', a + ' + ' + b + ' = ' + (a + b)], { type: 'bar', obj: OBJ[thing], whole: a + b, parts: [a, b], unknown: -1 }, { a, b, op: '+' });
      }
      const a = r.int(8, 20), b = r.int(2, a - 2);
      return num('C114', who + ' has ' + a + ' ' + thing + ' and gives away ' + b + '. How many are left?', a - b, { M14: a + b }, ['Giving some away leaves fewer: subtract.', a + ' − ' + b + ' = ' + (a - b)], { type: 'bar', obj: OBJ[thing], whole: a, parts: [b, a - b], unknown: 1 }, { a, b, op: '−' });
    },

    // ===== Grade 3 fractions =====
    F301(r) {
      const d = r.pick([2, 3, 4, 5, 6, 8]), n = r.int(1, d - 1);
      if (r.next() < 0.6) return num('F301', 'The bar has ' + d + ' equal parts. ' + n + (n === 1 ? ' is' : ' are') + ' shaded. What fraction is shaded? ?/' + d, n, { MF11: d - n }, ['The bottom number is how many equal parts: ' + d + '.', 'The top number is how many are shaded: ' + n], { type: 'fracbar', bars: [{ n, d, lab: '?/' + d }] }, { frac: [n, d] });
      return num('F301', 'What fraction is shaded? ' + n + '/?', d, { MF11: d - n }, ['Count all the equal parts in the whole.', 'There are ' + d + ' equal parts, so the bottom number is ' + d], { type: 'fracbar', bars: [{ n, d, lab: n + '/?' }] }, { frac: [n, d] });
    },
    F302(r) {
      const d = r.pick([2, 3, 4, 5, 6, 8]), n = r.int(1, d - 1);
      return num('F302', 'The line from 0 to 1 is cut into ' + d + ' equal jumps. What fraction is at the arrow? ?/' + d, n, { MF12: n + 1 }, ['Each jump is 1/' + d + '.', 'Count the jumps from 0 to the arrow: ' + n], { type: 'fracline', d, at: n }, { frac: [n, d] });
    },

    // ===== Grade 4 =====
    F401(r) {
      const n = r.int(10000, 999999), places = String(n).length, ds = String(n).split('').map(Number);
      let pos; do { pos = r.int(0, places - 1); } while (ds[pos] === 0);
      pos = askOnce(ds, pos, 0);
      if (pos < 0) return GEN.F401(r);
      const d = ds[pos], placeName = PLACES6[6 - places + pos], value = d * Math.pow(10, places - 1 - pos);
      return num('F401', 'What is the value of the ' + d + ' in ' + fmt(n) + '?', value, { M07: d }, ['The ' + d + ' is in the ' + placeName + ' place.', d + ' × ' + fmt(Math.pow(10, places - 1 - pos)) + ' = ' + fmt(value)], { type: 'pvbig', n, pos }, { big: true });
    },
    F402(r) {
      let a = r.int(10000, 999999), b;
      const k = r.int(0, 3);
      if (k === 0) b = a + r.pick([-1, 1]) * r.int(1, 99);
      else if (k === 1) b = a + r.pick([-1, 1]) * r.int(1, 9) * 1000;
      else if (k === 2) b = Number(String(a).slice(0, -1)); // fewer digits
      else b = r.int(10000, 999999);
      if (b < 1000) b = a + 10;
      if (a !== b && r.next() < 0.4) {
        const big = Math.max(a, b), small = Math.min(a, b);
        return num('F402', 'Type the greater number: ' + fmt(a) + ' or ' + fmt(b) + '?', big, {}, ['A whole number with more digits is bigger. Same number of digits? Compare from the left.', fmt(big) + ' > ' + fmt(small)], { type: 'pvbig2', a, b }, { a, b, big: true });
      }
      return signItem('F402', fmt(a), fmt(b), signOf(a, b), {}, ['A whole number with more digits is bigger. Same number of digits? Compare from the left.', fmt(a) + ' ' + signOf(a, b) + ' ' + fmt(b)], { type: 'pvbig2', a, b }, { na: a, nb: b });
    },
    F403(r) {
      const base = r.pick([1000, 10000]), n = base === 1000 ? r.int(1001, 99999) : r.int(10001, 999999);
      if (n % base === 0) return GEN.F403(r);
      const lo = Math.floor(n / base) * base, hi = lo + base, ans = roundTo(n, base), next = Math.floor((n % base) / (base / 10));
      return num('F403', 'Round ' + fmt(n) + ' to the nearest ' + fmt(base) + '.', ans, { M11: lo !== ans ? lo : null }, ['It is between ' + fmt(lo) + ' and ' + fmt(hi) + '.', 'The next digit is ' + next + ', so it rounds to ' + fmt(ans)], { type: 'numberline', from: lo, step: base / 10, marks: 11, arrowAt: (n - lo) / (base / 10) }, { big: true, n, base });
    },
    F404(r) {
      if (r.next() < 0.5) {
        let a, b; do { a = r.int(1000, 8999); b = r.int(1000, 9999 - a); } while ((a % 10) + (b % 10) < 10 && (Math.floor(a / 10) % 10) + (Math.floor(b / 10) % 10) < 10);
        return addItem('F404', a, b, 4);
      }
      let a, b; do { a = r.int(2000, 9999); b = r.int(1000, a - 100); } while (a % 10 >= b % 10 && Math.floor(a / 10) % 10 >= Math.floor(b / 10) % 10);
      return subItem('F404', a, b, 4);
    },
    F405(r) {
      const a = r.int(12, 999), b = r.int(3, 9);
      const parts = []; let rest = a, pv = 1;
      while (rest) { const d = rest % 10; if (d) parts.unshift(d * pv); rest = Math.floor(rest / 10); pv *= 10; }
      const prods = parts.map((p) => p * b);
      const steps = parts.map((p, i) => p + ' × ' + b + ' = ' + prods[i]).concat([prods.join(' + ') + ' = ' + a * b]);
      if (parts.length === 1) steps.pop();
      const side = String(a).split('').map((d) => String(Number(d) * b)).join('');
      return num('F405', a + ' × ' + b + ' = ?', a * b, { MX1: side, M15: a + b }, steps, { type: 'area', rows: [b], cols: parts }, { a, b, op: '×' });
    },
    F406(r) {
      const a = r.int(12, 99), b = r.int(12, 99);
      if (a % 10 === 0 || b % 10 === 0) return GEN.F406(r);
      const at = a - (a % 10), ao = a % 10, bt = b - (b % 10), bo = b % 10;
      const p = [at * bt, at * bo, ao * bt, ao * bo];
      const steps = [at + ' × ' + bt + ' = ' + p[0], at + ' × ' + bo + ' = ' + p[1], ao + ' × ' + bt + ' = ' + p[2], ao + ' × ' + bo + ' = ' + p[3], p.join(' + ') + ' = ' + a * b];
      return num('F406', a + ' × ' + b + ' = ?', a * b, { MX2: p[0] + p[3] }, steps, { type: 'area', rows: [at, ao], cols: [bt, bo] }, { a, b, op: '×' });
    },
    F407(r) {
      const b = r.int(3, 9), q = r.int(3, 12), rem = r.int(1, b - 1), a = b * q + rem;
      const steps = [b + ' × ' + q + ' = ' + b * q + '. One more group would be ' + b * (q + 1) + ', too many.', a + ' − ' + b * q + ' = ' + rem + ' left over.'];
      if (r.next() < 0.5) return num('F407', a + ' ÷ ' + b + ' = ? R ' + rem, q, { M18: q + 1 }, steps.concat(['So ' + a + ' ÷ ' + b + ' = ' + q + ' R ' + rem + ', and the quotient is ' + q]), { type: 'divgroups', groups: q, each: b, left: rem }, { divrem: [a, b, q, rem] });
      return num('F407', a + ' ÷ ' + b + ' = ' + q + ' R ?', rem, { MR1: rem + b <= a - b * (q - 1) ? rem + b : null }, steps.concat(['So ' + a + ' ÷ ' + b + ' = ' + q + ' R ' + rem]), { type: 'divgroups', groups: q, each: b, left: rem }, { divrem: [a, b, q, rem] });
    },
    F408(r) {
      const b = r.int(2, 9), q = r.int(12, Math.floor(999 / b)), a = b * q;
      const parts = []; let rest = q, pv = 1;
      while (rest) { const d = rest % 10; if (d) parts.unshift(d * pv); rest = Math.floor(rest / 10); pv *= 10; }
      let left = a; const steps = [];
      parts.forEach((p) => { steps.push(b + ' × ' + p + ' = ' + b * p + '. ' + left + ' − ' + b * p + ' = ' + (left - b * p) + '.'); left -= b * p; });
      steps.push((parts.length > 1 ? parts.join(' + ') + ' = ' + q + '. ' : '') + 'So ' + a + ' ÷ ' + b + ' = ' + q);
      const zeroMid = String(q).length === 3 && String(q)[1] === '0';
      return num('F408', a + ' ÷ ' + b + ' = ?', q, { M08: zeroMid ? String(q).replace('0', '') : null }, steps, { type: 'paper' }, { a, b, op: '÷' });
    },
    F409(r) {
      const n = r.pick([12, 15, 16, 18, 20, 21, 24, 27, 28, 30, 32, 35, 36, 40, 42, 45, 48, 54, 56, 60, 63, 64, 72]);
      const fs = []; for (let f = 2; f < n; f++) if (n % f === 0) fs.push(f);
      const f = r.pick(fs);
      if (r.next() < 0.5) return num('F409', n + ' = ' + f + ' × ?', n / f, { MN4: n - f }, ['How many groups of ' + f + ' make ' + n + '?', f + ' × ' + n / f + ' = ' + n + ', so ? = ' + n / f], { type: 'paper' }, { a: n, b: f, op: '÷' });
      const wrong = []; for (let w = 2; w < n && wrong.length < 12; w++) if (n % w) wrong.push(w);
      const pickW = []; while (pickW.length < 3) { const w = r.pick(wrong); if (!pickW.includes(w)) pickW.push(w); }
      const choices = [f].concat(pickW).map(String);
      for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
      return { skill: 'F409', format: 'choice', prompt: 'Which number is a factor of ' + n + '?', answer: String(f), choices, predicted: {}, steps: ['A factor divides ' + n + ' with nothing left over.', f + ' × ' + n / f + ' = ' + n + ', so ' + f + ' is a factor of ' + n + '.'], model: { type: 'paper' }, factorOf: n };
    },
    F410(r) {
      const n = r.int(4, 60);
      let f = 0; for (let k = 2; k * k <= n; k++) if (n % k === 0) { f = k; break; }
      const prime = !f;
      if (r.next() < 0.5) {
        const steps = prime ? ['Try 2, 3, 5 and 7. None of them divide ' + n + '.', n + ' has only two factors, 1 and ' + n + ', so it is prime.'] : [f + ' × ' + n / f + ' = ' + n + '.', n + ' has more factors than 1 and itself, so it is composite.'];
        return textChoice('F410', 'Is ' + n + ' prime or composite?', prime ? 'Prime' : 'Composite', [prime ? 'Composite' : 'Prime'], steps, { type: 'paper' }, r);
      }
      const small = prime ? n : f;
      return num('F410', 'What is the smallest factor of ' + n + ' that is bigger than 1?', small, {}, ['Try 2, then 3, then 5, then 7.', prime ? 'Nothing smaller works, so the smallest is ' + n : f + ' × ' + n / f + ' = ' + n + ', so the smallest is ' + f], { type: 'paper' }, { primeCheck: n });
    },
    F411(r) {
      const A = nameOf(r); let B = nameOf(r); while (B === A) B = nameOf(r);
      const thing = thingOf(r), a = r.int(3, 12), k = r.int(2, 9);
      if (r.next() < 0.6) return num('F411', A + ' has ' + a + ' ' + thing + '. ' + B + ' has ' + k + ' times as many. How many does ' + B + ' have?', a * k, { M15: a + k }, [k + ' times as many means ' + k + ' groups of ' + a + '.', k + ' × ' + a + ' = ' + a * k], { type: 'timesbar', obj: OBJ[thing], unit: a, k }, { a: k, b: a, op: '×' });
      return num('F411', B + ' has ' + a * k + ' ' + thing + '. That is ' + k + ' times as many as ' + A + '. How many does ' + A + ' have?', a, { M15: a * k - k }, [a * k + ' is ' + k + ' equal groups. Find one group.', a * k + ' ÷ ' + k + ' = ' + a], { type: 'timesbar', obj: OBJ[thing], unit: '?', k, total: a * k }, { a: a * k, b: k, op: '÷' });
    },
    F412(r) {
      if (r.next() < 0.7) {
        const s0 = r.int(1, 30), d = r.int(2, 12), seq = [0, 1, 2, 3].map((i) => s0 + i * d), last = seq[3];
        return num('F412', 'Rule: add ' + d + '. ' + seq.join(', ') + ', ?', last + d, { M12: last + d - 1 }, ['Each number is ' + d + ' more than the one before.', last + ' + ' + d + ' = ' + (last + d)], { type: 'paper' }, { a: last, b: d, op: '+' });
      }
      const s0 = r.int(1, 5), m = r.pick([2, 3]), seq = [0, 1, 2, 3].map((i) => s0 * Math.pow(m, i)), last = seq[3];
      return num('F412', 'Rule: multiply by ' + m + '. ' + seq.join(', ') + ', ?', last * m, { M15: last + m }, ['Each number is ' + m + ' times the one before.', last + ' × ' + m + ' = ' + last * m], { type: 'paper' }, { a: last, b: m, op: '×' });
    },
    F413(r) {
      const d = r.pick([2, 3, 4, 5, 6, 8, 10]), n = r.int(1, d - 1), k = r.int(2, 5);
      if (gcd(n, d) !== 1) return GEN.F413(r);
      return num('F413', n + '/' + d + ' = ?/' + d * k, n * k, { MF1: n + d * k - d }, [d + ' × ' + k + ' = ' + d * k + '. So each piece is cut into ' + k + ' smaller pieces. The top is multiplied by ' + k + ' too.', n + ' × ' + k + ' = ' + n * k], { type: 'fracbar', bars: [{ n, d }, { n: n * k, d: d * k, ask: true }] }, { a: n, b: k, op: '×' });
    },
    F414(r) {
      const pairs = [[2, 3], [2, 4], [3, 4], [2, 5], [4, 5], [3, 6], [4, 8], [2, 6], [5, 10], [3, 5], [4, 6], [6, 8]];
      const [b, d] = r.pick(pairs), a = r.int(1, b - 1), c = r.int(1, d - 1), L = lcm(b, d);
      if (gcd(a, b) !== 1 || gcd(c, d) !== 1) return GEN.F414(r);
      const A = a * L / b, Cc = c * L / d, ans = signOf(A, Cc);
      if (r.next() < 0.35) return num('F414', 'Make the bottoms match: ' + a + '/' + b + ' = ?/' + L, A, { MF1: a + L - b }, [b + ' × ' + L / b + ' = ' + L + '.', a + ' × ' + L / b + ' = ' + A], { type: 'fracbar', bars: [{ n: a, d: b }, { n: A, d: L, ask: true }] }, { a, b: L / b, op: '×' });
      const wrong = signOf(b, d) === '=' ? null : (b > d ? '>' : '<'); // "bigger bottom is bigger"
      return signItem('F414', a + '/' + b, c + '/' + d, ans, { MF2: a === c ? wrong : null }, ['Use the same bottom number: ' + a + '/' + b + ' = ' + A + '/' + L + ' and ' + c + '/' + d + ' = ' + Cc + '/' + L + '.', A + '/' + L + ' ' + ans + ' ' + Cc + '/' + L + ', so ' + a + '/' + b + ' ' + ans + ' ' + c + '/' + d], { type: 'fracbar', bars: [{ n: a, d: b }, { n: c, d }] }, { fa: [a, b], fb: [c, d] });
    },
    F415(r) {
      const d = r.int(3, 12), add = r.next() < 0.5;
      if (add) {
        const a = r.int(1, d - 2), b = r.int(1, d - 1 - a);
        if (r.next() < 0.35) return num('F415', a + '/' + d + ' + ' + b + '/' + d + ' = ' + (a + b) + '/?', d, { MF3: 2 * d }, ['The pieces are the same size, so the bottom number stays ' + d + '.', 'Only the pieces are counted: ' + a + ' + ' + b + ' = ' + (a + b) + ', and the bottom is still ' + d], { type: 'fracbar', bars: [{ n: a, d }, { n: b, d }, { n: a + b, d, lab: (a + b) + '/?' }] }, { frac: [a + b, d] });
        return num('F415', a + '/' + d + ' + ' + b + '/' + d + ' = ?/' + d, a + b, {}, ['Same-size pieces: count them.', a + ' + ' + b + ' = ' + (a + b)], { type: 'fracbar', bars: [{ n: a, d }, { n: b, d }, { n: a + b, d, ask: true }] }, { a, b, op: '+' });
      }
      const a = r.int(2, d - 1), b = r.int(1, a - 1);
      return num('F415', a + '/' + d + ' − ' + b + '/' + d + ' = ?/' + d, a - b, { M15: a + b <= 99 ? a + b : null }, ['Same-size pieces: take away ' + b + ' of them.', a + ' − ' + b + ' = ' + (a - b)], { type: 'fracbar', bars: [{ n: a, d, take: b }] }, { a, b, op: '−' });
    },
    F416(r) {
      const w = r.int(1, 5), d = r.pick([2, 3, 4, 5, 6, 8]), n = r.int(1, d - 1);
      if (r.next() < 0.6) return num('F416', w + ' ' + n + '/' + d + ' = ?/' + d, w * d + n, { MF4: w + n }, [w + ' whole' + (w > 1 ? 's are ' : ' is ') + w + ' × ' + d + ' = ' + w * d + ' ' + fracName(d, 2) + '.', w * d + ' + ' + n + ' = ' + (w * d + n)], { type: 'fracbar', bars: Array.from({ length: w }, () => ({ n: d, d })).concat([{ n, d }]) }, { a: w * d, b: n, op: '+' });
      return num('F416', (w * d + n) + '/' + d + ' = ' + w + ' ?/' + d, n, { MF4: w * d + n - w }, [d + ' × ' + w + ' = ' + w * d + ' makes ' + w + ' whole' + (w > 1 ? 's' : '') + '.', (w * d + n) + ' − ' + w * d + ' = ' + n], { type: 'fracbar', bars: Array.from({ length: w }, () => ({ n: d, d })).concat([{ n, d, lab: '?/' + d }]) }, { a: w * d + n, b: w * d, op: '−' });
    },
    F417(r) {
      const k = r.int(2, 6), d = r.int(3, 10), n = r.int(1, d - 1);
      return num('F417', k + ' × ' + n + '/' + d + ' = ?/' + d, k * n, { M15: k + n }, [k + ' groups of ' + n + '/' + d + '. The pieces stay ' + fracName(d, 2) + '.', k + ' × ' + n + ' = ' + k * n], { type: 'fracbar', bars: Array.from({ length: Math.min(k, 6) }, () => ({ n, d })) }, { a: k, b: n, op: '×' });
    },
    F418(r) {
      const v = r.int(0, 2);
      if (v === 0) { const t = r.int(1, 9); return num('F418', 'Write ' + t + '/10 as hundredths: ?/100', 10 * t, { MD4: t }, ['1 tenth is 10 hundredths.', t + ' × 10 = ' + 10 * t], { type: 'decgrid', hundredths: 10 * t }, { a: t, b: 10, op: '×' }); }
      if (v === 1) { const t = r.int(1, 8), h = r.int(1, 9); return num('F418', t + '/10 + ' + h + '/100 = ?/100', 10 * t + h, { MF6: t + h }, [t + '/10 = ' + 10 * t + '/100.', 10 * t + ' + ' + h + ' = ' + (10 * t + h)], { type: 'decgrid', hundredths: 10 * t + h }, { a: 10 * t, b: h, op: '+' }); }
      const n = r.int(1, 99), ans = dec(n, 2);
      return num('F418', 'Write ' + n + '/100 as a decimal.', ans, { MD1: n < 10 ? '0.' + n : null }, [n + ' hundredths: the last digit is in the hundredths place. That is two places after the point.', n + '/100 = ' + ans], { type: 'decgrid', hundredths: n }, { decimal: true, decVal: [n, 2] });
    },
    F419(r) {
      const x = r.int(1, 9), y = r.int(10, 99); // x tenths vs y hundredths
      const A = 10 * x, B = y, ans = signOf(A, B);
      const aS = dec(x, 1), bS = dec(y, 2);
      if (A === B) return GEN.F419(r);
      const longer = signOf(y, x) === '>' ? '<' : '>'; // "more digits is bigger": 0.4 vs 0.38 → <
      if (r.next() < 0.4) {
        const big = A > B ? aS : bS;
        return num('F419', 'Type the greater number: ' + aS + ' or ' + bS + '?', big, { MD2: A > B && y > x ? bS : null }, ['Write both as hundredths: ' + aS + ' = ' + decPad(A, 2) + '.', (A > B ? decPad(A, 2) + ' > ' + bS : bS + ' > ' + decPad(A, 2)) + ', so the greater number is ' + big], { type: 'decgrid2', a: A, b: B }, { decimal: true, decVal: [Math.max(A, B), 2] });
      }
      return signItem('F419', aS, bS, ans, { MD2: y > x ? longer : null }, ['Write both as hundredths: ' + aS + ' = ' + decPad(A, 2) + '.', decPad(A, 2) + ' ' + ans + ' ' + bS + ', so ' + aS + ' ' + ans + ' ' + bS], { type: 'decgrid2', a: A, b: B }, { na: A, nb: B });
    },

    // ===== Grade 5 =====
    F501(r) {
      const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 6), v = r.int(0, 3);
      if (v === 0) return num('F501', '(' + a + ' + ' + b + ') × ' + c + ' = ?', (a + b) * c, { MO1: a + b * c }, ['Parentheses first: ' + a + ' + ' + b + ' = ' + (a + b) + '.', (a + b) + ' × ' + c + ' = ' + (a + b) * c], { type: 'paper' }, { expr: '(' + a + '+' + b + ')*' + c });
      if (v === 1) return num('F501', c + ' × (' + a + ' + ' + b + ') = ?', c * (a + b), { MO1: c * a + b }, ['Parentheses first: ' + a + ' + ' + b + ' = ' + (a + b) + '.', c + ' × ' + (a + b) + ' = ' + c * (a + b)], { type: 'paper' }, { expr: c + '*(' + a + '+' + b + ')' });
      if (v === 2) { const big = a + b + c; return num('F501', big + ' − (' + a + ' + ' + b + ') = ?', c, { MO1: big - a + b }, ['Parentheses first: ' + a + ' + ' + b + ' = ' + (a + b) + '.', big + ' − ' + (a + b) + ' = ' + c], { type: 'paper' }, { expr: big + '-(' + a + '+' + b + ')' }); }
      return num('F501', a + ' + ' + b + ' × ' + c + ' = ?', a + b * c, { MO1: (a + b) * c }, ['Multiply before adding: ' + b + ' × ' + c + ' = ' + b * c + '.', a + ' + ' + b * c + ' = ' + (a + b * c)], { type: 'paper' }, { expr: a + '+' + b + '*' + c });
    },
    F502(r) {
      const k = r.int(1, 3), pow = Math.pow(10, k), v = r.int(0, 2);
      if (v === 0) { const n = r.int(2, 99); return num('F502', n + ' × ' + fmt(pow) + ' = ?', n * pow, { MD6: n * pow / 10 >= 1 ? n * pow / 10 : null }, ['× ' + fmt(pow) + ': every digit moves ' + k + ' place' + (k > 1 ? 's' : '') + ' to the left.', n + ' × ' + pow + ' = ' + n * pow], { type: 'paper' }, { a: n, b: pow, op: '×' }); }
      if (v === 1) {
        const dp = r.int(1, 2), X = r.int(11, 999), xs = dec(X, dp);
        if (xs.indexOf('.') < 0) return GEN.F502(r);
        const ansInt = X * pow, ans = dec(ansInt, dp);
        return num('F502', xs + ' × ' + fmt(pow) + ' = ?', ans, { MD3: decPad(X, dp) + '0'.repeat(k), MD6: dec(ansInt, dp + 1) }, ['× ' + fmt(pow) + ': every digit moves ' + k + ' place' + (k > 1 ? 's' : '') + ' to the left.', xs + ' × ' + fmt(pow) + ' = ' + ans], { type: 'paper' }, { decimal: true, decVal: [ansInt, dp] });
      }
      const n = r.int(2, 999), ans = dec(n, k);
      if (n % pow === 0) return GEN.F502(r);
      return num('F502', n + ' ÷ ' + fmt(pow) + ' = ?', ans, { MD6: dec(n, k > 1 ? k - 1 : k + 1) }, ['÷ ' + fmt(pow) + ': every digit moves ' + k + ' place' + (k > 1 ? 's' : '') + ' to the right.', n + ' ÷ ' + fmt(pow) + ' = ' + ans], { type: 'paper' }, { decimal: true, decVal: [n, k] });
    },
    F503(r) {
      const X = r.int(1001, 9999); // value in thousandths, 1.001 to 9.999
      const s = dec(X, 3);
      if (dpOf(s) < 3) return GEN.F503(r);
      const ds = String(X).padStart(4, '0').split('').map(Number); // [ones, tenths, hundredths, thousandths]
      const names = ['tenths', 'hundredths', 'thousandths'];
      if (r.next() < 0.5) {
        const p = r.int(0, 2);
        const other = ds[p === 0 ? 2 : 1];
        return num('F503', 'Which digit is in the ' + names[p] + ' place of ' + s + '?', ds[p + 1], { MD4: other !== ds[p + 1] && p < 2 ? other : null }, ['After the point: tenths, then hundredths, then thousandths.', 'The ' + names[p] + ' digit is ' + ds[p + 1]], { type: 'pvdec', s, pos: p }, { digitOf: [s, p] });
      }
      let p; do { p = r.int(0, 2); } while (ds[p + 1] === 0);
      p = askOnce(ds, p + 1, 1) - 1;
      if (p < 0) return GEN.F503(r);
      const val = dec(ds[p + 1], p + 1);
      return num('F503', 'What is the value of the ' + ds[p + 1] + ' in ' + s + '?', val, { M07: ds[p + 1] }, ['The ' + ds[p + 1] + ' is in the ' + names[p] + ' place.', ds[p + 1] + ' ' + fracName([10, 100, 1000][p], ds[p + 1]).replace('1000ths', 'thousandths') + ' = ' + val], { type: 'pvdec', s, pos: p }, { decimal: true, decVal: [ds[p + 1], p + 1] });
    },
    F504(r) {
      const A = r.int(1, 999), B = r.int(1, 999); // thousandths
      const aDp = r.pick([1, 2, 3]), bDp = 3;
      const Av = aDp === 1 ? Math.round(A / 100) * 100 : aDp === 2 ? Math.round(A / 10) * 10 : A;
      if (Av === 0 || Av === B || Av >= 1000) return GEN.F504(r);
      const aS = dec(Av, 3), bS = dec(B, 3), ans = signOf(Av, B);
      const lenA = dpOf(aS), lenB = dpOf(bS);
      const naive = lenA === lenB ? null : (lenA > lenB ? '>' : '<');
      if (r.next() < 0.4) {
        const big = Av > B ? aS : bS, other = Av > B ? bS : aS;
        return num('F504', 'Type the greater number: ' + aS + ' or ' + bS + '?', big, { MD2: dpOf(other) > dpOf(big) ? other : null }, ['Write both with three places: ' + decPad(Av, 3) + ' and ' + decPad(B, 3) + '.', 'Compare tenths, then hundredths, then thousandths. The greater number is ' + big], { type: 'pvdec2', a: aS, b: bS }, { decimal: true, decVal: [Math.max(Av, B), 3] });
      }
      return signItem('F504', aS, bS, ans, { MD2: naive }, ['Write both with three places: ' + decPad(Av, 3) + ' and ' + decPad(B, 3) + '.', decPad(Av, 3) + ' ' + ans + ' ' + decPad(B, 3) + ', so ' + aS + ' ' + ans + ' ' + bS], { type: 'pvdec2', a: aS, b: bS }, { na: Av, nb: B });
    },
    F505(r) {
      const X = r.int(1001, 9999), to = r.int(0, 2); // to: 0 whole, 1 tenth, 2 hundredth
      const unit = [1000, 100, 10][to], lo = Math.floor(X / unit) * unit, ans = roundTo(X, unit);
      if (X % unit === 0) return GEN.F505(r);
      const nextDigit = Math.floor((X % unit) / (unit / 10));
      const toName = ['whole number', 'tenth', 'hundredth'][to];
      return num('F505', 'Round ' + dec(X, 3) + ' to the nearest ' + toName + '.', dec(ans, 3), { M11: lo !== ans ? dec(lo, 3) : null }, ['It is between ' + decPad(lo / unit, to) + ' and ' + decPad(lo / unit + 1, to) + '.', 'The next digit is ' + nextDigit + ', so it rounds to ' + decPad(ans / unit, to)], { type: 'paper' }, { decimal: true, decVal: [ans, 3] });
    },
    F506(r) {
      const a = r.int(102, 999), b = r.int(12, 99);
      if (b % 10 === 0) return GEN.F506(r);
      const bo = b % 10, bt = b - bo;
      return num('F506', a + ' × ' + b + ' = ?', a * b, { MN5: a * bo + a * (bt / 10) }, [a + ' × ' + bo + ' = ' + a * bo, a + ' × ' + bt + ' = ' + a * bt, a * bo + ' + ' + a * bt + ' = ' + a * b], { type: 'area', rows: [a], cols: [bt, bo] }, { a, b, op: '×' });
    },
    F507(r) {
      const b = r.int(11, 49), q = r.int(12, 99), a = b * q;
      const qt = q - (q % 10), qo = q % 10;
      const steps = [b + ' × ' + qt + ' = ' + b * qt + '. ' + a + ' − ' + b * qt + ' = ' + (a - b * qt) + '.'];
      if (qo) steps.push(b + ' × ' + qo + ' = ' + b * qo + '. ' + (a - b * qt) + ' − ' + b * qo + ' = 0.');
      steps.push((qo ? qt + ' + ' + qo + ' = ' + q + '. ' : '') + 'So ' + a + ' ÷ ' + b + ' = ' + q);
      return num('F507', a + ' ÷ ' + b + ' = ?', q, { M08: qo === 0 ? q / 10 : null, M18: q - 1 }, steps, { type: 'paper' }, { a, b, op: '÷' });
    },
    F508(r) {
      const add = r.next() < 0.5, aDp = r.pick([1, 2]), bDp = aDp === 1 ? 2 : 1;
      let A = r.int(11, 999), B = r.int(11, 999); // in their own dp units
      const A2 = aDp === 2 ? A : A * 10, B2 = bDp === 2 ? B : B * 10; // hundredths
      if (!add && A2 <= B2) return GEN.F508(r);
      const res = add ? A2 + B2 : A2 - B2, ans = dec(res, 2);
      const aS = dec(A, aDp), bS = dec(B, bDp);
      if (dpOf(aS) !== aDp || dpOf(bS) !== bDp) return GEN.F508(r);
      // misconception: line up last digits (treat both as hundredths)
      const naive = add ? A + B : A - B;
      return num('F508', aS + (add ? ' + ' : ' − ') + bS + ' = ?', ans, { MD5: naive > 0 ? dec(naive, 2) : null }, ['Line up the points: ' + decPad(A2, 2) + (add ? ' + ' : ' − ') + decPad(B2, 2) + '.', decPad(A2, 2) + (add ? ' + ' : ' − ') + decPad(B2, 2) + ' = ' + decPad(res, 2) + (decPad(res, 2) !== ans ? ', which is ' + ans : '')], { type: 'deccol', a: decPad(A2, 2), b: decPad(B2, 2), op: add ? '+' : '−', res: decPad(res, 2) }, { decimal: true, decVal: [res, 2], dop: [A2, B2, add ? '+' : '−'] });
    },
    F509(r) {
      const v = r.int(0, 2);
      let x, xdp, y, ydp;
      if (v === 0) { x = r.int(2, 9); xdp = 0; y = r.int(1, 9); ydp = 1; }
      else if (v === 1) { x = r.int(1, 9); xdp = 1; y = r.int(1, 9); ydp = 1; }
      else { x = r.int(11, 99); xdp = 1; y = r.int(2, 9); ydp = 0; }
      const prod = x * y, dp = xdp + ydp, ans = dec(prod, dp);
      const xs = dec(x, xdp), ys = dec(y, ydp);
      if (dpOf(xs) !== xdp || dpOf(ys) !== ydp) return GEN.F509(r); // 4.0 would show as 4
      return num('F509', xs + ' × ' + ys + ' = ?', ans, { MD6: dp > 0 ? dec(prod, dp === 1 ? 2 : 1) : null }, ['Multiply as whole numbers: ' + x + ' × ' + y + ' = ' + prod + '.', 'There ' + (dp === 1 ? 'is 1 decimal place' : 'are ' + dp + ' decimal places') + ' in all, so ' + xs + ' × ' + ys + ' = ' + ans], { type: 'paper' }, { decimal: true, decVal: [prod, dp], dmul: [x, xdp, y, ydp] });
    },
    F510(r) {
      if (r.next() < 0.5) {
        const b = r.int(2, 9), q = r.int(11, 99), A = q * b; // tenths
        const xs = dec(A, 1), ans = dec(q, 1);
        if (dpOf(xs) !== 1 || dpOf(ans) !== 1) return GEN.F510(r);
        return num('F510', xs + ' ÷ ' + b + ' = ?', ans, { MD6: String(q) }, [xs + ' is ' + A + ' tenths. ' + A + ' ÷ ' + b + ' = ' + q + ' tenths.', xs + ' ÷ ' + b + ' = ' + ans], { type: 'paper' }, { decimal: true, decVal: [q, 1], ddiv: [A, 1, b, 0] });
      }
      const n = r.int(2, 9), y = r.pick([5, 2, 1]), per = 10 / y; // dividing by 0.5, 0.2, 0.1
      const ys = dec(y, 1);
      return num('F510', n + ' ÷ ' + ys + ' = ?', n * per, { MD7: dec(n * y, 1) }, ['How many ' + ys + 's fit in 1? ' + per + '.', n + ' × ' + per + ' = ' + n * per], { type: 'paper' }, { ddiv: [n * 10, 1, y, 1] });
    },
    F511(r) {
      const pairs = [[2, 3], [3, 4], [2, 5], [4, 6], [2, 7], [3, 5], [4, 5], [6, 8], [3, 8], [5, 6]];
      const [b, d] = r.pick(pairs), L = lcm(b, d), a = r.int(1, b - 1), c = r.int(1, d - 1);
      if (gcd(a, b) !== 1 || gcd(c, d) !== 1) return GEN.F511(r);
      const A = a * L / b, Cc = c * L / d, add = r.next() < 0.6 || A === Cc;
      if (add) return num('F511', a + '/' + b + ' + ' + c + '/' + d + ' = ?/' + L, A + Cc, { MF7: a + c }, ['Use ' + fracName(L, 2) + ': ' + a + '/' + b + ' = ' + A + '/' + L + ' and ' + c + '/' + d + ' = ' + Cc + '/' + L + '.', A + ' + ' + Cc + ' = ' + (A + Cc)], { type: 'fracbar', bars: [{ n: a, d: b }, { n: c, d }, { n: A + Cc, d: L, ask: true }] }, { a: A, b: Cc, op: '+' });
      const [hiN, hiD, loN, loD, H, Lo] = A > Cc ? [a, b, c, d, A, Cc] : [c, d, a, b, Cc, A];
      return num('F511', hiN + '/' + hiD + ' − ' + loN + '/' + loD + ' = ?/' + L, H - Lo, { MF7: hiN - loN > 0 ? hiN - loN : null }, ['Use ' + fracName(L, 2) + ': ' + hiN + '/' + hiD + ' = ' + H + '/' + L + ' and ' + loN + '/' + loD + ' = ' + Lo + '/' + L + '.', H + ' − ' + Lo + ' = ' + (H - Lo)], { type: 'fracbar', bars: [{ n: hiN, d: hiD }, { n: loN, d: loD }, { n: H - Lo, d: L, ask: true }] }, { a: H, b: Lo, op: '−' });
    },
    F512(r) {
      const b = r.int(2, 8), a = r.int(1, b - 1), thing = r.pick(['pizzas', 'pies', 'loaves of bread', 'melons']);
      if (r.next() < 0.5) return num('F512', a + ' ÷ ' + b + ' = ?/' + b, a, { MF8: b }, ['Sharing ' + a + (a === 1 ? ' whole' : ' wholes') + ' among ' + b + ' gives each a fraction.', a + ' ÷ ' + b + ' = ' + a + '/' + b + ', so the top is ' + a], { type: 'fracbar', obj: OBJ[thing], bars: Array.from({ length: a }, () => (a === 1 ? { n: 1, d: b, lab: '?/' + b } : { n: 1, d: b })) }, { frac: [a, b] });
      if (a === 1) return GEN.F512(r); // "1 loaves are shared": the story needs at least 2
      return num('F512', a + ' ' + thing + ' are shared equally by ' + b + ' friends. How much does each friend get? ?/' + b, a, { MF8: b }, ['Cut each of the ' + a + ' into ' + b + ' equal pieces. Each friend gets 1 piece from each.', 'That is ' + a + ' pieces of size 1/' + b + ', so ' + a + '/' + b + ' and the top is ' + a], { type: 'fracbar', obj: OBJ[thing], bars: Array.from({ length: a }, () => ({ n: 1, d: b })) }, { frac: [a, b] });
    },
    F513(r) {
      const b = r.int(2, 6), d = r.int(2, 6), a = r.int(1, b - 1), c = r.int(1, d - 1);
      if (r.next() < 0.3) { const whole = b * r.int(2, 6); return num('F513', a + '/' + b + ' of ' + whole + ' = ?', a * whole / b, { M15: a + whole }, ['Find 1/' + b + ' of ' + whole + ': ' + whole + ' ÷ ' + b + ' = ' + whole / b + '.', a + ' × ' + whole / b + ' = ' + a * whole / b], { type: 'fracbar', bars: [{ n: a, d: b }] }, { a, b: whole / b, op: '×' }); }
      return num('F513', a + '/' + b + ' × ' + c + '/' + d + ' = ?/' + b * d, a * c, { MF9: a * d !== a * c ? a * d : null }, ['Multiply the bottoms: ' + b + ' × ' + d + ' = ' + b * d + '.', 'Multiply the tops: ' + a + ' × ' + c + ' = ' + a * c], { type: 'fracarea', a, b, c, d }, { a, b: c, op: '×' });
    },
    F514(r) {
      const k = r.int(2, 8), n = r.int(2, 6);
      if (r.next() < 0.5) return num('F514', n + ' ÷ 1/' + k + ' = ?', n * k, { MD7: n % k === 0 ? n / k : null }, ['How many 1/' + k + ' pieces fit in 1 whole? ' + k + '.', n + ' × ' + k + ' = ' + n * k], { type: 'fracbar', bars: Array.from({ length: n }, () => ({ n: k, d: k })) }, { a: n, b: k, op: '×' });
      return num('F514', '1/' + k + ' ÷ ' + n + ' = 1/?', k * n, { MF10: k % n === 0 ? k / n : null }, ['Split the 1/' + k + ' piece into ' + n + ' equal parts. The pieces get smaller.', k + ' × ' + n + ' = ' + k * n], { type: 'fracbar', bars: [{ n: 1, d: k }, { n: 1, d: k * n, lab: '1/?' }] }, { a: k, b: n, op: '×' });
    },
    // ===== Phase 7: money and time =====
    MY01(r) {
      const c = r.pick(COINS), k = r.int(1, 4), v = c.v * k;
      return num('MY01', 'How many cents ' + (k === 1 ? 'is 1 ' + c.one : 'are ' + k + ' ' + c.many) + '?', v, { MY1: k === v ? null : k }, ['A ' + c.one + ' is worth ' + c.v + (c.v === 1 ? ' cent.' : ' cents.'), k === 1 ? '1 ' + c.one + ' is ' + v + (v === 1 ? ' cent.' : ' cents.') : 'Add ' + c.v + ' once for each coin. ' + Array(k).fill(c.v).join(' + ') + ' = ' + v], { type: 'coins', coins: Array(k).fill(c.v) });
    },
    MY02(r) {
      let coins, total;
      do { const n = r.int(2, 6); coins = Array.from({ length: n }, () => r.pick([25, 10, 10, 5, 5, 1, 1])).sort((x, y) => y - x); total = coins.reduce((a, x) => a + x, 0); } while (total > 99 || new Set(coins).size < 2);
      const steps = ['Start with the coin worth the most: ' + coins[0] + '.'];
      let run = coins[0];
      coins.slice(1).forEach((x) => { steps.push(run + ' + ' + x + ' = ' + (run + x)); run += x; });
      return num('MY02', 'How many cents are these coins worth?', total, { MY1: coins.length }, steps, { type: 'coins', coins });
    },
    MY03(r) {
      const name = r.pick(NAMES), thing = r.pick(['pencil', 'sticker', 'ruler', 'marker']), price = r.int(2, 9) * 5;
      if (r.next() < 0.5) { const have = r.int(price / 5 + 2, 19) * 5; return num('MY03', name + ' has ' + have + ' cents. A ' + thing + ' costs ' + price + ' cents. How many cents are left after ' + name + ' buys it?', have - price, { M14: have + price }, ['Buying it takes the price away.', have + ' − ' + price + ' = ' + (have - price)], { type: 'paper', scene: [{ coins: coinsFor(have) }, { obj: OBJ[thing], tag: price + '¢' }] }); }
      const more = r.int(2, 9) * 5; return num('MY03', name + ' has ' + price + ' cents and finds ' + more + ' cents more. How many cents does ' + name + ' have now?', price + more, { M14: Math.abs(price - more) || null }, ['Finding more money means we add.', price + ' + ' + more + ' = ' + (price + more)], { type: 'paper', scene: [{ coins: coinsFor(price) }, { op: '+' }, { coins: coinsFor(more) }] });
    },
    MY04(r) {
      const name = r.pick(NAMES), thing = r.pick(['book', 'toy car', 'juice', 'kite']);
      let price; do { price = r.int(3, 19) * 5; } while (price % 10 === 0 && r.next() < 0.5);
      const toTen = (10 - price % 10) % 10, next = price + toTen, rest = 100 - next, change = 100 - price;
      const digitWise = String((10 - Math.floor(price / 10)) * 10 + (10 - price % 10));
      const steps = toTen ? ['Count up to the next ten. ' + price + ' + ' + toTen + ' = ' + next, 'Then count up by tens to 100. ' + next + ' + ' + rest + ' = 100', 'Add the two jumps. ' + toTen + ' + ' + rest + ' = ' + change] : ['The price already ends in 0. Count up to 100. ' + price + ' + ' + rest + ' = 100', 'The change is the jump. 100 − ' + price + ' = ' + change];
      return num('MY04', 'A ' + thing + ' costs ' + price + ' cents. ' + name + ' pays 1 dollar. A dollar is 100 cents. How many cents of change does ' + name + ' get?', change, { MY2: digitWise !== String(change) ? digitWise : null }, steps, { type: 'paper', scene: [{ bills: [1] }, { obj: OBJ[thing], tag: price + '¢' }] });
    },
    TM01(r) { return clockItem('TM01', r.int(1, 12), r.pick([0, 30]), r); },
    TM02(r) { let m; do { m = r.int(1, 11) * 5; } while (m === 30); return clockItem('TM02', r.int(1, 12), m, r); },
    TM03(r) { let m; do { m = r.int(1, 59); } while (m % 5 === 0); return clockItem('TM03', r.int(1, 12), m, r); },
    TM04(r) {
      const h = r.int(1, 9), m = r.int(0, 11) * 5, d = r.int(3, 35) * 5, endT = h * 60 + m + d, eh = Math.floor(endT / 60), em = endT % 60;
      if (eh > 12) return GEN.TM04(r);
      const t = (hh, mm) => hh + ':' + String(mm).padStart(2, '0');
      const what = r.pick(['A movie', 'A swim lesson', 'A school play', 'A bus ride']);
      const H = Math.floor(d / 60), R = d % 60, mid = t(h + H, m);
      const steps = H ? (R ? ['From ' + t(h, m) + ' to ' + mid + ' is ' + (H === 1 ? '1 hour, or 60 minutes.' : H + ' hours. ' + H + ' × 60 = ' + 60 * H), 'From ' + mid + ' to ' + t(eh, em) + ' is ' + R + ' more minutes.', 'Add them. ' + 60 * H + ' + ' + R + ' = ' + d]
        : ['From ' + t(h, m) + ' to ' + t(eh, em) + ' is ' + (H === 1 ? '1 hour.' : H + ' hours.'), 'Each hour is 60 minutes. ' + H + ' × 60 = ' + d])
        : eh === h ? ['Both times are in the same hour, so look at the minutes.', em + ' − ' + m + ' = ' + d]
          : em === 0 ? ['It ends on the next hour. Count on from ' + t(h, m) + ' to ' + t(eh, 0) + '.', '60 − ' + m + ' = ' + d]
            : ['Count on to the next hour first. From ' + t(h, m) + ' to ' + t(eh, 0) + ' is ' + (60 - m) + ' minutes.', 'From ' + t(eh, 0) + ' to ' + t(eh, em) + ' is ' + em + ' more minutes.', 'Add them. ' + (60 - m) + ' + ' + em + ' = ' + d];
      const asHundreds = (eh * 100 + em) - (h * 100 + m);
      return num('TM04', what + ' starts at ' + t(h, m) + '. It ends at ' + t(eh, em) + '. How many minutes long is it?', d, { MT4: asHundreds !== d ? asHundreds : null }, steps, { type: 'clock2', h, m, eh, em });
    },
    // ===== Money & Wealth Adventures: the math of money =====
    FN01(r) {
      const n = r.int(2, 9), name = r.pick(NAMES); let p = r.int(2, 9);
      if (r.next() < 0.5) {
        const thing = r.pick(['melon', 'notebook', 'kite', 'ball']);
        return num('FN01', 'A ' + thing + ' costs $' + p + '. How much do ' + n + ' ' + thing + 's cost?', n * p, { M15: n + p }, [n + ' ' + thing + 's at $' + p + ' each is ' + n + ' groups of ' + p + '.', n + ' × ' + p + ' = ' + n * p], { type: 'paper', scene: [{ obj: OBJ[thing], n, tag: '$' + p }] });
      }
      if (p > 5) p -= 4; // a cup of lemonade costs $2 to $5, as in the profit questions
      return num('FN01', name + ' sells ' + n + ' cups of lemonade at $' + p + ' each. How many dollars come in?', n * p, { M15: n + p }, ['Money that comes in is called revenue.', n + ' × ' + p + ' = ' + n * p], { type: 'paper', scene: [{ obj: 'lemonade', n, tag: '$' + p }] });
    },
    FN02(r) {
      const n = r.pick([5, 6, 8, 10, 12, 15, 20]), p = r.int(2, 5), c = r.int(1, p - 1), R = n * p, C = n * c;
      const e = r.next() < 0.5 ? 0 : r.int(2, Math.max(2, Math.min(9, R - C - 1)));
      const P = R - C - e;
      if (P <= 0) return GEN.FN02(r);
      const name = r.pick(NAMES);
      const prompt = name + ' sells ' + n + ' cups of lemonade at $' + p + ' each. Each cup costs $' + c + ' to make.' + (e ? ' The sign cost $' + e + '.' : '') + ' What is the profit in dollars?';
      const steps = ['Revenue: ' + n + ' × ' + p + ' = ' + R, 'Cost of the cups: ' + n + ' × ' + c + ' = ' + C, e ? 'Profit: ' + R + ' − ' + C + ' − ' + e + ' = ' + P : 'Profit: ' + R + ' − ' + C + ' = ' + P];
      const pred = { MW1: R, MW3: R + C + e };
      if (e) pred.MW2 = R - C;
      return num('FN02', prompt, P, pred, steps, { type: 'paper', scene: [{ obj: 'lemonade', n, tag: '$' + p }, { obj: 'lemon', tag: '$' + c }].concat(e ? [{ obj: 'placard', tag: '$' + e }] : []) });
    },
    FN04(r) {
      const w = r.int(2, 9), k = r.int(2, 9), have = r.int(0, 4) * 5, goal = have + w * k, name = r.pick(NAMES), thing = r.pick(['game', 'bike bell', 'book set', 'kite']);
      const need = goal - have;
      const prompt = name + ' wants a ' + thing + ' that costs $' + goal + '.' + (have ? ' ' + name + ' has saved $' + have + '.' : '') + ' ' + name + ' saves $' + w + ' each week. How many weeks until ' + name + ' has enough?';
      const steps = have ? ['Still needed: ' + goal + ' − ' + have + ' = ' + need, 'Weeks: ' + need + ' ÷ ' + w + ' = ' + k] : ['Weeks: ' + goal + ' ÷ ' + w + ' = ' + k];
      const pred = {}; if (have) pred.MN6 = need;
      return num('FN04', prompt, k, pred, steps, { type: 'paper', scene: [{ obj: OBJ[thing], tag: '$' + goal }].concat(have ? [{ obj: 'jar', tag: '$' + have }] : []).concat([{ obj: 'calendar', tag: '+$' + w }]) });
    },
    FN05(r) {
      const T = r.pick([4, 5, 10]), k = r.int(1, T - 1), m = r.int(2, 9), P = T * m, name = r.pick(NAMES);
      const prompt = 'A lemonade company is split into ' + T + ' equal shares. ' + name + ' owns ' + k + ' of them. The company makes $' + P + ' profit. How many dollars is ' + name + '\u2019s part?';
      const steps = ['Each share gets ' + P + ' ÷ ' + T + ' = ' + m, k + (k === 1 ? ' share gets ' : ' shares get ') + k + ' × ' + m + ' = ' + k * m];
      return num('FN05', prompt, k * m, { MW5: P, M15: k + m }, steps, { type: 'paper', scene: [{ obj: 'lemonade' }, { shares: T, mine: k }, { obj: 'money-bag', tag: '$' + P }] });
    },
    FN07(r) {
      const A = r.int(1, 9) * 100, a = A / 10, A1 = A + a, b = A1 / 10, A2 = A1 + b, name = r.pick(NAMES);
      const intro = name + ' puts $' + A + ' in a savings jar. Each year the jar grows by one tenth of what is in it.';
      const steps = ['Year 1: one tenth of ' + A + ' is ' + a + '. ' + A + ' + ' + a + ' = ' + A1, 'Year 2: one tenth of ' + A1 + ' is ' + b + '. ' + A1 + ' + ' + b + ' = ' + A2];
      if (r.next() < 0.35) return num('FN07', intro + ' How many dollars does the jar grow in year 2?', b, { MW4: a }, steps.concat(['Growth in year 2: ' + A2 + ' − ' + A1 + ' = ' + b]), { type: 'paper', scene: [{ obj: 'jar', tag: '$' + A }] });
      return num('FN07', intro + ' How many dollars are in the jar after 2 years?', A2, { MW4: A + 2 * a }, steps, { type: 'paper', scene: [{ obj: 'jar', tag: '$' + A }] });
    },
    FN03(r) {
      // dollars and cents: written with a decimal point, two places for the cents
      const a = r.int(105, 899), b = r.int(105, 899), add = r.next() < 0.5, name = r.pick(NAMES);
      if (add) {
        if (a + b > 999) return GEN.FN03(r);
        return num('FN03', 'A pen costs $' + money(a) + ' and a pad costs $' + money(b) + '. How many dollars for both?', dec(a + b, 2), {}, ['Line up the decimal points: dollars with dollars, cents with cents.', money(a) + ' + ' + money(b) + ' = ' + money(a + b)], { type: 'paper', scene: [{ obj: 'pen', tag: '$' + money(a) }, { obj: 'pad', tag: '$' + money(b) }] }, { decimal: true });
      }
      const pay = (Math.floor(a / 100) + 1 + r.int(0, 3)) * 100;
      return num('FN03', name + ' pays $' + money(pay) + ' for a book that costs $' + money(a) + '. How many dollars of change?', dec(pay - a, 2), {}, ['Line up the decimal points: dollars with dollars, cents with cents.', money(pay) + ' − ' + money(a) + ' = ' + money(pay - a)], { type: 'paper', scene: [{ bills: billsFor(pay / 100) }, { obj: 'book', tag: '$' + money(a) }] }, { decimal: true });
    },
    FN06(r) {
      // unit price: the price of one, from a pack price
      const n = r.pick([2, 3, 4, 5, 6, 8, 10]), u = r.int(2, 19) * 5, P = n * u, thing = r.pick(['pencils', 'stickers', 'erasers']);
      if (r.next() < 0.3) {
        let n2, u2; do { n2 = r.pick([2, 3, 4, 5, 6, 8, 10]); u2 = r.int(2, 19) * 5; } while (n2 === n || u2 === u);
        const P2 = n2 * u2, cheaper = u < u2 ? 'Pack A' : 'Pack B';
        return textChoice('FN06', 'Pack A has ' + n + ' ' + thing + ' for $' + money(P) + '. Pack B has ' + n2 + ' ' + thing + ' for $' + money(P2) + '. Which pack costs less for one?', cheaper, [cheaper === 'Pack A' ? 'Pack B' : 'Pack A'], ['Pack A: ' + money(P) + ' ÷ ' + n + ' = ' + money(u), 'Pack B: ' + money(P2) + ' ÷ ' + n2 + ' = ' + money(u2), 'The smaller price for one is the better buy.'], { type: 'paper', scene: [{ label: 'A', obj: OBJ[thing], n, tag: '$' + money(P) }, { label: 'B', obj: OBJ[thing], n: n2, tag: '$' + money(P2) }] }, r);
      }
      return num('FN06', n + ' ' + thing + ' cost $' + money(P) + '. How many dollars is one?', dec(u, 2), {}, ['One costs the pack price divided by how many.', money(P) + ' ÷ ' + n + ' = ' + money(u)], { type: 'paper', scene: [{ obj: OBJ[thing], n, tag: '$' + money(P) }] }, { decimal: true });
    },
    FN08(r) {
      // read a price line: prices on a grid, week by week; going up is never guaranteed
      const prices = priceWeeks(r), w = (k) => prices[k - 1];
      const ups = [1, 2, 3].filter((k) => w(k + 1) > w(k)), downs = [1, 2, 3].filter((k) => w(k + 1) < w(k));
      const model = { type: 'priceline', prices };
      if (ups.length && r.next() < 0.5) { const k = r.pick(ups); return num('FN08', 'Look at week ' + k + ' and week ' + (k + 1) + '. How many dollars did the price go up?', w(k + 1) - w(k), { MW6: w(k + 1) }, ['Week ' + k + ': ' + w(k) + '. Week ' + (k + 1) + ': ' + w(k + 1) + '.', w(k + 1) + ' − ' + w(k) + ' = ' + (w(k + 1) - w(k))], model); }
      if (downs.length && r.next() < 0.6) { const k = r.pick(downs); return num('FN08', 'Look at week ' + k + ' and week ' + (k + 1) + '. How many dollars did the price go down?', w(k) - w(k + 1), { MW6: w(k + 1) }, ['Week ' + k + ': ' + w(k) + '. Week ' + (k + 1) + ': ' + w(k + 1) + '.', w(k) + ' − ' + w(k + 1) + ' = ' + (w(k) - w(k + 1))], model); }
      const hi = Math.max(...prices), wk = prices.indexOf(hi) + 1;
      return num('FN08', 'In which week was the price highest?', wk, { MW7: hi }, ['The highest point is ' + hi + ' dollars.', 'That point is above week ' + wk + '. So the week is ' + wk + '.'], model);
    },
    // ===== Data and graphs: things the class sorted, counted on a chart; every number comes from here =====
    DA01(r) {
      const cats = dataCats(r, 3, 2, 9, 20), [A, B, C] = cats, total = A.n + B.n + C.n, model = { type: 'tally', cats };
      const big = cats.filter((x) => x.n >= 6), k = r.next();
      if (big.length && k < 0.34) {
        const X = r.pick(big), other = cats.find((y) => y !== X && y.n !== X.n);
        return num('DA01', 'How many ' + X.t + ' are there?', X.n, { DG1: other ? other.n : null }, ['Find the row for the ' + X.t + '. One group of 5 marks and ' + (X.n - 5) + ' more.', '5 + ' + (X.n - 5) + ' = ' + X.n], model);
      }
      if (k < 0.67) return num('DA01', 'How many things are there in all?', total, { DG3: A.n + B.n, DG1: C.n }, ['Read every row: ' + A.n + ', ' + B.n + ' and ' + C.n + '.', A.n + ' + ' + B.n + ' = ' + (A.n + B.n), (A.n + B.n) + ' + ' + C.n + ' = ' + total], model);
      const [hi, lo] = pickPair(r, cats);
      return num('DA01', 'Compare the ' + hi.t + ' and the ' + lo.t + '. How many more ' + hi.t + ' are there?', hi.n - lo.n, { M14: hi.n + lo.n, DG1: hi.n }, ['There are ' + hi.n + ' ' + hi.t + ' and ' + lo.n + ' ' + lo.t + '.', hi.n + ' − ' + lo.n + ' = ' + (hi.n - lo.n)], model);
    },
    DA02(r) {
      const cats = dataCats(r, 4, 2, 12, 40), pic = r.next() < 0.4, model = { type: pic ? 'picto' : 'bargraph', cats, scale: 1, max: 12 };
      const [hi, lo] = pickPair(r, cats), k = r.next();
      const read = 'There are ' + hi.n + ' ' + hi.t + ' and ' + lo.n + ' ' + lo.t + '.';
      if (k < 0.4) return num('DA02', 'Compare the ' + hi.t + ' and the ' + lo.t + '. How many more ' + hi.t + ' are there?', hi.n - lo.n, { M14: hi.n + lo.n, DG1: hi.n }, [read, hi.n + ' − ' + lo.n + ' = ' + (hi.n - lo.n)], model);
      if (k < 0.75) return num('DA02', 'Put the ' + hi.t + ' and the ' + lo.t + ' together. How many is that?', hi.n + lo.n, { DG1: hi.n, M14: hi.n - lo.n }, [read, hi.n + ' + ' + lo.n + ' = ' + (hi.n + lo.n)], model);
      return num('DA02', 'Compare the ' + hi.t + ' and the ' + lo.t + '. How many fewer ' + lo.t + ' are there?', hi.n - lo.n, { M14: hi.n + lo.n, DG1: lo.n }, [read, hi.n + ' − ' + lo.n + ' = ' + (hi.n - lo.n)], model);
    },
    DA03(r) {
      const s = r.pick([2, 5, 10]), pic = r.next() < 0.5, half = pic && s !== 5;
      // each value is a whole number of pictures or spaces, or (pictures, scale 2 or 10) a half picture more
      const cats = dataCats(r, 4, 2, pic ? 7 : 8, 99).map((x) => ({ t: x.t, k: x.n, h: half && r.next() < 0.4 ? 1 : 0 }));
      cats.forEach((x) => { x.n = x.k * s + x.h * s / 2; });
      if (new Set(cats.map((x) => x.n)).size < cats.length) cats.forEach((x, i) => { x.k = i + 2; x.h = 0; x.n = x.k * s; });
      const model = { type: pic ? 'picto' : 'bargraph', cats, scale: s, max: 8 * s };
      const unit = pic ? 'picture' : 'space';
      const how = (X) => X.h ? [X.k + ' × ' + s + ' = ' + X.k * s, X.k * s + ' + ' + s / 2 + ' = ' + X.n] : [X.k + ' × ' + s + ' = ' + X.n];
      const key = pic ? 'The key says each picture stands for ' + s + '.' : 'Each space on the scale stands for ' + s + '.';
      if (r.next() < 0.5) {
        const X = r.pick(cats), pre = X.h ? 'There are ' + X.k + ' whole pictures and half a picture. Half a picture is ' + s / 2 + '.' : 'There are ' + X.k + ' ' + unit + 's for the ' + X.t + '.';
        return num('DA03', 'How many ' + X.t + ' are there?', X.n, { DG2: X.k + X.h, DG1: cats.find((y) => y !== X).n }, [key, pre].concat(how(X)), model);
      }
      const [hi, lo] = pickPair(r, cats), d = hi.n - lo.n;
      const pred = { DG2: (hi.k + hi.h) - (lo.k + lo.h), M14: hi.n + lo.n };
      return num('DA03', 'Compare the ' + hi.t + ' and the ' + lo.t + '. How many more ' + hi.t + ' are there?', d, pred, [key, 'For the ' + hi.t + ': ' + how(hi).pop(), 'For the ' + lo.t + ': ' + how(lo).pop(), hi.n + ' − ' + lo.n + ' = ' + d], model);
    },
    MS06(r) {
      const [big, small, f, one] = r.pick(UNIT_PAIRS), time = small === 'minutes' || small === 'seconds';
      const table = r.next() < 0.5, k = table ? r.int(4, 9) : r.int(2, 9), A = k * f;
      const pred = { MM4: k + f, MM5: !time && f !== 100 ? k * 100 : null, MT4: time ? k * 100 : null };
      if (table) return num('MS06', 'The table shows ' + big + ' and ' + small + '. How many ' + small + ' are ' + k + ' ' + big + '?', A, pred, ['Each row adds ' + f + ' more ' + small + '.', k + ' × ' + f + ' = ' + A], { type: 'convtable', big, small, f, k });
      return num('MS06', 'How many ' + small + ' are in ' + k + ' ' + big + '?', A, pred, ['1 ' + one + ' is ' + f + ' ' + small + '.', k + ' × ' + f + ' = ' + A], { type: 'paper' });
    },
    DA04(r) {
      const t = r.pick(['leaves', 'shells']), cm = r.next() < 0.5, unit = cm ? 'centimeters' : 'inches', lo = r.int(2, 6), hi = lo + 6;
      let counts;
      do { counts = Array.from({ length: 7 }, () => r.int(0, 4)); } while (counts.filter((c) => c).length < 4 || counts.reduce((a, b) => a + b, 0) > 16 || !counts[0] || !counts[6]);
      const at = (v) => counts[v - lo], vals = counts.map((c, i) => lo + i), model = { type: 'lineplot', lo, hi, counts, unit, t };
      const k = r.next(), sum = (vs) => vs.map(at).filter((c) => c);
      const many = vals.filter((x) => at(x) >= 2 && at(x) !== x);
      if (k < 0.3 && many.length) {
        const v = r.pick(many);
        return num('DA04', 'How many ' + t + ' are ' + v + ' ' + unit + ' long?', at(v), { DG6: v }, ['Find ' + v + ' on the line.', 'Count the X marks above ' + v + '. There are ' + at(v) + '.'], model);
      }
      if (k < 0.55) return num('DA04', 'How many ' + unit + ' longer is the longest one than the shortest one?', hi - lo, { M14: hi + lo, DG6: at(hi) }, ['The longest is ' + hi + ' ' + unit + '. The shortest is ' + lo + ' ' + unit + '.', hi + ' − ' + lo + ' = ' + (hi - lo)], model);
      if (k < 0.8) {
        const cut = r.pick(vals.slice(1, 5).filter((c) => sum(vals.filter((x) => x > c)).length >= 2)), above = vals.filter((x) => x > cut && at(x)), parts = above.map(at), S = parts.reduce((a, b) => a + b, 0);
        if (cut !== undefined) return num('DA04', 'How many ' + t + ' are longer than ' + cut + ' ' + unit + '?', S, { DG3: S - parts[parts.length - 1], DG6: cut }, ['Look at the marks above ' + above.join(', ').replace(/, (\d+)$/, ' and $1') + '.', parts.join(' + ') + ' = ' + S], model);
      }
      const parts = sum(vals), T = parts.reduce((a, b) => a + b, 0);
      return num('DA04', 'How many ' + t + ' were measured in all?', T, { DG3: T - parts[parts.length - 1] }, ['Count the X marks above every number.', parts.join(' + ') + ' = ' + T], model);
    },
    DA05(r) {
      const t = r.pick(['leaves', 'shells']), w = r.int(1, 3), qlo = 4 * w, qhi = qlo + 8;
      let counts;
      do { counts = Array.from({ length: 9 }, () => (r.next() < 0.35 ? 0 : r.int(1, 3))); } while (counts.filter((c) => c).length < 4 || counts.reduce((a, b) => a + b, 0) > 16 || !counts[0] || !counts[8]);
      const at = (q) => counts[q - qlo], qs = counts.map((c, i) => qlo + i), model = { type: 'lineplot', lo: qlo, hi: qhi, counts, unit: 'inches', t, q: 4 }, k = r.next();
      const many = qs.filter((q) => at(q) >= 2 && q % 4);
      if (k < 0.4 && many.length) {
        const q = r.pick(many), L = quarterName(q);
        return num('DA05', 'How many ' + t + ' are ' + L + ' inches long?', at(q), { DG6: q % 4 }, ['Find ' + L + ' on the line. Each mark is one quarter.', 'Count the X marks above ' + L + '. There are ' + at(q) + '.'], model);
      }
      const cut = qlo + 4, above = qs.filter((q) => q > cut && at(q)), parts = above.map(at), S = parts.reduce((a, b) => a + b, 0);
      if (k < 0.75 && parts.length >= 2) return num('DA05', 'How many ' + t + ' are longer than ' + quarterName(cut) + ' inches?', S, { DG3: S - parts[parts.length - 1] }, ['Look at the marks to the right of ' + quarterName(cut) + '.', parts.join(' + ') + ' = ' + S], model);
      const all = qs.map(at).filter((c) => c), T = all.reduce((a, b) => a + b, 0);
      return num('DA05', 'How many ' + t + ' were measured in all?', T, { DG3: T - all[all.length - 1] }, ['Count the X marks above every mark.', all.join(' + ') + ' = ' + T], model);
    },
    DA06(r) {
      const t = r.pick(['leaves', 'shells']), qlo = r.int(1, 3), qhi = qlo + r.int(5, 7);
      let counts;
      do { counts = Array.from({ length: qhi - qlo + 1 }, () => (r.next() < 0.3 ? 0 : r.int(1, 4))); } while (!counts[0] || !counts[counts.length - 1] || counts.filter((c) => c).length < 4);
      const at = (q) => counts[q - qlo], model = { type: 'lineplot', lo: qlo, hi: qhi, counts, unit: 'inches', t, q: 4 }, H = quarterName(qhi), L = quarterName(qlo);
      if (r.next() < 0.5) {
        const steps = [];
        if (qhi > 4) steps.push(H + ' is ' + qhi + ' quarters: ' + Math.floor(qhi / 4) + ' × 4 = ' + 4 * Math.floor(qhi / 4) + ', ' + 4 * Math.floor(qhi / 4) + ' + ' + qhi % 4 + ' = ' + qhi);
        else steps.push('The longest is ' + H + ' inch, ' + qhi + ' quarters.');
        steps.push('The shortest is ' + L + ' inch, ' + qlo + ' quarters.', qhi + ' − ' + qlo + ' = ' + (qhi - qlo));
        return num('DA06', 'Find the longest and the shortest. How much longer is the longest? Write it in quarters: ?/4 inch', qhi - qlo, { M14: qhi + qlo, MF4: qhi > 4 && qhi % 4 ? Math.floor(qhi / 4) + qhi % 4 - qlo : null }, steps, model);
      }
      const q = r.pick(counts.map((c, i) => qlo + i).filter((x) => at(x) >= 2 && x < 4)), n = q ? at(q) : 0;
      if (!q) return GEN.DA06(r);
      return num('DA06', 'Take the ' + t + ' that are ' + quarterName(q) + ' inch long. Put them end to end. How long is that? Write it in quarters: ?/4 inch', n * q, { M15: n + q, DG6: n }, ['There are ' + n + ' ' + t + ' that are ' + q + '/4 inch long.', n + ' × ' + q + ' = ' + n * q], model);
    },
    DA07(r) {
      for (let tries = 0; tries < 200; tries++) {
        const counts = [r.int(0, 4), r.int(1, 4), r.int(0, 4), r.int(1, 3)], n = counts.reduce((a, b) => a + b, 0);
        const T = counts.reduce((a, c, i) => a + c * (i + 1), 0);
        if (n < 4 || n > 10 || T % n || !counts[0] && !counts[2]) continue;
        const parts = counts.map((c, i) => [c, i + 1]).filter(([c]) => c), A = T / n, model = { type: 'lineplot', lo: 1, hi: 4, counts, unit: 'liters', t: 'jars', q: 4 };
        return num('DA07', 'Zuri filled ' + n + ' jars with water. The line plot shows how much each jar holds. She shares all the water equally among the ' + n + ' jars. How much does each jar hold? ?/4 liter', A, { DG7: T },
          ['Write each amount in quarters: ' + parts.map(([c, v]) => c + ' × ' + v + ' = ' + c * v).join(', ') + '.', parts.map(([c, v]) => c * v).join(' + ') + ' = ' + T, T + ' ÷ ' + n + ' = ' + A], model);
      }
      return GEN.DA07(r);
    },
    GE05(r) {
      const k = r.next();
      if (k < 0.45) {
        const q = r.pick(Object.keys(QUADS)), Q = QUADS[q];
        return textChoice('GE05', 'What is the best name for this quadrilateral?', q, Object.keys(QUADS).filter((x) => x !== q), ['It has 4 sides. ' + Q.sides, Q.why], { type: 'quad', kind: q }, r);
      }
      if (k < 0.75) {
        const [prompt, ans, why] = r.pick(QUAD_FACTS);
        return textChoice('GE05', prompt, ans, [ans === 'Yes' ? 'No' : 'Yes'], ['Think about what each shape must have.', why], { type: 'paper' }, r);
      }
      const q = r.pick(['square', 'rectangle', 'trapezoid', 'rhombus']), Q = QUADS[q];
      if (r.next() < 0.5) return num('GE05', 'How many right angles does this ' + q + ' have?', Q.right, { M15: Q.right + 1 }, ['Look for square corners.', 'This ' + q + ' has ' + Q.right + ' square corners.'], { type: 'quad', kind: q });
      return num('GE05', 'How many pairs of parallel sides does this ' + q + ' have?', Q.par, { M15: Q.par + 2 }, ['Parallel sides never meet, like train tracks.', 'This ' + q + ' has ' + Q.par + ' pairs of parallel sides.'], { type: 'quad', kind: q });
    },
    GE08(r) {
      const sh = r.pick(Object.keys(SYM)), n = SYM[sh];
      if (r.next() < 0.35) {
        const yes = r.next() < 0.5;
        return textChoice('GE08', 'Is the dashed line a line of symmetry?', yes ? 'Yes' : 'No', [yes ? 'No' : 'Yes'], ['Fold the shape on the dashed line in your mind.', yes ? 'The two halves match, so it is a line of symmetry.' : 'The two halves do not match, so it is not a line of symmetry.'], { type: 'sym', kind: sh === 'parallelogram' ? 'rectangle' : sh, line: yes ? 'yes' : 'no' }, r);
      }
      return num('GE08', 'How many lines of symmetry does this ' + sh + ' have?', n, { M15: n + 1, M14: n ? n * 2 : null }, ['A line of symmetry folds the shape into two matching halves.', n ? 'This ' + sh + ' has ' + n + ' such lines.' : 'No fold makes two matching halves, so it has 0.'], { type: 'sym', kind: sh });
    },
    MS10(r) {
      const [big, small, f, one] = r.pick(UNIT_PAIRS), k = r.next();
      if (k < 0.4) {
        const n = r.int(2, 9), S0 = n * f;
        return num('MS10', 'How many ' + big + ' are ' + S0 + ' ' + small + '?', n, { MM6: S0 * f <= 99999 ? S0 * f : null, M15: S0 - f > 0 ? S0 - f : null }, [f + ' ' + small + ' make 1 ' + one + '.', S0 + ' ÷ ' + f + ' = ' + n], { type: 'paper' });
      }
      if (k < 0.7) {
        const n = r.int(2, 6), extra = f === 1000 ? r.pick([100, 250, 500, 750]) : r.int(1, f - 1 > 9 ? 9 : f - 1), T = n * f + extra;
        if (f < 3) return GEN.MS10(r);
        return num('MS10', 'How many ' + small + ' are ' + n + ' ' + big + ' and ' + extra + ' ' + (extra === 1 ? UNIT_ONE[small] : small) + '?', T, { MM4: n + f + extra, M15: n * f }, [n + ' × ' + f + ' = ' + n * f, n * f + ' + ' + extra + ' = ' + T], { type: 'paper' });
      }
      const PIECES = { inches: [3, 4, 6], centimeters: [20, 25, 50], grams: [100, 200, 250, 500], minutes: [15, 20, 30], seconds: [10, 15, 20, 30], feet: [] };
      const p = r.pick(PIECES[small] || []); if (!p) return GEN.MS10(r);
      const n = r.int(2, 5), S0 = n * f;
      const what = { inches: ['A board is', 'Zuri cuts it into pieces', 'long'], centimeters: ['A rope is', 'Zuri cuts it into pieces', 'long'], grams: ['A bag of rice is', 'Zuri fills small bags of', ''], minutes: ['Zuri has', 'She plans activities of', 'each'], seconds: ['A song is', 'Zuri splits it into parts of', 'each'] }[small];
      return num('MS10', what[0] + ' ' + n + ' ' + big + (what[2] === 'long' ? ' long' : '') + '. ' + what[1] + ' ' + p + ' ' + small + (what[2] ? ' ' + what[2] : '') + '. How many does she get?', S0 / p, { MM4: n + f, M15: S0 - p }, [n + ' × ' + f + ' = ' + S0, S0 + ' ÷ ' + p + ' = ' + S0 / p], { type: 'paper' });
    },
    GE09(r) {
      const k = r.next();
      if (k < 0.15) { const [t, d] = r.pick([['a quarter turn', 90], ['a half turn', 180], ['a full turn', 360]]); return num('GE09', 'How many degrees are in ' + t + '?', d, { MG1: d === 90 ? 100 : null }, ['A full turn is 360 one-degree turns.', t === 'a full turn' ? 'So a full turn is 360 degrees.' : (t === 'a half turn' ? '360 ÷ 2 = 180' : '360 ÷ 4 = 90')], { type: 'paper' }); }
      if (k < 0.6) {
        const a = r.int(1, 17) * 10;
        return num('GE09', 'How many degrees is this angle?', a, { MG3: a !== 90 ? 180 - a : null }, ['One side lies on the 0 of the outer row.', 'The other side points at ' + a + ' on that row. So the angle is ' + a + ' degrees.'], { type: 'protractor', s: 0, e: a });
      }
      let s0, e0; do { s0 = r.int(1, 12) * 10; e0 = r.int(2, 17) * 10; } while (e0 - s0 < 20);
      return num('GE09', 'How many degrees is this angle?', e0 - s0, { MG4: e0, MG3: (180 - s0) - (180 - e0) === e0 - s0 ? null : 180 - e0 }, ['One side points at ' + s0 + ' and the other at ' + e0 + ' on the outer row.', e0 + ' − ' + s0 + ' = ' + (e0 - s0)], { type: 'protractor', s: s0, e: e0 });
    },
    MS09(r) {
      const cols = ['red', 'blue', 'green'], k = r.next();
      if (k < 0.35) {
        // reasoning without a picture: red > blue and blue > green, so red is the longest
        const o = cols.slice().sort(() => r.next() - 0.5), [a, b, c] = o, ask = r.next() < 0.5 ? 'longest' : 'shortest';
        const ans = ask === 'longest' ? a : c;
        return textChoice('MS09', 'The ' + a + ' ribbon is longer than the ' + b + ' ribbon. The ' + b + ' ribbon is longer than the ' + c + ' ribbon. Which ribbon is the ' + ask + '?', ans, cols.filter((x) => x !== ans), ['The ' + a + ' ribbon is longer than the ' + b + ' one. The ' + b + ' one is longer than the ' + c + ' one.', 'So the ' + ans + ' ribbon is the ' + ask + '.'], { type: 'paper' }, r);
      }
      const lens = []; while (lens.length < 3) { const v = r.int(3, 10); if (!lens.includes(v)) lens.push(v); }
      const rib = cols.map((c, i) => ({ c, n: lens[i] })), model = { type: 'ribbons', rib };
      const long = rib.reduce((a, b) => (b.n > a.n ? b : a)), short = rib.reduce((a, b) => (b.n < a.n ? b : a));
      if (k < 0.7) { const ask = r.next() < 0.5 ? 'longest' : 'shortest', ans = ask === 'longest' ? long : short; return textChoice('MS09', 'Which ribbon is the ' + ask + '?', ans.c, cols.filter((x) => x !== ans.c), ['Line up the ends and compare: ' + rib.map((x) => x.c + ' ' + x.n).join(', ') + ' squares.', 'The ' + ans.c + ' ribbon is the ' + ask + '.'], model, r); }
      return num('MS09', 'Look at ' + long.c + ' and ' + short.c + '. ' + long.c[0].toUpperCase() + long.c.slice(1) + ' is longer. How many squares longer?', long.n - short.n, { M14: long.n + short.n }, ['The ' + long.c + ' ribbon is ' + long.n + ' squares. The ' + short.c + ' ribbon is ' + short.n + ' squares.', long.n + ' − ' + short.n + ' = ' + (long.n - short.n)], model);
    },
    MS08(r) {
      const thing = r.pick(['pencil', 'crayon', 'ribbon']), n = r.int(3, 10);
      if (r.next() < 0.6) return num('MS08', 'How many paper clips long is the ' + thing + '?', n, { M15: n + 1 }, ['The clips go end to end, with no gaps. They cover the ' + thing + ' from end to end.', 'Count the clips: 1 to ' + n + '. So the ' + thing + ' is ' + n + ' clips long.'], { type: 'clips', thing, n });
      const other = r.pick(['pencil', 'crayon', 'ribbon'].filter((x) => x !== thing)); let m; do { m = r.int(2, 9); } while (m === n);
      const [hi, lo, a, b] = n > m ? [thing, other, n, m] : [other, thing, m, n];
      return num('MS08', 'The ' + thing + ' is ' + n + ' paper clips long. The ' + other + ' is ' + m + ' paper clips long. How many clips longer is the ' + hi + '?', a - b, { M14: a + b }, ['Compare the two lengths in clips: ' + a + ' and ' + b + '.', a + ' − ' + b + ' = ' + (a - b)], { type: 'paper' });
    },
    // ---------- Shape Families completion (Dec 1, 2026) ----------
    GE10(r) {
      const k = r.next(), color = r.pick(SHAPE_COLORS);
      if (k < 0.4) {
        const id = r.pick(FLAT1), D = SH.SHAPES_2D[id], name = D.name, rot = D.curved ? 0 : r.pick([0, 0, 15, 30, 45, 90]);
        return textChoice('GE10', 'What is this shape called?', name, shuf(r, FLAT1.filter((x) => SH.SHAPES_2D[x].name !== name).map((x) => SH.SHAPES_2D[x].name)).filter(wrongName(id)).slice(0, 3), flatSteps(id), { type: 'flat', id, color, rot }, r);
      }
      if (k < 0.6) {
        const id = r.pick(['triangle', 'righttriangle', 'square', 'rectangle', 'trapezoid', 'hexagon']), D = SH.SHAPES_2D[id], rot = r.pick([0, 20, 45, 90]);
        return num('GE10', 'How many corners does this shape have?', D.vertices, {}, ['Put a finger on each corner and count: ' + countTo(D.vertices) + '.', 'A ' + D.name + ' has ' + D.vertices + ' corners.'], { type: 'flat', id, color, rot, marks: { vertices: true } });
      }
      if (k < 0.8) {
        const [prompt, ans, why, id, rot] = r.pick(FLAT_FACTS);
        return textChoice('GE10', prompt, ans, [ans === 'Yes' ? 'No' : 'Yes'], ['Look at what makes the shape: its sides and corners.', why], { type: 'flat', id, color: r.pick(SHAPE_COLORS), rot }, r);
      }
      const obj = r.pick(['clock', 'egg', 'window', 'door', 'pizzaslice']), O = SH.OBJECTS[obj], name = SH.SHAPES_2D[O.shape].name;
      return textChoice('GE10', 'What shape is the ' + O.name + '?', name, shuf(r, ['circle', 'oval', 'square', 'rectangle', 'triangle'].filter((x) => x !== name)).slice(0, 3), ['Look at the outline of the ' + O.name + '.', flatSteps(O.shape)[1]], { type: 'thing', id: obj }, r);
    },
    GE11(r) {
      const k = r.next();
      if (k < 0.45) {
        const id = r.pick(SOLID1), name = SH.SHAPES_3D[id].name;
        return textChoice('GE11', 'What is this solid shape called?', name, shuf(r, SOLID1.filter((x) => x !== id).map((x) => SH.SHAPES_3D[x].name)).slice(0, 3), solidSteps(id), { type: 'solid', id, color: r.pick(SHAPE_COLORS) }, r);
      }
      if (k < 0.7) {
        const obj = r.pick(['ball', 'orange', 'dice', 'box', 'can', 'partyhat']), O = SH.OBJECTS[obj], name = SH.SHAPES_3D[O.shape].name;
        return textChoice('GE11', 'What solid shape is the ' + O.name + '?', name, shuf(r, SOLID1.filter((x) => x !== O.shape).map((x) => SH.SHAPES_3D[x].name)).slice(0, 3), ['Look at the ' + O.name + '. Which parts are flat? Which are curved?', 'It is shaped like a ' + name + '.'], { type: 'thing', id: obj }, r);
      }
      if (k < 0.85) {
        const id = r.pick(SOLID1), D = SH.SHAPES_3D[id];
        return textChoice('GE11', 'Can this solid shape roll?', D.rolls ? 'Yes' : 'No', [D.rolls ? 'No' : 'Yes'], [D.curved ? 'It has a curved surface.' : 'All of its faces are flat.', D.rolls ? 'So it can roll.' : 'So it slides, but it does not roll.'], { type: 'solid', id, color: r.pick(SHAPE_COLORS) }, r);
      }
      const id = r.pick(['cube', 'cuboid', 'cylinder', 'cone']), D = SH.SHAPES_3D[id];
      return num('GE11', 'How many flat faces does a ' + D.name + ' have?', D.flat, { SH1: id === 'cube' || id === 'cuboid' ? 3 : null }, [D.curved ? 'Count the flat faces. The curved side is not flat.' : 'Count every face, the ones at the back too.', 'A ' + D.name + ' has ' + D.flat + ' flat ' + (D.flat === 1 ? 'face' : 'faces') + '.'], { type: 'solid', id, color: r.pick(SHAPE_COLORS) });
    },
    GE12(r) {
      const id = r.pick(SOLID2), D = SH.SHAPES_3D[id], what = r.pick(['faces', 'edges', 'corners']), k = r.next();
      const ans = what === 'faces' ? D.faces : what === 'edges' ? D.edges : D.vertices, vis = SH.visible3d(id);
      const seen = what === 'faces' ? vis.faces : what === 'edges' ? vis.edges : vis.vertices;
      const pred = { SH1: seen !== ans ? seen : null, SH2: what === 'edges' ? D.vertices : what === 'corners' ? D.edges : null };
      const steps = what === 'faces' ? ['Count the faces in front. Then count the back and the bottom.', 'A ' + D.name + ' has ' + D.faces + ' faces.'] : what === 'edges' ? ['An edge is where two faces meet. Count the dashed edges at the back too.', 'A ' + D.name + ' has ' + D.edges + ' edges.'] : ['A corner is where edges meet. Count the corners at the back too.', 'A ' + D.name + ' has ' + D.vertices + ' corners.'];
      if (k < 0.8) return num('GE12', 'How many ' + what + ' does this ' + D.name + ' have?', ans, pred, steps, { type: 'solid', id, color: r.pick(SHAPE_COLORS), show: { hidden: true, vertices: what === 'corners' }, hl: what === 'faces' ? 'faces' : what === 'edges' ? 'edges' : 'vertices' });
      const face = SOLID_FACE[id];
      return textChoice('GE12', 'What shape is the face at the bottom of a ' + D.name + '?', face, shuf(r, ['square', 'rectangle', 'triangle', 'circle', 'hexagon'].filter((x) => x !== face)).slice(0, 3), ['Look at the bottom of the ' + D.name + '. It is a flat face.', 'The face at the bottom is a ' + face + '.'], { type: 'solid', id, color: r.pick(SHAPE_COLORS), show: { hidden: true } }, r);
    },
    GE13(r) {
      const n = r.int(5, 10), name = SH.POLY_NAMES[n], k = r.next(), irr = r.next() < 0.5, id = irr ? 'irregular' + n : name;
      const near = [n - 2, n - 1, n + 1, n + 2].filter((m) => m >= 3 && m <= 10 && m !== 4).map((m) => SH.POLY_NAMES[m]);
      const steps = ['Count the straight sides: ' + countTo(n) + '.', 'A shape with ' + n + ' straight sides is ' + aName(name) + '.'];
      if (k < 0.4) return textChoice('GE13', 'What is this shape called?', name, shuf(r, near).slice(0, 3), steps, { type: 'flat', id, color: r.pick(SHAPE_COLORS), rot: r.pick([0, 0, 20, 40]), variant: r.int(0, 2), marks: { vertices: true } }, r);
      if (k < 0.65) return num('GE13', 'How many sides does ' + aName(name) + ' have?', n, {}, ['The name tells the number of sides.', 'A' + aName(name).slice(1) + ' has ' + n + ' sides and ' + n + ' corners.'], { type: 'flat', id: name, color: r.pick(SHAPE_COLORS), marks: { vertices: true } });
      if (k < 0.85) {
        const m = r.next() < 0.5 ? n : r.pick([n - 1, n + 1].filter((x) => x >= 5 && x <= 10)), shown = 'irregular' + m;
        return textChoice('GE13', 'Is this shape ' + aName(name) + '?', m === n ? 'Yes' : 'No', [m === n ? 'No' : 'Yes'], ['Count the straight sides: ' + countTo(m) + '.', m === n ? 'It has ' + n + ' sides, so it is ' + aName(name) + '. The sides can be different lengths.' : 'It has ' + m + ' sides, so it is not ' + aName(name) + '.'], { type: 'flat', id: shown, color: r.pick(SHAPE_COLORS), variant: r.int(0, 2), marks: { vertices: true } }, r);
      }
      return num('GE13', 'A stop sign is an octagon. How many corners does it have?', 8, {}, ['An octagon has 8 sides.', 'It has 8 corners, one where each pair of sides meets.'], { type: 'thing', id: 'stopsign' });
    },
    GE14(r) {
      const id = r.pick(Object.keys(SH.COMPOSE)), C = SH.COMPOSE[id], k = r.next(), same = C.piece === C.whole, pl = (same ? 'small ' : '') + SH.SHAPES_2D[C.piece].plural, whole = (same ? 'big ' : '') + C.whole;
      if (k < 0.45) return num('GE14', 'How many ' + pl + ' like this fill the ' + whole + '?', C.n, { SH3: 1 }, ['Think of adding more ' + pl + '. Stop when the shape is full.', countTo(C.n) + '. So ' + C.n + ' ' + pl + ' fill it.'], { type: 'compose', id, placed: 1 });
      if (k < 0.75 || same) return textChoice('GE14', 'What shape do these ' + C.n + ' ' + pl + ' make together?', C.whole, shuf(r, ['square', 'rectangle', 'hexagon', 'trapezoid', 'triangle'].filter((x) => x !== C.whole)).filter(wrongName(C.whole)).slice(0, 3), ['Look at the outline around all the pieces.', 'Together they make a ' + C.whole + '.'], { type: 'compose', id, placed: C.n }, r);
      const m = r.int(2, 4);
      return num('GE14', C.n + ' ' + pl + ' make 1 ' + C.whole + '. How many ' + pl + ' make ' + m + ' ' + SH.SHAPES_2D[C.whole].plural + '?', C.n * m, { M15: C.n + m }, ['Each ' + C.whole + ' needs ' + C.n + ' ' + pl + '.', Array(m).fill(C.n).join(' + ') + ' = ' + C.n * m], { type: 'compose', id, placed: C.n });
    },
    GE06(r) {
      const k = r.next();
      if (k < 0.4) {
        const [prompt, ans, why] = r.pick(FAMILY_FACTS);
        return textChoice('GE06', prompt, ans, [ans === 'Yes' ? 'No' : 'Yes'], ['Check what the second shape must have.', why], { type: 'paper' }, r);
      }
      const q = r.pick(Object.keys(FAMILY)), F = FAMILY[q];
      if (k < 0.75) return textChoice('GE06', F.clue + ' What is the most exact name for it?', q, Object.keys(FAMILY).filter((x) => x !== q), [F.has, F.why], { type: 'quad', kind: q === 'parallelogram' ? 'para' : q }, r);
      return num('GE06', 'How many of these names fit every ' + q + ': quadrilateral, parallelogram, rectangle, rhombus?', F.names.length, { M15: F.names.length + 1 }, ['These names fit every ' + q + ': ' + F.names.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.', 'Count the names: ' + F.names.map((_, i) => i + 1).join(', ') + '. So ' + F.names.length + ' names fit.'], { type: 'quad', kind: q === 'parallelogram' ? 'para' : q });
    },
    GE04(r) {
      const n = r.pick([2, 3, 4]), shape = r.pick(['circle', 'rectangle']), name = SHARE_NAMES[n], k = r.next();
      if (k < 0.3) {
        const equal = r.next() < 0.5;
        return textChoice('GE04', 'Is this ' + shape + ' cut into equal shares?', equal ? 'Yes' : 'No', [equal ? 'No' : 'Yes'], equal ? ['Look at each part. They are all the same size.', 'So they are equal shares.'] : ['Look at each part. Some parts are bigger than others.', 'So they are not equal shares.'], { type: 'shares', shape, n, equal }, r);
      }
      if (k < 0.65) return textChoice('GE04', 'The ' + shape + ' is cut into equal shares. What is each share called?', name, Object.values(SHARE_NAMES).filter((x) => x !== name), ['Count the equal shares: there are ' + n + '.', n + ' equal shares are called ' + name + '.'], { type: 'shares', shape, n, equal: true }, r);
      return num('GE04', 'How many ' + name + ' make the whole ' + shape + '?', n, { M15: n + 1 }, ['Count the equal shares: ' + Array.from({ length: n }, (_, i) => i + 1).join(', ') + '.', n + ' ' + name + ' make 1 whole.'], { type: 'shares', shape, n, equal: true });
    },
    MS07(r) {
      const k = r.next();
      if (k < 0.3) {
        const max = 10, level = r.int(2, 8), add = r.int(2, max - level);
        if (r.next() < 0.5) return num('MS07', 'How many liters of water are in the jug?', level, {}, ['Each mark on the jug is 1 liter.', 'The water reaches the mark for ' + level + '. So there are ' + level + ' liters.'], { type: 'jug', max, level });
        return num('MS07', 'Zuri pours ' + add + ' more liters into the jug. How many liters are in it now?', level + add, { M14: level - add > 0 ? level - add : null }, ['The jug has ' + level + ' liters now.', level + ' + ' + add + ' = ' + (level + add)], { type: 'jug', max, level });
      }
      const kg = r.next() < 0.5, unit = kg ? 'kilograms' : 'grams', thing = r.pick(kg ? ['melons', 'pumpkins', 'bags of rice'] : ['pencils', 'erasers', 'erasers']); // real masses: a few grams each (an apple is about 180)
      if (k < 0.6) { const a = r.int(2, 9), n = r.int(2, 9); return num('MS07', 'Each of the ' + thing + ' has a mass of ' + a + ' ' + unit + '. What is the mass of ' + n + ' of them in ' + unit + '?', a * n, { M14: a + n }, ['There are ' + n + ' equal groups of ' + a + ' ' + unit + '.', n + ' × ' + a + ' = ' + a * n], { type: 'paper' }); }
      const a = kg ? r.int(12, 60) : r.int(120, 600), b = kg ? r.int(5, a - 3) : r.int(50, a - 20);
      if (r.next() < 0.5) return num('MS07', 'One box has a mass of ' + a + ' ' + unit + '. Another box has a mass of ' + b + ' ' + unit + '. What is the total mass in ' + unit + '?', a + b, { M14: a - b }, ['Total means put the masses together.', a + ' + ' + b + ' = ' + (a + b)], { type: 'paper' });
      return num('MS07', 'One box has a mass of ' + a + ' ' + unit + '. Another box has a mass of ' + b + ' ' + unit + '. How many ' + unit + ' heavier is the first box?', a - b, { M14: a + b }, ['How much heavier means find the difference.', a + ' − ' + b + ' = ' + (a - b)], { type: 'paper' });
    },
    GE07(r) {
      if (r.next() < 0.6) {
        const kind = r.pick(['acute', 'right', 'obtuse']), a = kind === 'right' ? 90 : kind === 'acute' ? r.int(4, 15) * 5 : r.int(21, 33) * 5, rot = r.int(0, 3) * 15;
        if (kind === 'acute' && r.next() < 0.4) return num('GE07', 'This acute angle is ' + a + ' degrees. How many more degrees would make it a right angle?', 90 - a, { MG1: 100 - a }, ['A right angle is 90 degrees.', '90 − ' + a + ' = ' + (90 - a)], { type: 'angle1', a, rot, show: true });
        const why = kind === 'right' ? 'It makes a square corner, exactly 90 degrees.' : kind === 'acute' ? 'It is smaller than a square corner, less than 90 degrees.' : 'It is bigger than a square corner, more than 90 degrees.';
        return textChoice('GE07', 'What kind of angle is this?', kind, ['acute', 'right', 'obtuse'].filter((x) => x !== kind), ['Compare it with a square corner: 90 degrees.', why], { type: 'angle1', a, rot }, r);
      }
      const kind = r.pick(['parallel', 'perpendicular', 'neither']), rot = r.int(0, 5) * 15;
      const why = kind === 'parallel' ? 'The lines stay the same distance apart and never meet.' : kind === 'perpendicular' ? 'The lines meet and make square corners.' : 'The lines meet, but not at square corners.';
      return textChoice('GE07', 'Are these lines parallel or perpendicular?', kind, ['parallel', 'perpendicular', 'neither'].filter((x) => x !== kind), ['Look at where the lines go.', why], { type: 'lines', kind, rot }, r);
    },
    // ===== Phase 7: measurement and geometry =====
    MS01(r) {
      const cm = r.next() < 0.5, max = cm ? 15 : 12, len = r.int(2, max - 2), start = r.next() < 0.5 ? 0 : r.int(1, max - len), end = start + len;
      let thing = r.pick(['ribbon', 'pencil', 'crayon']); const unit = cm ? 'centimeters' : 'inches';
      if ((thing === 'crayon' && len > (cm ? 10 : 4)) || (thing === 'pencil' && len > (cm ? 19 : 8))) thing = 'ribbon'; // a real crayon or pencil is not longer than this
      const steps = start === 0 ? ['It starts at 0 and ends at ' + end + '.', 'So it is ' + len + ' ' + unit + ' long.'] : ['It starts at ' + start + ', not at 0.', 'Count the units from ' + start + ' to ' + end + '.', end + ' − ' + start + ' = ' + len];
      return num('MS01', 'How many ' + unit + ' long is the ' + thing + '?', len, { MM1: start ? end : null }, steps, { type: 'ruler', cm, max, start, end });
    },
    MS02(r) {
      const cm = r.next() < 0.5, a = r.int(12, cm ? 90 : 48), b = r.int(5, a - 3), unit = cm ? 'centimeters' : 'inches';
      return num('MS02', 'The red ribbon is ' + a + ' ' + unit + ' long. The blue ribbon is ' + b + ' ' + unit + ' long. How much longer is the red ribbon?', a - b, { M14: a + b }, ['How much longer means find the difference.', a + ' − ' + b + ' = ' + (a - b)], { type: 'lengths', a, b, cm });
    },
    MS03(r) {
      const cm = r.next() < 0.5, unit = cm ? 'centimeters' : 'inches', w = r.int(3, 12); let h; do { h = r.int(2, 9); } while (h === w);
      const P = 2 * (w + h);
      if (r.next() < 0.35) {
        const pred = {}; if (P - w !== h) pred.MM2 = P - w;
        return num('MS03', 'A rectangle has a perimeter of ' + P + ' ' + unit + '. It is ' + w + ' ' + unit + ' long. How wide is it?', h, pred, ['The two length sides: ' + w + ' + ' + w + ' = ' + 2 * w, 'The two width sides share the rest: ' + P + ' − ' + 2 * w + ' = ' + 2 * h, 'Each width side is half of that: ' + 2 * h + ' ÷ 2 = ' + h], { type: 'rect', w, h, cm, show: 'perim', unknownH: true });
      }
      return num('MS03', 'A rectangle is ' + w + ' ' + unit + ' long and ' + h + ' ' + unit + ' wide. What is its perimeter in ' + unit + '?', P, { MM2: w + h, MM3: w * h !== P ? w * h : null }, ['A rectangle has 4 sides. Opposite sides are the same length.', 'Add all 4 sides: ' + w + ' + ' + h + ' + ' + w + ' + ' + h + ' = ' + P], { type: 'rect', w, h, cm, show: 'perim' });
    },
    MS04(r) {
      const w = r.int(2, 9), h = r.int(2, 7), A = w * h, P = 2 * (w + h);
      const pred = { MM3: P !== A ? P : null, M15: w + h !== A ? w + h : null };
      if (r.next() < 0.5) return num('MS04', 'How many squares cover the rectangle?', A, pred, ['There are ' + h + ' rows with ' + w + ' squares in each row.', h + ' × ' + w + ' = ' + A], { type: 'rect', w, h, cm: true, show: 'grid' });
      const cm = r.next() < 0.5, unit = cm ? 'centimeters' : 'inches';
      return num('MS04', 'A rectangle is ' + w + ' ' + unit + ' long and ' + h + ' ' + unit + ' wide. What is its area in square ' + unit + '?', A, pred, ['Area is the length times the width.', w + ' × ' + h + ' = ' + A], { type: 'rect', w, h, cm, show: 'area' });
    },
    GE01(r) {
      const sh = r.pick(SHAPES), rot = r.int(0, 359);
      const count = Array.from({ length: sh.n }, (_, i) => i + 1).join(', ');
      const steps = ['Count the straight sides: ' + count + '.', 'A shape with ' + sh.n + ' sides is a ' + sh.name + '.'];
      if (r.next() < 0.5) return textChoice('GE01', 'What is this shape called?', sh.name, SHAPES.filter((x) => x !== sh).map((x) => x.name), steps, { type: 'shape', n: sh.n, rot }, r);
      return num('GE01', 'How many sides does a ' + sh.name + ' have?', sh.n, {}, ['A ' + sh.name + ' has ' + sh.n + ' sides and ' + sh.n + ' corners.'], { type: 'paper' });
    },
    GE02(r) {
      if (r.next() < 0.6) {
        const a = r.int(1, 17) * 5;
        return num('GE02', 'A right angle is split into two angles. One angle is ' + a + ' degrees. How many degrees is the other angle?', 90 - a, { MG1: 100 - a }, ['A right angle is 90 degrees.', '90 − ' + a + ' = ' + (90 - a)], { type: 'angle', total: 90, a });
      }
      const a = r.int(2, 34) * 5;
      return num('GE02', 'A straight angle is split into two angles. One angle is ' + a + ' degrees. How many degrees is the other angle?', 180 - a, { M14: 180 + a }, ['A straight angle is 180 degrees.', '180 − ' + a + ' = ' + (180 - a)], { type: 'angle', total: 180, a });
    },
    GE03(r) {
      let x, y; do { x = r.int(0, 8); y = r.int(0, 8); } while (x === y);
      const steps = ['Start at 0.', 'Go across to ' + x + '.', 'Then go up to ' + y + '.', 'The star is ' + x + ' across and ' + y + ' up.'];
      if (r.next() < 0.5) return num('GE03', 'How far across from 0 is the star?', x, { MG2: y }, steps, { type: 'grid', x, y, max: 8 });
      return num('GE03', 'How far up from 0 is the star?', y, { MG2: x }, steps, { type: 'grid', x, y, max: 8 });
    },
    F515(r) {
      const l = r.int(2, 6), w = r.int(2, 5), h = r.int(2, 5);
      return num('F515', 'A box is ' + l + ' cubes long, ' + w + ' cubes wide and ' + h + ' cubes tall. How many cubes fill it?', l * w * h, { M15: l + w + h }, ['One layer: ' + l + ' × ' + w + ' = ' + l * w + ' cubes.', h + ' layers: ' + l * w + ' × ' + h + ' = ' + l * w * h], { type: 'volume', l, w, h }, { a: l * w, b: h, op: '×' });
    }
  });

  // ===== The missing topics (Dec 25, 2026) =====
  // real things with a sensible length; the wrong choices are ten times off or use the wrong unit (Grade 2 estimating)
  const ESTIMATES = [
    ['a new crayon', '4 inches', ['4 feet', '40 inches']], ['a new pencil', '19 centimeters', ['19 meters', '2 centimeters']],
    ['a teaspoon', '6 inches', ['6 feet', '60 inches']], ['a school bus', '40 feet', ['40 inches', '4 feet']],
    ['a bed', '6 feet', ['6 inches', '60 feet']], ['a car', '15 feet', ['15 inches', '150 feet']],
    ['a paper clip', '3 centimeters', ['3 meters', '30 centimeters']], ['a baseball bat', '3 feet', ['3 inches', '30 feet']],
    ['a classroom', '9 meters', ['9 centimeters', '90 meters']], ['your thumb', '4 centimeters', ['4 meters', '40 centimeters']]
  ];
  const UNIT_LOOK = { inches: 'An inch is about as long as a bottle cap is wide.', feet: 'A foot is about as long as a big shoe.', centimeters: 'A centimeter is about as wide as a small finger.', meters: 'A meter is about as long as a big step.' };
  const TRI_FACTS = [
    ['Can a right triangle have 2 sides of the same length?', 'Yes', 'The 2 sides that make the square corner can be the same length.', { a: 90, p: 110, q: 110, rot: 0 }],
    ['Can a triangle have 2 right angles?', 'No', 'With 2 square corners, two sides never meet. So it cannot close.', { a: 90, p: 120, q: 70, rot: 0 }],
    ['Does every right triangle have perpendicular sides?', 'Yes', 'Its square corner is made by 2 perpendicular sides.', { a: 90, p: 70, q: 125, rot: 0 }],
    ['Do all triangles have a right angle?', 'No', 'Some triangles have no square corner at all.', { a: 60, p: 120, q: 120, rot: 0 }]
  ];
  const partsWord = (n) => n + (n === 1 ? ' part' : ' parts');
  Object.assign(GEN, {
    FR01(r) {
      const k0 = r.next(), [d, D] = r.pick([[2, 4], [2, 6], [2, 8], [3, 6], [4, 8]]), k = D / d, n = r.int(1, d - 1), N = n * k;
      if (k0 < 0.4) return num('FR01', n + '/' + d + ' = ?/' + D, N, { MF13: n, MF1: n + D - d }, ['Cut each part into ' + k + ' equal parts. The bars still cover the same amount.', n + ' × ' + k + ' = ' + N], { type: 'fracbar', bars: [{ n, d }, { n: N, d: D, ask: true }] }, { eqf: [n, d, N, D] });
      if (k0 < 0.6) return num('FR01', N + '/' + D + ' = ?/' + d, n, { MF1: N - D + d > 0 ? N - D + d : null }, ['Every ' + k + ' small parts make 1 bigger part.', N + ' ÷ ' + k + ' = ' + n], { type: 'fracbar', bars: [{ n: N, d: D }, { n, d, ask: true }] }, { eqf: [N, D, n, d] });
      if (k0 < 0.8) {
        const w = r.int(1, 3), e = r.pick(w === 1 ? [2, 3, 4, 6, 8] : w === 2 ? [1, 2, 3, 4] : [1, 2, 4]);
        if (e === 1) return num('FR01', w + ' = ?/1', w, {}, ['The bottom number is 1, so each part is 1 whole.', w + ' wholes are ' + w + '/1, so the top number is ' + w], { type: 'fracbar', bars: [{ n: w, d: 1, lab: '?/1' }] }, { eqf: [w, 1, w, 1] });
        return num('FR01', w + ' = ?/' + e, w * e, { MF13: w }, ['Cut each whole into ' + e + ' equal parts.', w + ' × ' + e + ' = ' + w * e], { type: 'fracbar', bars: [{ n: w, d: 1 }, { n: w * e, d: e, ask: true }] }, { eqf: [w, 1, w * e, e] });
      }
      const same = r.next() < 0.5, M = same ? N : N > 1 && (N + 1 >= D || r.next() < 0.5) ? N - 1 : N + 1;
      return textChoice('FR01', 'Are ' + n + '/' + d + ' and ' + M + '/' + D + ' equal?', same ? 'Yes' : 'No', [same ? 'No' : 'Yes'], ['Look at how much of each bar is shaded.', same ? 'They cover the same amount, so they are equal.' : 'One covers more than the other, so they are not equal.'], { type: 'fracbar', bars: [{ n, d }, { n: M, d: D }] }, r, { eqf: [n, d, M, D], same });
    },
    FR02(r) {
      const k = r.next();
      if (k < 0.4) {
        const d = r.pick([3, 4, 6, 8]), a = r.int(1, d - 1); let b; do { b = r.int(1, d - 1); } while (b === a);
        const ans = signOf(a, b);
        return signItem('FR02', a + '/' + d, b + '/' + d, ans, {}, ['The bottom numbers match, so the parts are the same size.', partsWord(Math.max(a, b)) + (Math.max(a, b) === 1 ? ' is' : ' are') + ' more than ' + partsWord(Math.min(a, b)) + ', so ' + a + '/' + d + ' ' + ans + ' ' + b + '/' + d], { type: 'fracbar', bars: [{ n: a, d }, { n: b, d }] }, { fa: [a, d], fb: [b, d] });
      }
      const [lo, hi] = r.pick([[2, 3], [2, 4], [2, 6], [2, 8], [3, 4], [3, 6], [3, 8], [4, 6], [4, 8], [6, 8]]), n = r.int(1, lo - 1), flip = r.next() < 0.5;
      const why = 'Fewer cuts make bigger parts. So 1/' + lo + ' is bigger than 1/' + hi + '.';
      if (k < 0.55) return num('FR02', 'What is the bottom number of the bigger fraction: ' + n + '/' + (flip ? hi : lo) + ' or ' + n + '/' + (flip ? lo : hi) + '?', lo, { MF2: hi }, [why, 'Both have ' + partsWord(n) + '. So ' + n + '/' + lo + ' is bigger, and its bottom number is ' + lo], { type: 'fracbar', bars: [{ n, d: flip ? hi : lo }, { n, d: flip ? lo : hi }] }, { fa: [n, lo], fb: [n, hi] });
      if (k < 0.75) {
        const x = flip ? hi : lo, y = flip ? lo : hi, ans = flip ? '<' : '>';
        return signItem('FR02', n + '/' + x, n + '/' + y, ans, { MF2: ans === '<' ? '>' : '<' }, [why, 'Both have ' + partsWord(n) + '. Bigger parts cover more, so ' + n + '/' + x + ' ' + ans + ' ' + n + '/' + y], { type: 'fracbar', bars: [{ n, d: x }, { n, d: y }] }, { fa: [n, x], fb: [n, y] });
      }
      if (k < 0.9) {
        const p = flip ? hi : lo, z = flip ? lo : hi, win = p < z ? 'Pip' : 'Zuri';
        return textChoice('FR02', 'Two pizzas are the same size. Pip eats ' + n + '/' + p + ' of one. Zuri eats ' + n + '/' + z + ' of the other. Who eats more?', win, [win === 'Pip' ? 'Zuri' : 'Pip'], [why, 'So ' + n + '/' + lo + ' is more than ' + n + '/' + hi + '. ' + win + ' eats more.'], { type: 'twopies', a: { n, d: p, r: 60 }, b: { n, d: z, r: 60 } }, r, { fa: [n, p], fb: [n, z] });
      }
      const d = r.pick([2, 3, 4]);
      return textChoice('FR02', 'Pip eats 1/' + d + ' of a small pizza. Zuri eats 1/' + d + ' of a big pizza. Do they eat the same amount?', 'No', ['Yes'], ['The two pizzas are not the same size.', 'So 1/' + d + ' of the big pizza is more than 1/' + d + ' of the small one.'], { type: 'twopies', a: { n: 1, d, r: 38 }, b: { n: 1, d, r: 66 } }, r, { wholes: true });
    },
    FR03(r) {
      const name = nameOf(r);
      if (r.next() < 0.2) {
        const big = r.next() < 0.5, set = big ? ['2/3', '3/4', '5/6', '5/8', '7/8'] : ['1/3', '1/4', '1/6', '3/8', '1/8'];
        const x = r.pick(set); let y; do { y = r.pick(set); } while (y === x);
        return textChoice('FR03', name + ' mixes ' + x + ' cup of milk and ' + y + ' cup of water. Is that more than 1 cup or less than 1 cup?', big ? 'more than 1 cup' : 'less than 1 cup', [big ? 'less than 1 cup' : 'more than 1 cup'], [big ? 'Both fractions are more than 1/2.' : 'Both fractions are less than 1/2.', big ? '2 halves make 1 whole, so this is more than 1 cup.' : '2 halves make 1 whole, so this is less than 1 cup.'], { type: 'fracbar', bars: [x, y].map((f) => ({ n: +f[0], d: +f.slice(2) })) }, r, { est: [x, y] });
      }
      const [b, d] = r.pick([[2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [4, 5], [6, 8], [3, 8], [5, 6], [2, 4], [4, 8], [3, 6]]), L = lcm(b, d), a = r.int(1, b - 1), c = r.int(1, d - 1);
      if (gcd(a, b) !== 1 || gcd(c, d) !== 1) return GEN.FR03(r);
      const A = a * L / b, C2 = c * L / d;
      if (r.next() < 0.5 || A === C2) {
        const f = a + '/' + b, g = c + '/' + d;
        // measuring cups come in halves, thirds, fourths, sixths and eighths, never fifths
        const prompt = r.pick((b === 5 || d === 5 ? [] : [name + ' uses ' + f + ' cup of flour and ' + g + ' cup of oats. How many cups is that in all? ?/' + L]).concat([
          name + ' walks ' + f + ' mile to the park and ' + g + ' mile to the library. How many miles is that in all? ?/' + L,
          name + ' reads for ' + f + ' hour, then draws for ' + g + ' hour. How many hours is that in all? ?/' + L
        ]));
        return num('FR03', prompt, A + C2, { MF7: a + c, M14: Math.abs(A - C2) || null }, ['We put two amounts together, so we add.', 'Use ' + fracName(L, 2) + ': ' + f + ' = ' + A + '/' + L + ' and ' + g + ' = ' + C2 + '/' + L + '.', A + ' + ' + C2 + ' = ' + (A + C2)], { type: 'fracbar', bars: [{ n: a, d: b }, { n: c, d }, { n: A + C2, d: L, ask: true }] }, { a: A, b: C2, op: '+', sum: [a, b, c, d, L], reasons: ['MF7', 'M14', 'MF3', 'MF1'] });
      }
      const [p, q, s, t, H, Lo] = A > C2 ? [a, b, c, d, A, C2] : [c, d, a, b, C2, A], f = p + '/' + q, g = s + '/' + t, left = r.next() < 0.5;
      const prompt = left ? r.pick([
        name + ' has ' + f + ' yard of ribbon and uses ' + g + ' yard. How many yards are left? ?/' + L,
        'A jar has ' + f + ' liter of juice. ' + name + ' pours out ' + g + ' liter. How many liters are left? ?/' + L
      ]) : 'The red path is ' + f + ' mile long. The blue path is ' + g + ' mile long. How many miles longer is the red path? ?/' + L;
      return num('FR03', prompt, H - Lo, { MF7: p - s > 0 ? p - s : null, M14: H + Lo }, [left ? 'Some is used up, so we subtract.' : 'We compare two lengths, so we subtract.', 'Use ' + fracName(L, 2) + ': ' + f + ' = ' + H + '/' + L + ' and ' + g + ' = ' + Lo + '/' + L + '.', H + ' − ' + Lo + ' = ' + (H - Lo)], { type: 'fracbar', bars: [{ n: p, d: q }, { n: s, d: t }, { n: H - Lo, d: L, ask: true }] }, { a: H, b: Lo, op: '−', sum: [p, q, s, t, L], reasons: ['MF7', 'M14', 'M13', 'MF1'] });
    },
    FR04(r) {
      const name = nameOf(r), k = r.next();
      if (k < 0.3) {
        const b = r.pick([2, 3, 4, 5, 6]), a = r.int(1, b - 1), u = r.int(2, 6), whole = b * u;
        if (gcd(a, b) !== 1) return GEN.FR04(r);
        return num('FR04', 'There are ' + whole + ' children in a club. ' + a + '/' + b + ' of them play music. How many children play music?', a * u, { MN6: u }, ['Find 1/' + b + ' of ' + whole + ': ' + whole + ' ÷ ' + b + ' = ' + u + '.', a + ' × ' + u + ' = ' + a * u], { type: 'fracbar', bars: [{ n: a, d: b }] }, { a, b: u, op: '×', of: [a, b, whole], reasons: ['MN6', 'M15', 'MF9'] });
      }
      if (k < 0.5) {
        const d = r.pick([2, 3, 4, 5, 8]), n = r.int(1, d - 1), m = r.int(2, 6);
        if (gcd(n, d) !== 1) return GEN.FR04(r);
        return num('FR04', name + ' runs ' + n + '/' + d + ' mile each day. How many miles is that in ' + m + ' days? ?/' + d, m * n, { M15: m + n }, [m + ' equal groups of ' + n + '/' + d + ', so we multiply. The bottom number stays ' + d + '.', m + ' × ' + n + ' = ' + m * n], { type: 'fracbar', bars: Array.from({ length: m }, () => ({ n, d })) }, { a: m, b: n, op: '×', days: [m, n, d], reasons: ['M15', 'MF9', 'MF4', 'MN6'] });
      }
      const b = r.int(2, 5), d = r.int(2, 6), a = r.int(1, b - 1), c = r.int(1, d - 1);
      if (gcd(a, b) !== 1 || gcd(c, d) !== 1) return GEN.FR04(r);
      const area = k < 0.72, tail = ['Multiply the bottoms: ' + b + ' × ' + d + ' = ' + b * d + '.', 'Multiply the tops: ' + a + ' × ' + c + ' = ' + a * c];
      const prompt = area ? 'A flower bed is ' + a + '/' + b + ' yard wide and ' + c + '/' + d + ' yard long. What is its area in square yards? ?/' + b * d
        : c + '/' + d + ' of a garden is for vegetables. ' + a + '/' + b + ' of that part is carrots. What part of the garden is carrots? ?/' + b * d;
      return num('FR04', prompt, a * c, { MF9: a * d }, [area ? 'Area is length times width, so we multiply.' : 'We need a part of a part, so we multiply.'].concat(tail), area ? { type: 'fracarea', a, b, c, d } : { type: 'fracarea', a: c, b: d, c: a, d: b }, { a, b: c, op: '×', prod: [a, b, c, d], reasons: ['MF9', 'M15', 'MF3', 'MF7'] });
    },
    FR05(r) {
      const d = r.pick([2, 3, 4, 5, 6, 8]), rel = r.pick([-1, -1, 1, 1, 0]);
      const n = rel === 0 ? d : rel < 0 ? r.int(1, d - 1) : r.int(d + 1, 2 * d - 1), f = n + '/' + d;
      const one = rel === 0 ? f + ' is the same as 1 whole.' : f + (rel < 0 ? ' is less than 1 whole.' : ' is more than 1 whole.');
      if (r.next() < 0.3) {
        const h = r.int(2, 6) * 10, ch = ['shorter', 'the same height', 'taller'], ans = ch[rel + 1];
        return textChoice('FR05', 'A picture is ' + h + ' centimeters tall. Zuri makes a new one that is ' + f + ' times as tall. How does the new one compare?', ans, ch.filter((x) => x !== ans), [one, rel === 0 ? '1 times as tall is the same height.' : rel < 0 ? 'Less than 1 times as tall makes it shorter.' : 'More than 1 times as tall makes it taller.'], { type: 'fracbar', bars: [{ n, d }] }, r, { rel });
      }
      if (r.next() < 0.25) { const w = r.int(4, 30); return num('FR05', '?/' + d + ' × ' + w + ' = ' + w + '. What is the missing top number?', d, {}, ['The number stayed the same. So the fraction must be 1 whole.', '1 whole is ' + d + '/' + d + ', so the top number is ' + d], { type: 'fracbar', bars: [{ n: d, d, lab: '?/' + d }] }, { rel: 0 }); }
      const w = r.int(4, 30), ch = ['less than ' + w, 'equal to ' + w, 'more than ' + w], ans = ch[rel + 1];
      return textChoice('FR05', 'Do not work it out. How big is ' + f + ' × ' + w + '?', ans, ch.filter((x) => x !== ans), [one, rel === 0 ? '1 group of ' + w + ' is ' + w + '. So the answer is equal to ' + w + '.' : rel < 0 ? 'That is less than 1 group of ' + w + '. So the answer is less than ' + w + '.' : 'That is more than 1 group of ' + w + '. So the answer is more than ' + w + '.'], { type: 'fracbar', bars: [{ n, d }] }, r, { rel });
    },
    EX01(r) {
      const k = r.next(), a = r.int(3, 12), b = r.int(2, 9), c = r.int(2, 9);
      if (k < 0.2) {
        if (a === b) return GEN.EX01(r);
        return num('EX01', 'Look at ' + c + ' × (' + a + ' + ' + b + '). Do not work it out. How many times as big as ' + a + ' + ' + b + ' is it?', c, {}, ['The parentheses make ' + a + ' + ' + b + ' one group.', 'There are ' + c + ' of these groups. So it is ' + c + ' times as big.'], { type: 'paper' }, { times: c });
      }
      const say = 'Which one shows this? ', val = (e) => { const m = e.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'); return evalExpr(m); };
      let words, right, wrong, steps;
      if (k < 0.4) { words = 'Add ' + a + ' and ' + b + '. Then multiply by ' + c + '.'; right = '(' + a + ' + ' + b + ') × ' + c; wrong = [a + ' + ' + b + ' × ' + c, a + ' × ' + b + ' + ' + c]; steps = ['Adding comes first, so put parentheses around ' + a + ' + ' + b + '.', 'Then write times ' + c + ': ' + right]; }
      else if (k < 0.6) { if (a <= b) return GEN.EX01(r); words = 'Take ' + b + ' away from ' + a + '. Then multiply by ' + c + '.'; right = '(' + a + ' − ' + b + ') × ' + c; wrong = ['(' + a + ' + ' + b + ') × ' + c, a + ' × ' + c + ' − ' + b]; steps = ['Taking away comes first, so put parentheses around ' + a + ' − ' + b + '.', 'Then write times ' + c + ': ' + right]; }
      else if (k < 0.8) { words = 'Multiply ' + a + ' by ' + b + '. Then add ' + c + '.'; right = a + ' × ' + b + ' + ' + c; wrong = [a + ' × (' + b + ' + ' + c + ')', a + ' + ' + b + ' × ' + c]; steps = ['Multiplying already comes before adding. No parentheses are needed.', 'Write the steps in order: ' + right]; }
      else { const t = a + b; if (t % c) return GEN.EX01(r); words = 'Add ' + a + ' and ' + b + '. Then divide by ' + c + '.'; right = '(' + a + ' + ' + b + ') ÷ ' + c; wrong = [a + ' + ' + b + ' ÷ ' + c, '(' + a + ' + ' + b + ') × ' + c]; steps = ['Adding comes first, so put parentheses around ' + a + ' + ' + b + '.', 'Then write divided by ' + c + ': ' + right]; }
      const V = val(right); // a wrong choice must not have the same value as the right one
      if (wrong.some((w) => Math.abs(val(w) - V) < 1e-9) || Math.abs(val(wrong[0]) - val(wrong[1])) < 1e-9) return GEN.EX01(r);
      return textChoice('EX01', say + words, right, wrong, steps, { type: 'paper' }, r, { words, value: V });
    },
    PT01(r) {
      const x = r.int(2, 6), k = r.int(2, 5), y = x * k, intro = 'Both patterns start at 0. Pattern A adds ' + x + '. Pattern B adds ' + y + '. ';
      const first = 'When A is ' + x + ', B is ' + y + '. ' + y + ' ÷ ' + x + ' = ' + k + '.';
      if (r.next() < 0.35) return num('PT01', intro + 'How many times as big is each number in B?', k, { M14: y - x }, ['Look at the same row in both patterns. When A is ' + x + ', B is ' + y + '.', y + ' ÷ ' + x + ' = ' + k], { type: 'twopat', x, y }, { pat: [x, y] });
      const at = x * r.int(4, 9);
      return num('PT01', intro + 'When A is ' + at + ', what is B?', at * k, { PT1: at + y - x }, [first, 'B is always ' + k + ' times as big. ' + at + ' × ' + k + ' = ' + at * k], { type: 'twopat', x, y, at }, { pat: [x, y] });
    },
    GE15(r) {
      const shape = r.pick(['circle', 'rectangle']), n = r.pick([2, 4]), k = r.next(), name = SHARE_NAMES[n];
      if (k < 0.3) {
        const equal = r.next() < 0.5;
        return textChoice('GE15', 'Is this ' + shape + ' cut into equal shares?', equal ? 'Yes' : 'No', [equal ? 'No' : 'Yes'], equal ? ['Look at each part. They are all the same size.', 'So they are equal shares.'] : ['Look at each part. Some parts are bigger than others.', 'So they are not equal shares.'], { type: 'shares', shape, n, equal }, r);
      }
      if (k < 0.55) return textChoice('GE15', 'The ' + shape + ' is cut into equal shares. What are the shares called?', name, [n === 2 ? 'fourths' : 'halves'], ['Count the equal shares: there are ' + n + '.', n + ' equal shares are called ' + name + '.'], { type: 'shares', shape, n, equal: true }, r);
      if (k < 0.7) return num('GE15', 'How many ' + (n === 4 && r.next() < 0.5 ? 'quarters' : name) + ' make the whole ' + shape + '?', n, {}, ['Count the equal shares: ' + Array.from({ length: n }, (_, i) => i + 1).join(', ') + '.', n + ' ' + name + ' make 1 whole.'], { type: 'shares', shape, n, equal: true });
      if (k < 0.8) return textChoice('GE15', 'What is another name for one fourth?', 'a quarter', ['a half'], ['Fourths are 4 equal shares.', 'Fourths are called quarters too.'], { type: 'shares', shape, n: 4, equal: true }, r);
      const bigger = r.next() < 0.5;
      return textChoice('GE15', 'These pizzas are the same size. Which piece is ' + (bigger ? 'bigger' : 'smaller') + '?', bigger ? 'a half' : 'a fourth', [bigger ? 'a fourth' : 'a half'], ['Cutting into more shares makes each share smaller.', 'A half is bigger than a fourth.'], { type: 'twopies', a: { n: 1, d: 2, r: 60 }, b: { n: 1, d: 4, r: 60 } }, r);
    },
    WP06(r) {
      let L;
      if (r.next() < 0.6) { const x = r.int(2, 8), z = r.int(2, 9); L = shuf(r, [x, 10 - x, z]); } else { do { L = [r.int(2, 8), r.int(2, 8), r.int(2, 8)]; } while (L[0] + L[1] + L[2] > 20 || L[0] + L[1] === 10 || L[1] + L[2] === 10 || L[0] + L[2] === 10); }
      const [a, b, c] = L, T = a + b + c, t = thingOf(r), k = r.next();
      let prompt;
      if (k < 0.35) { const c3 = r.pick(['beads', 'marbles', 'stickers', 'cards']); prompt = 'A box has ' + a + ' red ' + c3 + ', ' + b + ' blue ' + c3 + ' and ' + c + ' green ' + c3 + '. How many in all?'; return finish(OBJ[c3], true); }
      if (k < 0.7) { const N3 = shuf(r, NAMES).slice(0, 3); prompt = N3[0] + ' has ' + a + ' ' + t + '. ' + N3[1] + ' has ' + b + '. ' + N3[2] + ' has ' + c + '. How many ' + t + ' do they have in all?'; return finish(OBJ[t]); }
      const who = nameOf(r); prompt = who + ' has ' + a + ' ' + t + '. ' + who + ' finds ' + b + ' more. Then ' + who + ' finds ' + c + ' more. How many ' + t + ' now?'; return finish(OBJ[t]);
      function finish(obj, colors) {
        const pair = a + b === 10 ? [a, b, c] : b + c === 10 ? [b, c, a] : a + c === 10 ? [a, c, b] : null, [p, q, z] = pair || [a, b, c];
        return num('WP06', prompt, T, { DG3: a + b }, [(pair ? 'Find two numbers that make 10: ' : 'Add the first two numbers: ') + p + ' + ' + q + ' = ' + (p + q) + '.', (p + q) + ' + ' + z + ' = ' + T], { type: 'trio', xs: L, first: pair ? (a + b === 10 ? [0, 1] : b + c === 10 ? [1, 2] : [0, 2]) : [0, 1], obj, colors: !!colors }, { list: L, op: '+', reasons: ['DG3', 'M12', 'M14'] });
      }
    },
    MS11(r) {
      const k = r.next();
      if (k < 0.45) {
        const [thing, right, wrong] = r.pick(ESTIMATES), unit = right.split(' ')[1];
        return textChoice('MS11', 'About how long is ' + thing + '?', right, wrong, [UNIT_LOOK[unit], 'So ' + thing + ' is about ' + right + ' long.'], { type: 'paper' }, r, { est: true });
      }
      if (k < 0.6) {
        const big = r.next() < 0.5, thing = r.pick(big ? ['a playground', 'a street', 'a school bus'] : ['a crayon', 'an eraser', 'a leaf']), ans = big ? 'meters' : 'centimeters';
        return textChoice('MS11', 'Which unit would you use to measure ' + thing + '?', ans, [big ? 'centimeters' : 'meters'], [UNIT_LOOK[ans], big ? 'For a long thing, use a big unit.' : 'For a short thing, use a small unit.'], { type: 'paper' }, r);
      }
      const cm = r.next() < 0.5, unit = cm ? 'centimeters' : 'inches', a = r.int(3, 9), m = r.int(2, 4), b = a * m;
      if (k < 0.78) return num('MS11', 'About how many blue ribbons fit along the red ribbon?', m, {}, ['Picture blue ribbons end to end along the red one.', 'About ' + m + ' of them reach the end.'], { type: 'estimate', a, m, cm });
      return textChoice('MS11', 'The blue ribbon is ' + a + ' ' + unit + ' long. About how long is the red ribbon?', b + ' ' + unit, [a + 1 + ' ' + unit, a * (m + 3) + ' ' + unit], ['Think how many blue ribbons fit along the red one: about ' + m + '.', Array(m).fill(a).join(' + ') + ' = ' + b + ', so it is about ' + b + ' ' + unit + '.'], { type: 'estimate', a, m, cm }, r, { est: true });
    },
    MS12(r) {
      const k = r.next();
      if (k < 0.45) {
        const big = r.int(2, 5), t = r.int(2, big > 4 ? 2 : big > 3 ? 3 : 4), small = big * t, askBig = r.next() < 0.5, thing = r.pick(['ribbon', 'pencil', 'crayon']);
        return num('MS12', 'How many ' + (askBig ? 'long blocks' : 'cubes') + ' long is the ' + thing + '?', askBig ? big : small, { MM7: askBig ? small : big }, [askBig ? 'Look at the row of long blocks.' : 'Look at the row of cubes.', askBig ? 'Count them from end to end. There are ' + big + '.' : 'Count them from end to end. There are ' + small + '.'], { type: 'twounits', big, small, thing });
      }
      const [B, s] = r.pick([['feet', 'inches'], ['meters', 'centimeters']]), thing = r.pick(['a table', 'a rug', 'a door', 'a bench']);
      if (k < 0.8) {
        const more = r.next() < 0.5;
        return textChoice('MS12', 'Zuri measures ' + thing + ' in ' + B + '. Then she measures it in ' + s + '. Which number is ' + (more ? 'bigger' : 'smaller') + '?', 'the number of ' + (more ? s : B), ['the number of ' + (more ? B : s), 'they are the same'], [s === 'inches' ? 'An inch is shorter than a foot.' : 'A centimeter is shorter than a meter.', 'It takes more short units to cover the same length.'], { type: 'paper' }, r);
      }
      return textChoice('MS12', 'Zuri measures ' + thing + ' in ' + B + '. Then she measures it in ' + s + '. Did the length change?', 'No', ['Yes'], ['It is the same thing, so it has the same length.', 'Only the unit and the number change.'], { type: 'paper' }, r);
    },
    GE16(r) {
      if (r.next() < 0.3) { const [q, a, why, tri] = r.pick(TRI_FACTS); return textChoice('GE16', q, a, [a === 'Yes' ? 'No' : 'Yes'], ['A right triangle has a square corner, a right angle.', why], Object.assign({ type: 'tri' }, tri), r); }
      if (r.next() < 0.15) return num('GE16', 'How many right angles does a right triangle have?', 1, {}, ['Look for the square corner.', 'A right triangle has just 1 right angle.'], { type: 'tri', a: 90, p: 120, q: 80, rot: r.int(0, 23) * 15 });
      const right = r.next() < 0.5, acute = r.next() < 0.5;
      const [a, p, q] = r.pick(right ? [[90, 110, 110], [90, 125, 70], [90, 75, 130]] : acute ? [[60, 120, 120], [50, 130, 130], [70, 115, 120]] : [[115, 100, 100], [125, 110, 90], [135, 90, 105]]);
      return textChoice('GE16', 'Is this a right triangle?', right ? 'Yes' : 'No', [right ? 'No' : 'Yes'], ['Look for a square corner.', right ? 'It has a square corner, so it is a right triangle.' : acute ? 'Every corner is smaller than a square corner. So it is not a right triangle.' : 'One corner is bigger than a square corner. So it is not a right triangle.'], { type: 'tri', a, p, q, rot: r.int(0, 23) * 15 }, r);
    },
    MS13(r) {
      const cm = r.next() < 0.5, unit = cm ? 'centimeters' : 'inches', w = r.int(3, 12), h = r.int(2, Math.min(9, w - 1));
      const A = w * h, P = 2 * (w + h), model = { type: 'rect', w, h, cm, show: 'area', unknownH: true, area: A };
      const lead = 'A rectangle has an area of ' + A + ' square ' + unit + '. It is ' + w + ' ' + unit + ' long. ';
      if (r.next() < 0.7) return num('MS13', lead + 'How wide is it?', h, { MN4: A - w }, ['Length times width makes the area: ' + w + ' × ? = ' + A + '.', 'Divide to find the width: ' + A + ' ÷ ' + w + ' = ' + h], model, { side: [A, w], reasons: ['MN4', 'M18', 'MM3', 'MN6'] });
      return num('MS13', lead + 'What is its perimeter in ' + unit + '?', P, { MN6: h, MM2: w + h }, ['Find the width first: ' + A + ' ÷ ' + w + ' = ' + h + '.', 'Add all 4 sides: ' + w + ' + ' + h + ' + ' + w + ' + ' + h + ' = ' + P], model, { side: [A, w], reasons: ['MN6', 'MM2', 'MM3'] });
    }
  });
  // the value of a short expression with + - * / and parentheses (numbers only)
  function evalExpr(e) {
    const t = e.match(/\d+|[-+*/()]/g); let i = 0;
    const atom = () => { if (t[i] === '(') { i++; const v = sum(); i++; return v; } return Number(t[i++]); };
    const prod = () => { let v = atom(); while (t[i] === '*' || t[i] === '/') { const o = t[i++], w = atom(); v = o === '*' ? v * w : v / w; } return v; };
    const sum = () => { let v = prod(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], w = prod(); v = o === '+' ? v + w : v - w; } return v; };
    return sum();
  }

  function generate(skill, rng) {
    if (!GEN[skill]) throw new Error('Unknown skill ' + skill);
    const item = GEN[skill](rng);
    // second format for every skill: multiple choice with diagnostic distractors (except PV10 and build items)
    if (item.format === 'number' && !item.textChoices && /^\d+(\.\d+)?$/.test(item.answer) && rng.next() < 0.35) {
      const set = new Set([item.answer]);
      Object.values(item.predicted).forEach((v) => set.add(v));
      const dp = dpOf(item.answer), n = Math.round(Number(item.answer) * Math.pow(10, dp));
      let delta = 1;
      while (set.size < 4) { set.add(dec(n + delta, dp)); if (set.size < 4 && n - delta >= 0) set.add(dec(n - delta, dp)); delta += (delta < 10 ? 9 : 1); }
      const choices = Array.from(set).slice(0, 4);
      if (!choices.includes(item.answer)) choices[0] = item.answer;
      // shuffle deterministically
      for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
      item.format = 'choice';
      item.choices = choices;
    }
    return item;
  }

  // answers are compared as typed, after removing commas, spaces and leading zeros; decimals also ignore trailing zeros
  function normalize(v) {
    let t = String(v).trim();
    if (!/^[\d,.\s]+$/.test(t)) return t;
    t = t.replace(/[,\s]/g, '');
    if (/^\d*\.\d*$/.test(t) && t !== '.') { t = t.replace(/0+$/, '').replace(/\.$/, ''); if (t.startsWith('.')) t = '0' + t; }
    return t.replace(/^0+(?=\d)/, '');
  }
  function check(item, response) {
    const resp = normalize(response);
    if (resp === item.answer) return { correct: true, misconception: null };
    let mis = null;
    Object.keys(item.predicted || {}).forEach((k) => { if (!mis && item.predicted[k] === resp) mis = k; });
    return { correct: false, misconception: mis };
  }

  // ---------- Fix Pip's mistake: an erroneous worked example built from a real misconception ----------
  // What Pip did wrong, in words a child can read
  const PIP_DID = {
    MW1: 'Pip gave all the money that came in. That is not the profit.',
    MW2: 'Pip forgot one of the costs.',
    MW3: 'Pip added the costs instead of taking them away.',
    MW4: 'Pip added the first year\u2019s growth again.',
    MW5: 'Pip gave the whole profit to one owner.',
    MW6: 'Pip gave a price instead of how much it changed.',
    MW7: 'Pip gave the price instead of the week.',
    MM1: 'Pip read the end number. He did not count from the start.',
    MM2: 'Pip added only two sides of the rectangle.',
    MM3: 'Pip mixed up area and perimeter.',
    MG1: 'Pip used 100 degrees for a right angle.',
    MG2: 'Pip went up first, then across.',
    MY1: 'Pip counted the coins. He did not add what they are worth.',
    MY2: 'Pip took each digit from 10. He did not count up to 100 cents.',
    MT4: 'Pip forgot that an hour has 60 minutes.',
    M01: 'Pip took the small digit from the big one.',
    M02: 'Pip broke a ten. He forgot there is 1 fewer ten.',
    M04: 'The top digit was 0. Pip just wrote the bottom digit.',
    M05: 'Pip put two digits in one place. He did not make a ten.',
    M06: 'Pip made a ten. He forgot to add it to the tens.',
    M07: 'Pip used the digit by itself. He forgot what its place makes it worth.',
    M08: 'Pip left out a zero that holds an empty place.',
    M09: 'Pip wrote the parts side by side. He did not add them.',
    M11: 'Pip cut off the end. He did not find the closer number.',
    M12: 'Pip counted the first number too. So the answer is off by 1.',
    M13: 'Pip took away in the wrong order.',
    M14: 'Pip picked plus or minus from one word. He did not read the whole story.',
    M15: 'Pip added the numbers instead of multiplying.',
    M16: 'Pip mixed up times 0 and times 1.',
    M18: 'Pip used a fact next door: one group too many or too few.',
    MC1: 'Pip took every digit from 10. Only the last one comes from 10.',
    MN1: 'Pip counted each jump as 1. Each jump was bigger.',
    MN3: 'Pip made 10 groups. He forgot to take 1 group away.',
    MN4: 'Pip took away instead of finding how many groups.',
    MN5: 'Pip multiplied by the tens but lost the zero.',
    MN6: 'Pip did the first step and then stopped.',
    MP1: 'Pip added the numbers. He did not find the missing part.',
    ME1: 'Pip thought = means "write the answer next".',
    M1T: 'Pip changed the ones instead of the tens.',
    MF11: 'Pip counted the parts that are not shaded.',
    MF12: 'Pip counted the tick marks instead of the jumps.',
    MF1: 'Pip added the same number to the top and bottom. He should multiply.',
    MF2: 'Pip thought a bigger bottom number means a bigger fraction.',
    MF3: 'Pip added the bottom numbers too.',
    MF4: 'Pip just added the whole number to the top.',
    MF6: 'Pip added tenths and hundredths without changing the tenths first.',
    MF7: 'Pip added the tops too soon. First make the pieces the same size.',
    MF8: 'Pip divided the other way round.',
    MF9: 'Pip mixed up the tops and bottoms. Multiply top by top.',
    MF10: 'Pip made the pieces bigger instead of smaller.',
    MD1: 'Pip wrote hundredths in the tenths place.',
    MD2: 'Pip thought the decimal with more digits is bigger.',
    MD3: 'Pip put zeros on the end. He did not move the digits.',
    MD4: 'Pip mixed up the tenths and hundredths places.',
    MD5: 'Pip lined up the last digits. Line up the decimal points.',
    MD6: 'Pip put the decimal point in the wrong place.',
    MD7: 'Pip thought dividing always makes a number smaller.',
    MX1: 'Pip wrote the parts side by side instead of adding them.',
    MX2: 'Pip found only two of the four parts.',
    MR1: 'Pip left a remainder big enough for one more group.',
    MO1: 'Pip worked left to right. He forgot the order rules.',
    MF13: 'Pip kept the same top number. The parts got smaller, so he needs more.',
    MM7: 'Pip counted the other unit.',
    PT1: 'Pip added the gap. He did not find how many times as big.',
    DG1: 'Pip read the number for the wrong group.',
    DG2: 'Pip counted the pictures instead of using the key.',
    DG3: 'Pip left out one group.',
    MG3: 'Pip read the other row of numbers.',
    MG4: 'Pip gave the end number, not the angle.',
    MM6: 'Pip multiplied when the unit got bigger.',
    SH1: 'Pip counted only the parts in front.',
    SH2: 'Pip mixed up edges and corners.',
    SH3: 'Pip counted only the pieces in the picture.',
    DG6: 'Pip gave the length instead of counting the marks.',
    DG7: 'Pip gave the total instead of each share.',
    MM4: 'Pip added instead of multiplying.',
    MM5: 'Pip used 100 small units for one big unit.'
  };
  const MIS_FAMILIES = [
    ['MW1', 'MW2', 'MW3', 'M14', 'MN6'], ['MW4', 'MW5', 'M15', 'MN6'], ['MW6', 'MW7', 'MW1', 'MN6'],
    ['MM1', 'MM2', 'MM3', 'M12', 'M15'], ['MG1', 'MG2', 'MG3', 'MG4', 'MT4', 'M14'], ['DG1', 'DG2', 'DG3', 'DG6', 'DG7', 'M14'], ['MM4', 'MM5', 'MM6', 'MT4', 'M15'], ['SH1', 'SH2', 'SH3', 'M15'],
    ['MY1', 'MY2', 'M12', 'M13'], ['MT4', 'M01', 'M02', 'M13'],
    ['M01', 'M02', 'M04', 'M05', 'M06', 'M12', 'M13', 'M1T', 'MP1', 'ME1', 'MC1', 'M14', 'MN6'],
    ['M07', 'M08', 'M09', 'M11', 'MN1', 'M1T'],
    ['M15', 'M16', 'M18', 'MN3', 'MN4', 'MN5', 'MX1', 'MX2', 'MR1', 'MO1'],
    ['MF1', 'MF2', 'MF3', 'MF4', 'MF6', 'MF7', 'MF8', 'MF9', 'MF10', 'MF11', 'MF12'],
    ['MD1', 'MD2', 'MD3', 'MD4', 'MD5', 'MD6', 'MD7'],
    // the missing topics (Dec 25, 2026): lists of their own, so the older lists draw the same reasons as before
    ['MF13', 'MF1', 'MF11', 'MF12'], ['MM7', 'MM1', 'M12'], ['PT1', 'M15', 'MN1', 'M12']
  ];
  // the first grade in which a child can make each mistake (content review G1, Dec 23, 2026): the wrong reasons in "Fix Pip's
  // mistake" never need math from a later grade. test/content_fixes.test.js checks it against the questions.
  const MIS_GRADE = { M07: 1, M09: 1, M12: 1, M13: 1, M14: 1, M1T: 1, MP1: 1, ME1: 1, DG1: 1, DG3: 1, SH1: 1, SH3: 1,
    M01: 2, M02: 2, M04: 2, M05: 2, M06: 2, M08: 2, MC1: 2, MN1: 2, MY1: 2, MM1: 2, MM7: 2, DG6: 2, SH2: 2,
    M11: 3, M15: 3, M16: 3, M18: 3, MN3: 3, MN4: 3, MN5: 3, MN6: 3, MF11: 3, MF12: 3, MF13: 3, MF1: 3, MF2: 3, MT4: 3, MM2: 3, MM3: 3, MW1: 3, MW2: 3, MW3: 3, DG2: 3,
    MX1: 4, MX2: 4, MR1: 4, MF3: 4, MF4: 4, MF6: 4, MD1: 4, MD2: 4, MD4: 4, MY2: 4, MG1: 4, MG3: 4, MG4: 4, MW5: 4, MM4: 4, MM5: 4,
    MO1: 5, PT1: 5, MD3: 5, MD5: 5, MD6: 5, MD7: 5, MF7: 5, MF8: 5, MF9: 5, MF10: 5, MG2: 5, MW4: 5, MW6: 5, MW7: 5, DG7: 5, MM6: 5 };
  // reasons from the same topics that fit the grade; when a topic has too few, the ones every grade knows
  function reasonPool(mis, grade) {
    const fits = (k) => k !== mis && PIP_DID[k] && MIS_GRADE[k] <= grade;
    const pool = [...new Set([].concat(...MIS_FAMILIES.filter((f) => f.includes(mis))))].filter(fits);
    ['M14', 'M12', 'M13'].forEach((k) => { if (pool.length < 2 && fits(k) && !pool.includes(k)) pool.push(k); });
    return pool;
  }
  // a worked line with Pip's wrong answer: "43 − 17 = ?" becomes "43 − 17 = 34"
  function makeMistake(skill, r) {
    for (let tries = 0; tries < 40; tries++) {
      const base = GEN[skill](r);
      if (base.format !== 'number') continue;
      let keys = Object.keys(base.predicted || {}).filter((k) => PIP_DID[k]);
      // the right reason fits the grade too, wherever the skill has one that does
      const atGrade = keys.filter((k) => MIS_GRADE[k] <= gradeOf(skill) && base.predicted[k] !== null && base.predicted[k] !== undefined);
      if (atGrade.length) keys = atGrade;
      if (!keys.length) continue;
      const wrong = base.predicted[r.pick(keys)], res = check(base, wrong);
      if (res.correct || !PIP_DID[res.misconception]) continue;
      const mis = res.misconception;
      const shown = /= \?$/.test(base.prompt) ? base.prompt.replace(/= \?$/, '= ' + wrong) : base.prompt + (/[.?!]$/.test(base.prompt) ? '' : '.') + ' Pip wrote ' + wrong + '.';
      // wrong reasons come from the same topic, so the child has to think about this problem
      const family = base.reasons || MIS_FAMILIES.find((f) => f.includes(mis)) || Object.keys(PIP_DID);
      const pool = family.filter((k) => k !== mis && PIP_DID[k]);
      const others = [];
      while (others.length < 2 && others.length < pool.length) { const k = r.pick(pool); if (!others.includes(k)) others.push(k); }
      // a drawn reason from a later grade is swapped for one that fits (its own random stream, so sheet codes print as before)
      const fit = reasonPool(mis, gradeOf(skill)), own = makeRng(Number(String(wrong).replace(/\D/g, '').slice(0, 9)) + 17);
      others.forEach((k, i) => { if (MIS_GRADE[k] > gradeOf(skill)) { const left = fit.filter((x) => !others.includes(x)); if (left.length) others[i] = own.pick(left); } });
      const options = [mis].concat(others).map((k) => ({ k, text: PIP_DID[k] }));
      for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
      const lines = /= \?$/.test(base.prompt) ? [shown] : [base.prompt, 'Pip’s answer: ' + wrong];
      return { skill, format: 'mistake', prompt: shown, lines, base, wrong, mis, options, answer: base.answer, predicted: base.predicted, steps: base.steps, model: base.model, highlight: base.highlight };
    }
    return null;
  }

  // ---------- Tenbright 2.0 Phase 4: new kinds of evidence ----------
  // Same math, new story: the item's own numbers told as a short story. The steps, the answer and the clues stay the
  // engine's, so every number still comes from the engine. Story sentences reuse the word-problem wording.
  const NO_TRANSFER = /^(WP|C114$|F411$|C108$|FR0[34]$|PT01$)/;
  function makeTransfer(skill, r) {
    if (NO_TRANSFER.test(skill)) return null;
    for (let tries = 0; tries < 30; tries++) {
      const it = GEN[skill](r);
      const { a, b, op } = it;
      if (it.format !== 'number' || !op || typeof a !== 'number' || typeof b !== 'number' || !Number.isInteger(a) || !Number.isInteger(b)) continue;
      if (!/^\d+$/.test(it.answer) || /\d\.\d|\//.test(it.prompt) || a < 1 || b < 1) continue;
      const c = Number(it.answer);
      const name = r.pick(NAMES), thing = r.pick(THINGS);
      let prompt = null;
      if (op === '+' && a + b === c) prompt = name + ' had ' + a + ' ' + thing + '. ' + name + ' found ' + b + ' more. How many ' + thing + ' now?';
      else if (op === '−' && a - b === c) prompt = name + ' had ' + a + ' ' + thing + ' and gave away ' + b + '. How many are left?';
      else if (op === '×' && a * b === c && Math.min(a, b) <= 99 && Math.min(a, b) >= 2) { const g = Math.min(a, b), e = Math.max(a, b); prompt = 'There are ' + g + ' ' + r.pick(['bags', 'boxes', 'baskets', 'rows']) + ' with ' + e + ' ' + thing + ' in each. How many ' + thing + ' in all?'; }
      else if (op === '÷' && a === b * c && b >= 2) { let other = r.pick(NAMES); while (other === name) other = r.pick(NAMES); prompt = name + ' has ' + a + ' ' + thing + '. That is ' + b + ' times as many as ' + other + '. How many does ' + other + ' have?'; }
      // the story must need the skill itself, not only its last sum: layers for volume, a rule used week after week for patterns (QC, Dec 24, 2026)
      if (skill === 'F515') { const m = it.model; prompt = 'A toy box has ' + m.h + ' layers of cubes. Each layer has ' + m.w + ' rows of ' + m.l + ' cubes. How many cubes fill the box?'; }
      else if (skill === 'F412') { if (op !== '+') continue; prompt = name + ' has ' + (a - 3 * b) + ' ' + thing + '. ' + name + ' gets ' + b + ' more each week. How many ' + thing + ' after 4 weeks?'; }
      if (!prompt) continue;
      return Object.assign({}, it, { prompt, kind: 'transfer', story: true, from: it.prompt, model: Object.assign({}, it.model, { obj: OBJ[thing] }) });
    }
    return null;
  }
  // Fill in the missing step: Pip's worked steps with one result left out. The answer is that step's own number.
  // a number with thousands commas or a plain number (a comma after it, as in "= 16, make a ten", is not part of it)
  const STEP_RESULT = /= (\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?![\d,.]*\d)(?!\/| R)/g;
  function stepResult(s) { let m, last = null; STEP_RESULT.lastIndex = 0; while ((m = STEP_RESULT.exec(s))) last = m; return last; }
  function makeStepFill(skill, r) {
    for (let tries = 0; tries < 30; tries++) {
      const it = GEN[skill](r);
      if (!it.steps || it.steps.length < 2 || it.format === 'build') continue;
      const can = [];
      it.steps.slice(0, -1).forEach((s, k) => {
        const m = stepResult(s); if (!m) return;
        const v = m[1].replace(/,/g, ''), before = (s.slice(0, m.index).match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => Number(x.replace(/,/g, '')));
        // a real result: not the final answer, written the way it is typed, and not just a number from the same step rewritten
        if (v !== it.answer && normalize(v) === v && !before.includes(Number(v))) can.push(k);
      });
      if (!can.length) continue;
      const k = r.pick(can), m = stepResult(it.steps[k]);
      const answer = m[1].replace(/,/g, '');
      return { skill, format: 'stepfill', kind: 'stepfill', prompt: it.prompt, base: it, steps: it.steps, blank: { step: k, at: m.index + 2, len: m[1].length }, answer, predicted: {}, model: it.model, decimal: /\./.test(answer) };
    }
    return null;
  }
  // ---------- "Where will I use this?" (Real-World Math plan, step 1, Nov 28, 2026) ----------
  // One real-life line per skill, and one question set in real life. The question is always the engine's own:
  // the same math in a new story (makeTransfer), a question that is already a story, or the skill's question with a
  // real-life sentence before it that only repeats numbers from the question. Lines make no outcome claims.
  const USE_REAL = {
    C101: 'You count seats, steps and tickets.',
    C102: 'Put two groups of toys together. You are adding!',
    C103: 'Some cookies get eaten. You take away to find what is left.',
    C104: 'Pairs that make 10 help you count money.',
    C105: 'Doubles help when you buy two of the same thing.',
    C106: 'Play three turns. Add the three scores.',
    C107: 'A missing number tells how many more you need.',
    C108: 'The equal sign means fair. Both sides are worth the same, like a fair trade.',
    C109: 'Pencils often come in packs of 10.',
    C110: 'You compare numbers to see which team has more points.',
    C111: 'Count by tens to count dimes.',
    C112: 'You add tens and ones to add two prices.',
    C113: 'Spend 10 dollars. You take away a ten.',
    C114: 'Stories like this happen at home and at school.',
    PV01: 'Ten pennies make a dime, just like 10 ones make 1 ten.',
    PV02: 'Ten dimes make a dollar, just like 10 tens make 100.',
    PV03: 'A shop packs 100 in a box and 10 in a pack.',
    PV04: 'Is it 5 dollars or 500 dollars? The place of the 5 tells you.',
    PV05: 'Shops count in hundreds, tens and ones.',
    PV06: 'Checks and tickets write numbers in words.',
    PV07: 'Skip-counting helps you count nickels, dimes and boxes.',
    PV08: 'A zero holds a place. 105 dollars is not 15 dollars!',
    PV09: 'A cashier can swap 1 ten for 10 ones to make change.',
    PV10: 'You compare numbers to find the lower price.',
    PV11: 'A number line works like a road map or a ruler.',
    PV12: 'Prices can go up by 10 or 100 dollars. Adding 10 or 100 helps then.',
    PV13: 'People round to the nearest 10 to make a plan.',
    PV14: 'People round to the nearest 100 when they guess crowds or costs.',
    AS01: 'You add and take away to keep score in a game.',
    AS02: 'Making a ten helps you count change and points in your head.',
    AS03: 'Fact families help you check your work, like checking change.',
    AS04: 'You add 2-digit numbers to find the total of two prices.',
    AS05: 'Shops add prices like these many times a day.',
    AS06: 'You buy something. Take away to find what is left.',
    AS07: 'Breaking a ten is like trading a dime for 10 pennies.',
    AS08: 'You add all the prices to find the total.',
    AS09: 'A round number makes a sum easy. Do it in your head at the shop.',
    AS10: 'Counting up is how a cashier counts out your change.',
    AS11: 'You add 3-digit numbers to plan a long trip.',
    AS12: 'On a trip, you take away 3-digit numbers. Then you know how far is left.',
    AS13: 'Taking away from 100 or 1,000 helps you find change from a big bill.',
    AS14: 'Adding in columns is how people check a bill line by line.',
    AS15: 'Taking away in columns helps you check a budget.',
    AS16: 'An estimate tells you if you have enough money before you pay.',
    AS17: 'Knowing why a way works helps you catch mistakes in a bill.',
    MU01: 'Odd and even tells you if everyone can have a partner.',
    MU02: 'Arrays are rows and columns. Think of seats in a theater or eggs in a carton.',
    MU03: 'Equal groups help you count packs of juice or boxes of crayons.',
    MU04: 'Skip-counting helps you find the cost of many things with the same price.',
    MU05: 'Turn-around facts: 3 rows of 5 is the same as 5 rows of 3.',
    MU06: 'Facts with 2, 5 and 10 help you count coins and pairs of socks.',
    MU07: 'Times 0 and times 1 help you check a cost.',
    MU08: 'Doubling helps you scale a recipe for more people.',
    MU09: 'Facts with 3 and 6 help with packs of 3 and 6. Think of juice boxes.',
    MU10: 'Facts with 9 help you find the cost of 9 things.',
    MU11: 'Facts with 7 help you count days in weeks.',
    MU12: 'Square facts help you find the tiles in a square floor.',
    MU13: 'A missing factor tells you how many packs to buy.',
    MU14: 'Multiplying by tens helps you find costs like 4 tickets at 20 dollars.',
    MU15: 'Patterns help you check a times fact.',
    MU16: 'Times facts help with prices, packs and rows every day.',
    WP01: 'Stories like this happen when things are added or taken away.',
    WP02: 'A class has two parts: here today and away today.',
    WP03: 'Compare stories tell you how much more one thing costs.',
    WP04: 'Equal groups stories help you plan snacks for a party.',
    WP05: 'Two-step stories are like a shopping trip with buying and change.',
    T3: 'A cashier can use this to find change from 100.',
    F301: 'Fractions help you share a pizza or a sandwich fairly.',
    F302: 'Fractions on a line are like marks on a ruler or a measuring cup.',
    F401: 'Big numbers tell how many people live in a city.',
    F402: 'You compare big numbers to see which stadium holds more people.',
    F403: 'People round big numbers to talk about crowds and costs.',
    F404: 'You add and take away big numbers to plan a budget.',
    F405: 'Multiplying helps a shop find the cost of many things.',
    F406: 'Multiplying 2-digit numbers helps you find the seats in a big hall.',
    F407: 'A remainder tells you how many are left over when you make teams.',
    F408: 'Dividing helps you share costs or snacks equally.',
    F409: 'Factors help you arrange chairs in equal rows.',
    F410: '7 chairs make only one equal row. 7 is a prime number.',
    F411: 'Times as many helps you compare prices and sizes.',
    F412: 'Patterns help you plan savings that grow the same each week.',
    F413: 'Equal fractions help you swap measuring cups in a recipe.',
    F414: 'Comparing fractions tells you which share is bigger.',
    F415: 'You add fractions when you mix parts of a cup in a recipe.',
    F416: 'Mixed numbers show amounts like 1 and a half cups.',
    F417: 'A fraction times a number helps you scale a recipe.',
    F418: 'Tenths and hundredths are dimes and pennies of a dollar.',
    F419: 'Comparing decimals tells you which price or time is smaller.',
    F501: 'Parentheses show which step comes first, like in a bill.',
    F502: 'Times 10, 100 and 1,000 helps you change dollars into dimes or pennies.',
    F503: 'Scientists and builders measure to the thousandths.',
    F504: 'Comparing decimals helps you find the faster race time.',
    F505: 'People round decimals to say a price or a weight in an easy way.',
    F506: 'Big multiplying helps a business find the cost of a big order.',
    F507: 'Dividing by 2-digit numbers helps you share a cost among many people.',
    F508: 'You add and take away decimals with prices and measures.',
    F509: 'Multiplying decimals helps you find the cost of many things.',
    F510: 'Dividing decimals helps you split a bill or a ribbon.',
    F511: 'Adding unlike fractions helps when a recipe uses different cups.',
    F512: 'A fraction can show how much each person gets when you share.',
    F513: 'Multiplying fractions helps you take part of a part. Think of half of half a garden.',
    F514: 'Dividing by a fraction tells you how many pieces you can cut.',
    F515: 'Volume tells you how much a box or a tank can hold.',
    MY01: 'Knowing coins helps you pay at a shop.',
    MY02: 'Counting coins helps you know if you have enough money.',
    MY03: 'Money stories happen every time you save or spend.',
    MY04: 'Counting up to a dollar is how you check your change.',
    TM01: 'The clock tells you when school starts.',
    TM02: 'Reading to 5 minutes helps you catch a bus on time.',
    TM03: 'Reading to the minute helps you start a game on time.',
    TM04: 'Elapsed time tells you how long a trip or a movie takes.',
    MS01: 'Builders and makers measure before they cut.',
    MS02: 'Comparing lengths helps you see which ribbon or board is longer.',
    MS03: 'Perimeter tells you how much fence a garden needs.',
    MS04: 'Area tells you how much carpet or how many tiles a floor needs.',
    GE01: 'Builders use triangles and squares in bridges, roofs and walls.',
    GE02: 'Right angles keep walls, doors and tables square.',
    GE03: 'Grids help you read maps and find a place.',
    FN01: 'Shops multiply the price by how many to find the total.',
    FN02: 'A business takes costs away from money that comes in to find the profit.',
    FN04: 'A saving plan tells you how many weeks until you reach a goal.',
    FN03: 'Prices use a decimal point for dollars and cents.',
    FN05: 'Owning a share means owning a part of a company.',
    FN06: 'The price for one helps you find the better buy.',
    FN07: 'Savings can grow year by year, and growth can grow on itself.',
    FN08: 'A price line shows how a price went up and down.',
    DA01: 'A class can count votes with a tally chart.',
    DA02: 'A bar graph shows at a glance which choice has the most.',
    DA03: 'Graphs with a scale show big numbers, like visitors to a park each day.',
    MS06: 'Cooks and builders change feet to inches or kilograms to grams.',
    DA04: 'Scientists mark each measurement on a line plot to see the pattern.',
    DA05: 'Rulers mark halves and quarters, so careful measurements land between whole inches.',
    DA06: 'Builders add the lengths of boards cut to the quarter inch.',
    DA07: 'Sharing water or juice equally means finding the total, then dividing it.',
    GE04: 'Cutting a pizza or a sandwich fairly means making equal shares.',
    MS07: 'Shops weigh fruit in kilograms, and recipes measure water in liters.',
    GE07: 'Builders check for square corners, and roads can run parallel.',
    GE05: 'Windows, doors and tiles are quadrilaterals with their own names.',
    GE08: 'Butterflies, faces and logos often have a line of symmetry.',
    GE06: 'Sorting shapes into families is like sorting animals: a dog is also a mammal.',
    GE10: 'Many clocks are circles. Most doors are rectangles.',
    GE11: 'A ball is a sphere. A can is a cylinder.',
    GE14: 'Small tiles fit together to make a big floor.',
    NB01: 'Put 10 grapes in two bowls. Two parts, one whole!',
    NB02: 'Knowing the parts helps you share things.',
    DV01: 'You divide to share snacks fairly or to put things in equal bags.',
    GE12: 'Box makers count the faces and edges of a box.',
    GE13: 'Stop signs are octagons, and honeycomb cells are hexagons.',
    MS09: 'Line things up to see which is longer.',
    MS08: 'You can measure with clips or blocks.',
    GE09: 'Builders and designers measure angles for ramps, roofs and kites.',
    MS10: 'Cooks, tailors and builders change units both ways to plan and cut.',
    FR01: 'Two of the 1/4 cups hold the same as one 1/2 cup.',
    FR02: 'You compare fractions to see which slice is bigger.',
    FR03: 'Cooks add and take away parts of a cup.',
    FR04: 'You multiply fractions to make half of a recipe.',
    FR05: 'You can tell if a copy is bigger before you make it.',
    EX01: 'Math sentences tell a calculator what to do first.',
    PT01: 'You can compare two savings plans that grow by different amounts.',
    GE15: 'You can cut a sandwich into halves or quarters.',
    WP06: 'You can add three kinds of fruit in a bowl.',
    MS11: 'A good guess tells you if a box will fit on a shelf.',
    MS12: 'Your height is one length. It can be written in feet or inches.',
    GE16: 'Ramps and roof supports are often right triangles.',
    MS13: 'You can find how long a rug is from its area and width.'
  };
  const nums = (s) => String(s).match(/\d[\d,]*(?:\.\d+)?/g) || [];
  const bottom = (s) => { const m = String(s).match(/\/(\d+)/); return m ? m[1] : null; };
  const USE_SET = {
    C106: () => 'Pip plays three turns. He adds the points.',
    C108: () => 'Two teams must have the same number of players.',
    C110: (it) => 'One box has ' + it.a + ' crayons. Another box has ' + it.b + ' crayons.',
    PV01: (it) => 'Pip has ' + it.a + ' bags of 10 marbles and ' + it.b + ' loose marbles.',
    PV02: () => 'A shop packs pencils in boxes of 100 and packs of 10.',
    PV03: () => 'A shop counts beads in boxes of 100, rods of 10 and single beads.',
    PV04: (it) => it.highlight ? 'A bus has the number ' + it.highlight.n + ' on the front.' : null,
    PV05: () => 'A shop counts its stickers in hundreds, tens and ones.',
    PV06: () => 'A sign spells out a number in words.',
    PV07: () => 'Pip is skip-counting the steps up a hill.',
    PV08: () => 'A shop counts beads in boxes of 100, rods of 10 and single beads.',
    PV09: () => 'Pip packs beads in rods of 10.',
    PV10: (it) => typeof it.a === 'number' ? 'One school has ' + it.a + ' children. Another school has ' + it.b + ' children.' : null,
    PV11: () => 'A number line works like a long road with numbers on it.',
    PV13: (it) => 'A shop sells ' + nums(it.prompt)[0] + ' stickers. The owner wants a round number to tell people.',
    PV14: (it) => 'A shop sells ' + nums(it.prompt)[0] + ' stickers. The owner wants a round number to tell people.',
    AS08: (it) => it.list && it.list.length === 3 ? 'A team scores ' + it.list[0] + ', ' + it.list[1] + ' and ' + it.list[2] + ' points in three games.' : null,
    AS16: (it) => { const n = nums(it.prompt); return n.length >= 3 ? 'A family drives ' + n[1] + ' miles one day and ' + n[2] + ' miles the next day.' : null; },
    AS17: () => 'A cashier adds prices like this every day.',
    MU07: (it) => (!it.a || !it.b) ? 'Pip counts toys in boxes.' : 'Pip has ' + it.a + (it.a === 1 ? ' box' : ' boxes') + '. Each box has ' + it.b + (it.b === 1 ? ' toy.' : ' toys.'),
    MU15: () => 'A baker packs muffins in rows.',
    F301: (it) => it.frac ? 'A sandwich is cut into ' + it.frac[1] + ' equal parts.' : null,
    F302: (it) => it.frac ? 'The path from home to the park is cut into ' + it.frac[1] + ' equal parts.' : null,
    F401: (it) => { const n = nums(it.prompt); return /value of the/.test(it.prompt) ? 'A city has ' + n[n.length - 1] + ' people.' : null; },
    F402: (it) => { const n = nums(it.prompt); return n.length === 2 ? 'One city has ' + n[0] + ' people. Another city has ' + n[1] + ' people.' : null; },
    F403: (it) => 'A city has ' + nums(it.prompt)[0] + ' people. A news report uses a round number.',
    F407: (it) => it.divrem ? it.divrem[0] + ' children get into teams of ' + it.divrem[1] + '.' : null,
    F410: (it) => 'A baker wants to put ' + nums(it.prompt)[0] + ' muffins in equal rows.',
    F413: () => 'A recipe uses parts of a cup.',
    F414: (it) => it.fa && it.fb ? 'Pip eats ' + it.a + ' of a pizza. Zuri eats ' + it.b + ' of a pizza of the same size.' : 'A recipe uses parts of a cup.',
    F415: (it) => bottom(it.prompt) ? 'Pip and Zuri share a pizza cut into ' + bottom(it.prompt) + ' equal slices.' : null,
    F416: (it) => bottom(it.prompt) ? 'Pip has pizzas cut into ' + bottom(it.prompt) + ' equal slices.' : null,
    F417: (it) => it.a >= 2 && bottom(it.prompt) ? 'Each of ' + it.a + ' children eats ' + it.b + '/' + bottom(it.prompt) + ' of a pizza.' : null,
    F418: () => 'A dollar is 10 dimes or 100 pennies.',
    F419: (it) => { const n = nums(it.prompt); return n.length === 2 ? 'Two bottles hold ' + n[0] + ' liters and ' + n[1] + ' liters of juice.' : typeof it.a === 'string' ? 'Two bottles hold ' + it.a + ' liters and ' + it.b + ' liters of juice.' : null; },
    F501: () => 'A shopkeeper works out a bill in the right order.',
    F503: (it) => { const n = nums(it.prompt); return 'Zuri weighs a seed. The scale says ' + n[n.length - 1] + ' grams.'; },
    F504: (it) => { const n = nums(it.prompt); const a = n.length === 2 ? n[0] : it.a, b = n.length === 2 ? n[1] : it.b; return a && b ? 'Zuri weighs two seeds: ' + a + ' grams and ' + b + ' grams.' : null; },
    F505: (it) => 'A scale says a bag of rice weighs ' + nums(it.prompt)[0] + ' kilograms.',
    F508: () => 'Zuri measures ribbons in meters.',
    F509: () => 'Zuri measures ribbons in meters.',
    F510: () => 'Zuri cuts a ribbon into equal pieces.',
    F511: () => 'A recipe uses parts of a cup.',
    F513: () => 'Zuri plants part of a garden bed.',
    F514: () => 'Zuri cuts ribbons into equal pieces.',
    MU01: (it) => /^Is \d+ odd or even\?$/.test(it.prompt) ? nums(it.prompt)[0] + ' children want to work in pairs.' : null,
    F512: (it) => { const m = it.prompt.match(/^(\d+) ÷ (\d+) = \?\/\d+$/); return m ? m[2] + ' children share ' + m[1] + (m[1] === '1' ? ' pizza' : ' pizzas') + ' equally.' : null; },
    MS04: (it) => /squares cover/.test(it.prompt) ? 'Zuri covers a floor with square tiles.' : null,
    TM01: () => 'Lunch starts at the time on this clock.',
    TM02: () => 'Lunch starts at the time on this clock.',
    TM03: () => 'Lunch starts at the time on this clock.',
    GE01: () => 'Builders use shapes like this in bridges and roofs.',
    GE02: () => 'A carpenter fits two pieces of wood into a corner.',
    GE03: () => 'A map uses a grid to show where places are.',
    DA01: () => 'After a nature walk, the class sorted what they found.',
    DA02: () => 'The class made a graph of what they collected.',
    DA03: () => 'A museum shows how many things it has on a graph.',
    MS06: () => 'Zuri is building a bookshelf and checks her measurements.',
    DA04: () => 'The class measured what they found and marked each length.',
    DA05: () => 'The class measured to the nearest quarter inch.',
    DA06: () => 'Zuri lines up what the class measured.',
    DA07: () => 'The class is getting ready for a science experiment.',
    GE04: () => 'Zuri shares food fairly with the class.',
    MS07: () => 'Zuri measures for a science experiment.',
    GE07: () => 'Zuri checks the corners of a picture frame she is building.',
    GE05: () => 'Zuri sorts the tiles for a mosaic.',
    GE08: () => 'Zuri folds paper shapes to make a mirror pattern.',
    GE06: () => 'Zuri labels the shapes in her art book.',
    GE10: () => 'Zuri looks for shapes on a walk.',
    GE11: () => 'Zuri sorts the toys in the playroom.',
    GE14: () => 'Zuri makes a picture from pattern blocks.',
    NB01: () => 'Pip puts beads in two cups.',
    NB02: () => 'Pip puts shells in two baskets.',
    DV01: () => 'Pip packs things into equal bags for a picnic.',
    GE12: () => 'Zuri builds shapes with sticks and clay.',
    GE13: () => 'Zuri draws shapes for a mosaic.',
    MS09: () => 'Zuri picks ribbons for a present.',
    MS08: () => 'Zuri has no ruler, so she uses paper clips.',
    GE09: () => 'Zuri measures the angle of a kite she is building.',
    MS10: () => 'Zuri plans supplies for a class project.',
    FR01: () => 'Pip folds paper strips into equal parts.',
    FR02: (it) => it.signs ? 'Pip and Zuri share two paper strips of the same size.' : null,
    FR05: () => 'Zuri plans a poster for the class.',
    EX01: () => 'Pip tells a calculator what to do.',
    GE15: () => 'Zuri shares food at school.',
    MS11: () => 'Zuri guesses first, before she measures.',
    MS12: () => 'Zuri measures things for the classroom.',
    GE16: () => 'Zuri checks the pieces for a kite.',
    MS13: () => 'Zuri plans a rug for the reading corner.'
  };
  function useIt(skill, r) {
    if (!GEN[skill]) return null;
    if (USE_SET[skill]) {
      for (let tries = 0; tries < 20; tries++) {
        const it = GEN[skill](r);
        if (it.format === 'build') continue;
        const s = USE_SET[skill](it);
        if (s) return Object.assign({}, it, { prompt: s + ' ' + it.prompt, useit: true, setting: s, from: it.prompt });
      }
    }
    const t = makeTransfer(skill, r);
    if (t) return Object.assign(t, { useit: true });
    for (let tries = 0; tries < 20; tries++) { const it = GEN[skill](r); if (it.format !== 'build') return Object.assign(it, { useit: true }); }
    return null;
  }
  // which new kinds a skill can offer (sampled once, with a fixed seed, so the answer never changes)
  const CAN = {};
  function canOffer(skill) {
    if (CAN[skill]) return CAN[skill];
    const r = makeRng(skill.split('').reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7));
    let transfer = false, stepfill = false;
    for (let i = 0; i < 6 && !(transfer && stepfill); i++) { transfer = transfer || !!makeTransfer(skill, r); stepfill = stepfill || !!makeStepFill(skill, r); }
    return (CAN[skill] = { transfer, stepfill, reason: true });
  }
  // the kinds of evidence a skill has so far: right on the first try, with at most a small nudge
  function evidence(st) {
    const a = st.attempts || [], ok = (x) => x.correct && x.hint <= 1;
    return {
      independent: a.filter((x) => (x.kind || 'plain') === 'plain' && ok(x)).length,
      transfer: a.some((x) => x.kind === 'transfer' && ok(x)),
      stepfill: a.some((x) => x.kind === 'stepfill' && ok(x)),
      reason: !!(st.why && st.why.right > 0) || a.some((x) => x.kind === 'mistake' && ok(x))
    };
  }
  // mastery needs separate kinds of evidence: at least two of story, missing step and reason, where the skill has them
  function evidenceMissing(st, skill) {
    const can = canOffer(skill), ev = evidence(st);
    const kinds = ['transfer', 'stepfill', 'reason'].filter((k) => can[k]);
    const have = kinds.filter((k) => ev[k]);
    if (have.length >= Math.min(2, kinds.length)) return [];
    return kinds.filter((k) => !ev[k]);
  }

  // ---------- explanation variants: a miss after one explanation brings a different one ----------
  const EXPLAIN_KINDS = ['steps', 'picture', 'idea'];
  function explainState(st) { return (st.explain = st.explain || { tried: {}, pending: null, avoid: null }); }
  function explainPick(st) {
    const x = explainState(st), rate = (k) => { const t = x.tried[k]; return t && t[0] ? t[1] / t[0] : null; };
    let pool = EXPLAIN_KINDS.filter((k) => k !== x.avoid);
    const untried = pool.filter((k) => !x.tried[k]);
    if (x.avoid && untried.length) return untried[0];
    // otherwise the one that has worked best so far; steps first when nothing is known
    pool = pool.slice().sort((p, q) => (rate(q) ?? 0.5) - (rate(p) ?? 0.5) || EXPLAIN_KINDS.indexOf(p) - EXPLAIN_KINDS.indexOf(q));
    return pool[0];
  }
  function explainShown(st, kind) { if (EXPLAIN_KINDS.includes(kind)) explainState(st).pending = kind; }
  // the next first try at the skill tells whether the explanation helped
  function explainOutcome(st, correct) {
    const x = st.explain; if (!x || !x.pending) return;
    const t = (x.tried[x.pending] = x.tried[x.pending] || [0, 0]);
    t[0]++; if (correct) t[1]++;
    x.avoid = correct ? null : x.pending;
    x.pending = null;
  }
  // what has helped most, once there is enough to say (for the parent page)
  function explainBest(st) {
    const x = st.explain; if (!x) return null;
    const ok = EXPLAIN_KINDS.filter((k) => x.tried[k] && x.tried[k][0] >= 2 && x.tried[k][1] / x.tried[k][0] >= 0.5);
    ok.sort((p, q) => x.tried[q][1] / x.tried[q][0] - x.tried[p][1] / x.tried[p][0]);
    return ok[0] || null;
  }

  // ---------- Another way (Math Tricks & Treats pilot, owner approved Dec 4, 2026) ----------
  // Two or three valid ways to solve the same adding or taking-away problem, each a list of true number sentences that
  // ends at the engine's answer. A way is offered only when its condition holds (near doubles only when the numbers are
  // 1 or 2 apart, make a ten only when the sum passes a ten, and so on), so no "trick" is shown where it does not work.
  // Pilot: Grades 1-2 adding and taking away. docs/MATH_TRICKS_ASSESSMENT.md.
  // Phase 3 (Dec 11, 2026): the multiplication facts and division facts join, with ways to multiply and divide
  const WAYS_PILOT = ['C102', 'C103', 'C104', 'C105', 'C107', 'C114', 'AS01', 'AS02', 'AS04', 'AS05', 'AS06', 'AS07', 'AS10', 'MU08', 'MU10', 'MU11', 'MU12', 'MU16', 'MU13', 'DV01'];
  const AN = (a, op, b, c) => a + ' ' + op + ' ' + b + ' = ' + c;
  const WAYS = {
    'count-on': { name: 'Count on', why: 'Start at the bigger number. Count on the smaller one.', op: '+',
      ok: (a, b) => Math.min(a, b) >= 1 && Math.min(a, b) <= 3,
      steps: (a, b) => { const big = Math.max(a, b), small = Math.min(a, b), out = []; for (let i = 0; i < small; i++) out.push(AN(big + i, '+', 1, big + i + 1)); return out; } },
    'make-ten': { name: 'Make a ten', why: 'Move a few ones to make a ten. Tens are easy to add.', op: '+',
      ok: (a, b) => { const big = Math.max(a, b), small = Math.min(a, b), k = 10 - (big % 10); return big % 10 !== 0 && small > k && (small < 10 || (big % 10) + (small % 10) >= 10); },
      steps: (a, b) => { const big = Math.max(a, b), small = Math.min(a, b), k = 10 - (big % 10); return [AN(big, '+', k, big + k), AN(big + k, '+', small - k, a + b)]; } },
    doubles: { name: 'Doubles', why: 'Two of the same number is a double.', op: '+',
      ok: (a, b) => a === b && a >= 2,
      steps: (a, b) => [AN(a, '+', b, a + b)] },
    'near-doubles': { name: 'Near doubles', why: 'The numbers are close. Use a double. Add the extra.', op: '+',
      ok: (a, b) => { const d = Math.abs(a - b); return (d === 1 || d === 2) && Math.min(a, b) >= 2 && Math.max(a, b) <= 50; },
      steps: (a, b) => { const s = Math.min(a, b), d = Math.abs(a - b); return [AN(s, '+', s, 2 * s), AN(2 * s, '+', d, a + b)]; } },
    'double-down': { name: 'Double the bigger', why: 'Double the bigger number, then take off the extra.', op: '+',
      ok: (a, b) => { const d = Math.abs(a - b); return (d === 1 || d === 2) && Math.min(a, b) >= 2 && Math.max(a, b) <= 50; },
      steps: (a, b) => { const g = Math.max(a, b), d = Math.abs(a - b); return [AN(g, '+', g, 2 * g), AN(2 * g, '−', d, a + b)]; } },
    'tens-ones': { name: 'Tens and ones', why: 'Add the tens. Add the ones. Put them together.', op: '+',
      ok: (a, b) => a >= 10 && b >= 10 && a % 10 > 0 && b % 10 > 0,
      steps: (a, b) => { const T = a - (a % 10) + b - (b % 10), O = (a % 10) + (b % 10); return [AN(a - (a % 10), '+', b - (b % 10), T), AN(a % 10, '+', b % 10, O), AN(T, '+', O, a + b)]; },
      orders: [[1, 0, 2]] },
    jump: { name: 'Jump tens, then ones', why: 'Jump the tens first, then the ones.', op: '+',
      ok: (a, b) => Math.min(a, b) >= 10 && Math.min(a, b) % 10 > 0 && Math.max(a, b) % 10 > 0,
      steps: (a, b) => { const big = Math.max(a, b), small = Math.min(a, b), t = small - (small % 10); return [AN(big, '+', t, big + t), AN(big + t, '+', small % 10, a + b)]; } },
    friendly: { name: 'Round number', why: 'Add an easy round number. Then take off the extra.', op: '+',
      ok: (a, b) => { const small = Math.min(a, b); return small % 10 >= 8 && Math.max(a, b) >= 2; },
      steps: (a, b) => { const big = Math.max(a, b), small = Math.min(a, b), k = 10 - (small % 10); return [AN(big, '+', small + k, big + small + k), AN(big + small + k, '−', k, a + b)]; } },
    'count-back': { name: 'Count back', why: 'Start at the bigger number and count back.', op: '−',
      ok: (a, b) => b >= 1 && b <= 3 && a - b >= 0,
      steps: (a, b) => { const out = []; for (let i = 0; i < b; i++) out.push(AN(a - i, '−', 1, a - i - 1)); return out; } },
    'think-add': { name: 'Think adding', why: 'Adding and taking away undo each other.', op: '−',
      ok: (a, b) => a <= 20 && b >= 1 && a - b >= 1,
      steps: (a, b) => [AN(b, '+', a - b, a), AN(a, '−', b, a - b)] },
    'back-to-ten': { name: 'Back to a ten', why: 'First take away to get to a ten. Then take away the rest.', op: '−',
      ok: (a, b) => a % 10 > 0 && b > a % 10 && a - b >= 0,
      steps: (a, b) => { const k = a % 10; return [AN(a, '−', k, a - k), AN(a - k, '−', b - k, a - b)]; } },
    'count-up': { name: 'Count up', why: 'Hop up from the smaller number to the bigger one. The hops add up to the difference.', op: '−',
      ok: (a, b) => { const t = Math.ceil(b / 10) * 10; return b % 10 > 0 && t < a && b >= 1; },
      steps: (a, b) => { const t = Math.ceil(b / 10) * 10; return [AN(b, '+', t - b, t), AN(t, '+', a - t, a), AN(t - b, '+', a - t, a - b)]; } },
    'tens-ones-sub': { name: 'Tens and ones', why: 'Take tens from tens. Take ones from ones. Put them together.', op: '−',
      ok: (a, b) => a >= 10 && b >= 10 && a % 10 > b % 10 && b % 10 > 0 && a - (a % 10) > b - (b % 10),
      steps: (a, b) => { const T = a - (a % 10) - (b - (b % 10)), O = (a % 10) - (b % 10); return [AN(a - (a % 10), '−', b - (b % 10), T), AN(a % 10, '−', b % 10, O), AN(T, '+', O, a - b)]; },
      orders: [[1, 0, 2]] },
    'jump-back': { name: 'Jump back tens, then ones', why: 'Jump back the tens first, then the ones.', op: '−',
      ok: (a, b) => b >= 10 && b % 10 > 0 && a - b >= 0,
      steps: (a, b) => { const t = b - (b % 10); return [AN(a, '−', t, a - t), AN(a - t, '−', b % 10, a - b)]; } },
    'friendly-sub': { name: 'Round number', why: 'Take away a round number, then give back the extra.', op: '−',
      ok: (a, b) => { const k = 10 - (b % 10); return b % 10 >= 8 && a > b + k; },
      steps: (a, b) => { const k = 10 - (b % 10); return [AN(a, '−', b + k, a - b - k), AN(a - b - k, '+', k, a - b)]; } },
    // Phase 3 (Dec 11, 2026): ways to multiply and divide, each offered only where it fits. For × the numbers are the two
    // factors; for ÷ they are the number shared and the number in each group (or of groups).
    'double-double': { name: 'Double, then double again', why: 'Times 4 is a double of a double. Times 8 doubles once more.', op: '×',
      ok: (a, b) => { const f = [4, 8].includes(a) ? a : [4, 8].includes(b) ? b : 0, x = f === a ? b : a; return f > 0 && x >= 2 && x <= 10; },
      steps: (a, b) => { const f = [4, 8].includes(a) ? a : b, x = f === a ? b : a, out = [AN(2, '×', x, 2 * x), AN(2 * x, '+', 2 * x, 4 * x)]; if (f === 8) out.push(AN(4 * x, '+', 4 * x, 8 * x)); return out; } },
    'ten-less-one': { name: 'Ten groups take away one', why: '9 groups is 10 groups take away one group.', op: '×',
      ok: (a, b) => { const x = a === 9 ? b : b === 9 ? a : 0; return x >= 2 && x <= 10; },
      steps: (a, b) => { const x = a === 9 ? b : a; return [AN(10, '×', x, 10 * x), AN(10 * x, '−', x, 9 * x)]; } },
    'five-and-more': { name: 'Split into 5 and the rest', why: 'Times 5 is easy. Then add the groups that are left.', op: '×',
      ok: (a, b) => { const f = a >= 6 && a <= 9 ? a : b >= 6 && b <= 9 ? b : 0, x = f === a ? b : a; return f > 0 && x >= 2 && x <= 10; },
      steps: (a, b) => { const f = a >= 6 && a <= 9 ? a : b, x = f === a ? b : a; return [AN(5, '×', x, 5 * x), AN(f - 5, '×', x, (f - 5) * x), AN(5 * x, '+', (f - 5) * x, f * x)]; } },
    'skip-count': { name: 'Skip-count', why: 'Count by the same number again and again.', op: '×',
      ok: (a, b) => { const n = Math.min(a, b), x = Math.max(a, b); return n >= 2 && n <= 5 && x >= 2 && x <= 10; },
      steps: (a, b) => { const n = Math.min(a, b), x = Math.max(a, b), out = []; for (let k = 1; k < n; k++) out.push(AN(k * x, '+', x, (k + 1) * x)); return out; } },
    'think-multiply': { name: 'Think multiplying', why: 'Dividing and multiplying undo each other.', op: '÷',
      ok: (a, b) => b >= 2 && a % b === 0 && a / b >= 2 && a <= 100,
      steps: (a, b) => [AN(b, '×', a / b, a), AN(a, '÷', b, a / b)] },
    halve: { name: 'Halve, then halve again', why: 'Dividing by 4 is halving two times.', op: '÷',
      ok: (a, b) => (b === 4 || b === 8) && a % b === 0 && a / b >= 2,
      steps: (a, b) => { const out = [AN(a, '÷', 2, a / 2), AN(a / 2, '÷', 2, a / 4)]; if (b === 8) out.push(AN(a / 4, '÷', 2, a / 8)); return out; } },
    'count-groups': { name: 'Count by groups', why: 'Count by the number until you reach the total. Count your jumps.', op: '÷',
      ok: (a, b) => b >= 2 && a % b === 0 && a / b >= 2 && a / b <= 5,
      steps: (a, b) => { const q = a / b, out = []; for (let k = 1; k < q; k++) out.push(AN(k * b, '+', b, (k + 1) * b)); out.push(AN(a, '÷', b, q)); return out; } }
  };
  // the way each skill's lesson teaches, when it fits the problem (else the first way that fits)
  const SKILL_WAY = { C102: 'count-on', C103: 'count-back', C104: 'think-add', C105: 'doubles', C107: 'count-up', C112: 'jump', C113: 'tens-ones-sub', AS01: 'make-ten', AS02: 'make-ten', AS04: 'tens-ones', AS05: 'make-ten', AS06: 'tens-ones-sub', AS07: 'back-to-ten', AS10: 'count-up', MU08: 'double-double', MU10: 'ten-less-one', MU11: 'five-and-more', MU13: 'think-multiply', DV01: 'think-multiply' };
  // Every Number Has a Friend (Dec 11, 2026): to take away, think adding comes first wherever it fits (within 20), so
  // 9 − 4 is seen as 4 + 5 = 9 before counting.
  const WAY_ORDER = { '+': ['make-ten', 'doubles', 'near-doubles', 'double-down', 'count-on', 'tens-ones', 'jump', 'friendly'], '−': ['think-add', 'count-up', 'back-to-ten', 'count-back', 'tens-ones-sub', 'jump-back', 'friendly-sub'], '×': ['double-double', 'ten-less-one', 'five-and-more', 'skip-count'], '÷': ['think-multiply', 'halve', 'count-groups'] };
  function wayOf(id, a, b) { const W = WAYS[id], steps = W.steps(a, b); return { id, name: W.name, why: W.why, steps, n: steps.length }; }
  // the problem's two numbers and its sign, for the plain adding and taking-away questions of the pilot
  function waysProblem(item) {
    if (!item || !WAYS_PILOT.includes(item.skill) || !['number', 'choice'].includes(item.format)) return null;
    const a = Number(item.a), b = Number(item.b);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || !['+', '−', '×', '÷'].includes(item.op)) return null;
    if (item.op === '÷' && (b < 1 || a % b !== 0)) return null;
    if (item.op === '−' && a < b) return null;
    return { a, b, op: item.op };
  }
  function ways(item) {
    const p = waysProblem(item);
    if (!p) return null;
    const fit = WAY_ORDER[p.op].filter((id) => WAYS[id].ok(p.a, p.b));
    if (fit.length < 2) return null;
    const taughtId = fit.includes(SKILL_WAY[item.skill]) ? SKILL_WAY[item.skill] : fit[0];
    return { a: p.a, b: p.b, op: p.op, answer: Number(item.answer), taught: wayOf(taughtId, p.a, p.b), others: fit.filter((id) => id !== taughtId).map((id) => wayOf(id, p.a, p.b)) };
  }
  // the evaluator the tests and Teach Pip use: is "a + b = c" true?
  function sentenceTrue(s) {
    const m = /^(\d+) ([+−×÷]) (\d+) = (\d+)$/.exec(s);
    if (!m) return false;
    const x = +m[1], y = +m[3];
    return (m[2] === '+' ? x + y : m[2] === '−' ? x - y : m[2] === '×' ? x * y : y && x % y === 0 ? x / y : NaN) === +m[4];
  }
  // Teach Pip: Pip needs help with a problem; the child taps Pip's steps in order, leaving out one card that is not true,
  // then picks why the way works. Built from a way of two or more steps.
  function makeTeach(skill, r) {
    for (let tries = 0; tries < 30; tries++) {
      const base = GEN[skill](r), w = ways(base);
      if (!w) continue;
      const pool = [w.taught].concat(w.others).filter((x) => x.n >= 2 && x.n <= 3);
      if (!pool.length) continue;
      const way = r.pick(pool);
      // a card that is not true: one step with its result off by one (or by ten for a tens step)
      const j = Math.floor(r.next() * way.n), m = /^(\d+) ([+−×÷]) (\d+) = (\d+)$/.exec(way.steps[j]);
      const off = +m[4] >= 20 && +m[4] % 10 === 0 ? 10 : 1, bad = AN(m[1], m[2], m[3], +m[4] + (r.next() < 0.5 && +m[4] - off >= 0 ? -off : off));
      if (way.steps.includes(bad)) continue;
      const cards = way.steps.concat([bad]);
      for (let i = cards.length - 1; i > 0; i--) { const k = Math.floor(r.next() * (i + 1)); [cards[i], cards[k]] = [cards[k], cards[i]]; }
      const orders = [way.steps].concat((WAYS[way.id].orders || []).map((o) => o.map((i) => way.steps[i])));
      const whys = [way.why];
      const otherWhys = Object.keys(WAYS).filter((id) => WAYS[id].why !== way.why && WAYS[id].op === w.op).map((id) => WAYS[id].why);
      while (whys.length < 3 && otherWhys.length) { const k = Math.floor(r.next() * otherWhys.length); const x = otherWhys.splice(k, 1)[0]; if (!whys.includes(x)) whys.push(x); }
      for (let i = whys.length - 1; i > 0; i--) { const k = Math.floor(r.next() * (i + 1)); [whys[i], whys[k]] = [whys[k], whys[i]]; }
      const problem = AN(w.a, w.op, w.b, '?');
      return { skill, format: 'teach', prompt: problem, problem, way, cards, bad, orders, whys, whyAnswer: whys.indexOf(way.why), answer: String(w.answer), base, steps: way.steps, model: base.model };
    }
    return null;
  }
  // is the child's order of cards a correct solution? (the card that is not true must be left out)
  function teachCheck(it, picked) {
    const seq = picked.map((i) => it.cards[i]);
    if (seq.includes(it.bad)) return { correct: false, why: 'false' };
    if (it.orders.some((o) => o.length === seq.length && o.every((s, i) => s === seq[i]))) return { correct: true };
    return { correct: false, why: seq.length < it.way.n ? 'short' : 'order' };
  }
  // Many names for a number: tap every expression that makes the number. True ones split the number in different ways
  // (tens and ones, a double, a sum, a difference, equal groups once multiplication is lit); the others come from real
  // slips (one too many, tens and ones swapped, taking away one too many).
  function makeNames(skill, r, opts) {
    const g2 = /^AS/.test(skill), mul = !!(opts && opts.mul);
    for (let tries = 0; tries < 40; tries++) {
      const n = g2 ? r.int(21, 99) : r.int(8, 20);
      const truths = new Set(), wrongs = new Set();
      const key = (e) => e.split(' + ').map(Number).sort((x, y) => x - y).join('+'), has = (e) => [...truths].some((x) => key(x) === key(e));
      const addT = (e) => { if (!has(e)) truths.add(e); };
      if (n >= 10 && n % 10 > 0) addT((n - (n % 10)) + ' + ' + (n % 10));
      if (n % 2 === 0) addT((n / 2) + ' + ' + (n / 2)); else addT(((n - 1) / 2) + ' + ' + ((n + 1) / 2));
      for (let q = 0; q < 8 && truths.size < 3; q++) { const s = r.int(2, n - 2); addT(s + ' + ' + (n - s)); }
      const k = r.int(2, 9); truths.add((n + k) + ' − ' + k);
      if (mul) { const f = [2, 3, 4, 5].filter((x) => n % x === 0 && n / x <= 10); if (f.length) { const x = r.pick(f); truths.add(x + ' × ' + (n / x)); } }
      const s2 = r.int(2, n - 2); wrongs.add(s2 + ' + ' + (n - s2 + 1));
      wrongs.add((n + k) + ' − ' + (k + 1));
      if (n >= 21 && n % 10 > 0 && n % 10 !== Math.floor(n / 10)) wrongs.add(((n % 10) * 10) + ' + ' + Math.floor(n / 10)); else { const s3 = r.int(2, n - 2); wrongs.add(s3 + ' + ' + (n - s3 - 1)); }
      const T = [...truths].filter((x) => !x.endsWith(' + 0')).slice(0, 4), W = [...wrongs].filter((x) => !T.includes(x)).slice(0, 2);
      if (T.length < 3 || W.length < 2) continue;
      const val = (e) => { const m = /^(\d+) ([+−×]) (\d+)$/.exec(e); return m[2] === '+' ? +m[1] + +m[3] : m[2] === '−' ? +m[1] - +m[3] : +m[1] * +m[3]; };
      if (!T.every((e) => val(e) === n) || W.some((e) => val(e) === n)) continue;
      const choices = T.concat(W);
      for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
      return { skill, format: 'names', prompt: 'Which ones make ' + n + '? Tap every one.', n, choices, truths: T, answer: T.slice().sort().join('|'), steps: T.map((e) => e + ' = ' + n), model: { type: 'none' } };
    }
    return null;
  }
  function namesCheck(it, picked) {
    const set = new Set(picked), right = it.truths.every((e) => set.has(e)) && picked.every((e) => it.truths.includes(e));
    return { correct: right, missed: it.truths.filter((e) => !set.has(e)), extra: picked.filter((e) => !it.truths.includes(e)) };
  }

  // ---------- Off-screen workbook (owner's specification, Dec 4, 2026) ----------
  // A printable worksheet for any skill at three levels, built entirely from the engine's own questions, answers and steps,
  // so every number and every answer-key entry is the engine's. Nothing about the child is printed or stored.
  //   foundation: a worked example, questions with a hint, a few on your own, draw it, a story, a hands-on activity
  //   practice:   a worked example, more on your own, draw it, stories, one reasoning question
  //   challenge:  a few on your own, then error analysis (Fix Pip's mistake), a missing step, stories and, on the
  //               Math Tricks skills, "solve it two ways" and "many names" (open answers with examples in the key)
  const WB_LEVELS = ['foundation', 'practice', 'challenge'];
  const WB_SIZE = { foundation: { guided: 3, own: 4, real: 1 }, practice: { guided: 0, own: 8, real: 2 }, challenge: { guided: 0, own: 4, real: 2 } };
  function wbItem(skill, r, seen) {
    for (let tries = 0; tries < 60; tries++) {
      const it = GEN[skill](r);
      if (it.format === 'build' || !it.prompt) continue;
      const key = it.prompt + '|' + it.answer;
      if (seen.has(key)) continue;
      seen.add(key); return it;
    }
    return null;
  }
  // the level a worksheet should start at, from what the child has shown (never from the grade alone)
  function workbookLevel(st) {
    if (!st) return 'foundation';
    if (['mastered', 'certified', 'placed'].includes(st.status)) return 'challenge';
    const u = understanding(st);
    if (u === 'understands') return 'challenge';
    if (u === 'partly' || u === 'cantExplainYet') return 'practice';
    return 'foundation';
  }
  function worksheetPlan(skill, level, seed) {
    if (!SKILLS[skill] || !WB_LEVELS.includes(level)) return null;
    const r = makeRng(seed >>> 0 || 1), seen = new Set(), size = WB_SIZE[level];
    const take = (n) => { const out = []; for (let i = 0; i < n; i++) { const it = wbItem(skill, r, seen); if (it) out.push(it); } return out; };
    const example = take(1)[0];
    const guided = take(size.guided), own = take(size.own);
    const real = [];
    for (let i = 0; i < 12 && real.length < size.real; i++) {
      const it = makeTransfer(skill, r) || (i === 0 ? useIt(skill, r) : null);
      if (it && !seen.has(it.prompt + '|' + it.answer)) { seen.add(it.prompt + '|' + it.answer); real.push(it); }
    }
    const think = [];
    if (level !== 'foundation') {
      const m = makeMistake(skill, r); if (m) think.push({ kind: 'mistake', it: m });
      if (level === 'challenge') { const f = makeStepFill(skill, r); if (f) think.push({ kind: 'stepfill', it: f }); }
    }
    if (level === 'challenge' && WAYS_PILOT.includes(skill)) {
      for (let i = 0; i < 20; i++) { const it = GEN[skill](r), w = ways(it); if (w) { think.push({ kind: 'twoways', it, ways: [w.taught].concat(w.others) }); break; } }
      const nm = makeNames(skill, r, {}); if (nm) think.push({ kind: 'names', it: nm });
    }
    // Every Number Has a Friend, Phase 5 (Dec 11, 2026): a Number Hack box for the skills that have ways. It draws from its own
    // random stream, so every sheet code made before still prints the same questions.
    let hack = null;
    if (WAYS_PILOT.includes(skill)) {
      const h = makeRng((((seed >>> 0) ^ 0x2f6b9d) >>> 0) || 7);
      for (let i = 0; i < 40 && !hack; i++) {
        const it = GEN[skill](h), w = ways(it);
        if (!w) continue;
        const way = w.taught, tries = [];
        for (let k = 0; k < 300 && tries.length < 3; k++) {
          const t = GEN[skill](h), q = waysProblem(t);
          if (q && q.op === w.op && WAYS[way.id].ok(q.a, q.b) && t.prompt !== it.prompt && !tries.some((x) => x.prompt === t.prompt)) tries.push(t);
        }
        if (tries.length === 3) hack = { id: way.id, name: way.name, why: way.why, it, steps: way.steps, tries };
      }
    }
    return { skill, level, seed: seed >>> 0, grade: gradeOf(skill), name: SKILLS[skill].name, ccss: SKILLS[skill].ccss, region: SKILLS[skill].region,
      example, guided, own, real, think, hack, draw: take(1)[0] || example };
  }

  // ---------- Tenbright 2.0 Phase 5: games ----------
  // Three short games on skills the child has already lit, each with a real math purpose. Every number comes from here.
  // A game opens when its first skill is lit; harder levels open with later skills. No timers unless the child chooses
  // the optional timed run, which is offered only after a game level has been finished once.
  const GAMES = {
    bridge: { name: 'Build the Bridge', levels: [['C107', 'C103'], ['AS10', 'AS07'], ['AS13', 'AS15']] },
    pizza: { name: 'Pizza Shop', levels: [['F301'], ['F413'], ['F415']] },
    detective: { name: 'Number Detective', levels: [['PV07', 'C107'], ['F412', 'MU13']] },
    // Number Friends Challenge (Phase 4, Dec 11, 2026): harder by reasoning, not by speed; six stages, each opened by its skills
    friends: { name: 'Number Friends Challenge', levels: [['C104'], ['NB01', 'AS03'], ['NB02'], ['AS01', 'AS02'], ['MU08', 'MU10'], ['MU13', 'DV01']] },
    // races (owner, Nov 27, 2026): each answer moves the racer one stop. Pip's race uses the child's lit number skills
    // (every region but Zuri's); Zuri's race uses her lit shapes and measuring skills. Levels are filled in below.
    race: { name: 'Pip’s Lantern Race', levels: [] },
    zrace: { name: 'Zuri’s Shape Race', levels: [] }
  };

  // ---------- Shape Lab (Dec 1, 2026): seven shape activities built on the shape engine ----------
  // Every answer is computed from the shape catalog (src/shapes.js), never written by hand. Activities are practice:
  // like the games, they never change mastery; a finished activity is kept as a play (at, first, rounds) in ch.games.
  const SHAPE_ACTS = {
    detective: { name: 'Shape Detective', needs: 'GE10', goal: 'Find every shape that matches the clue.' },
    sort: { name: 'Shape Sorting', needs: 'GE10', goal: 'Sort shapes by their sides and corners.' },
    match: { name: 'Shape Match', needs: 'GE10', goal: 'Match each shape to its name.' },
    missing: { name: 'Missing Shape', needs: 'GE10', goal: 'Find the shape that is missing from the pattern.' },
    real: { name: 'Real-World Geometry', needs: 'GE11', goal: 'Find the shapes hiding in everyday things.' },
    builder: { name: 'Shape Builder', needs: 'GE14', goal: 'Fill an outline with pattern-block pieces.' },
    explorer: { name: 'Shape Explorer', needs: 'GE11', goal: 'Turn solid shapes and count their faces, edges and corners.' },
    draw: { name: 'Draw a Shape', needs: 'GE10', goal: 'Tap dots to draw a shape.' }
  };
  const SHAPE_ACT_ORDER = Object.keys(SHAPE_ACTS);
  const SL_ROUNDS = 5;
  const slOpen = (skills, act) => { const st = skills[SHAPE_ACTS[act].needs]; return !!st && st.status !== 'locked'; };
  // the shapes a child meets on a board: every one drawn from the catalog
  const SL_FLAT = ['circle', 'oval', 'triangle', 'righttriangle', 'scalene', 'square', 'rectangle', 'trapezoid', 'rhombus', 'hexagon', 'pentagon', 'semicircle'];
  // clues a detective can follow, each a test on the catalog (never on a hand list)
  const SL_CLUES = [
    { say: 'Find every triangle.', found: 'These are all the triangles.', test: (D) => D.sides === 3 && !D.curved },
    { say: 'Find every circle.', found: 'These are all the circles.', test: (D, id) => id === 'circle' },
    { say: 'Find every shape with 4 corners.', found: 'These are all the shapes with 4 corners.', test: (D) => D.vertices === 4 && !D.curved },
    { say: 'Find every shape with no corners.', found: 'These are all the shapes with no corners.', test: (D) => D.vertices === 0 },
    { say: 'Find every shape with a square corner.', found: 'These are all the shapes with a square corner.', test: (D) => (D.right || 0) > 0 },
    { say: 'Find every shape with more than 4 sides.', found: 'These are all the shapes with more than 4 sides.', test: (D) => !D.curved && D.sides > 4 },
    { say: 'Find every shape with curved sides.', found: 'These are all the shapes with curved sides.', test: (D) => !!D.curved }
  ];
  function slDetective(r) {
    for (let t = 0; t < 100; t++) {
      const ci = r.int(0, SL_CLUES.length - 1), C = SL_CLUES[ci], yes = SL_FLAT.filter((id) => C.test(SH.SHAPES_2D[id], id)), no = SL_FLAT.filter((id) => !C.test(SH.SHAPES_2D[id], id));
      if (!yes.length || no.length < 3) continue;
      const k = r.int(2, 3), cards = [];
      for (let i = 0; i < k; i++) cards.push({ id: r.pick(yes), yes: true });
      while (cards.length < 6) cards.push({ id: r.pick(no), yes: false });
      const board = shuf(r, cards).map((c) => Object.assign(c, { color: r.pick(SHAPE_COLORS), rot: SH.SHAPES_2D[c.id].curved ? 0 : r.pick([0, 15, 30, 45, 90]) }));
      return { act: 'detective', skill: 'GE10', clue: ci, prompt: C.say, board, answer: board.map((c, i) => (c.yes ? i : -1)).filter((i) => i >= 0) };
    }
    return null;
  }
  // a wrong pick or a missed one: what the child can look at (sides and corners from the catalog)
  function slWhy(id) {
    const D = SH.SHAPES_2D[id];
    if (D.curved) return id === 'semicircle' ? 'That shape has 1 curved side and 1 straight side.' : 'That shape is round, with no corners.';
    return 'That shape has ' + D.sides + ' straight sides and ' + D.vertices + ' corners.' + ((D.right || 0) > 0 ? ' It has a square corner.' : '');
  }
  const SL_SORTS = {
    curve: { say: 'Sort the shapes: curved sides or only straight sides?', bins: ['Curved sides', 'Only straight sides'], bin: (id) => (SH.SHAPES_2D[id].curved ? 0 : 1), pool: () => SL_FLAT },
    sides: { say: 'Sort the shapes by how many sides they have.', bins: ['3 sides', '4 sides', 'More than 4 sides'], bin: (id) => { const n = SH.SHAPES_2D[id].sides; return n === 3 ? 0 : n === 4 ? 1 : 2; }, pool: () => SL_FLAT.filter((id) => !SH.SHAPES_2D[id].curved).concat(['heptagon', 'octagon']) },
    roll: { say: 'Sort the solid shapes: can it roll or not?', bins: ['Can roll', 'Cannot roll'], bin: (id) => (SH.SHAPES_3D[id].rolls ? 0 : 1), pool: () => ['cube', 'cuboid', 'sphere', 'cylinder', 'cone', 'squarepyramid', 'triprism', 'hemisphere'], solid: true }
  };
  function slSort(r, kind) {
    const k = kind || r.pick(Object.keys(SL_SORTS)), S = SL_SORTS[k];
    for (let t = 0; t < 100; t++) {
      const items = shuf(r, S.pool()).slice(0, 6);
      const used = new Set(items.map(S.bin));
      if (used.size < S.bins.length) continue;
      return { act: 'sort', kind: k, skill: S.solid ? 'GE11' : 'GE10', prompt: S.say, bins: S.bins, solid: !!S.solid, items: items.map((id) => ({ id, bin: S.bin(id), color: r.pick(SHAPE_COLORS), rot: S.solid || SH.SHAPES_2D[id].curved ? 0 : r.pick([0, 20, 45]) })) };
    }
    return null;
  }
  function slMatch(r) {
    // never a trapezoid beside a square, a rectangle or a rhombus: that name would fit both shapes
    const names = shuf(r, [...new Set(SL_FLAT.concat(['hexagon', 'pentagon', 'octagon']).map((id) => SH.SHAPES_2D[id].name))])
      .filter((n, i, all) => (n === 'trapezoid' ? !all.slice(0, i).some(isTrap) : !(isTrap(n) && all.slice(0, i).includes('trapezoid')))).slice(0, 4);
    const ids = names.map((n) => r.pick(SL_FLAT.concat(['octagon']).filter((id) => SH.SHAPES_2D[id].name === n)));
    return { act: 'match', skill: 'GE10', prompt: 'Tap a shape, then tap its name.', shapes: ids.map((id) => ({ id, name: SH.SHAPES_2D[id].name, color: r.pick(SHAPE_COLORS), rot: SH.SHAPES_2D[id].curved ? 0 : r.pick([0, 20, 45]) })), names: shuf(r, names) };
  }
  // repeating patterns of shapes (and colors): AB, ABC, AAB, ABB. The answer is the unit's piece at the gap.
  const SL_UNITS = { AB: [0, 1], ABC: [0, 1, 2], AAB: [0, 0, 1], ABB: [0, 1, 1] };
  function slMissing(r, level) {
    const kind = r.pick(level === 1 ? ['AB', 'AAB'] : Object.keys(SL_UNITS)), unit = SL_UNITS[kind], parts = 1 + Math.max(...unit);
    const pool = shuf(r, ['circle', 'triangle', 'square', 'rectangle', 'hexagon', 'oval', 'trapezoid', 'rhombus']).slice(0, parts), cols = shuf(r, SHAPE_COLORS).slice(0, parts);
    const len = unit.length * (unit.length === 2 ? 4 : unit.length === 3 ? 3 : 3), gap = r.int(unit.length, len - 1);
    const seq = Array.from({ length: len }, (_, i) => ({ id: pool[unit[i % unit.length]], color: cols[unit[i % unit.length]] }));
    const ans = seq[gap], wrong = pool.filter((id) => id !== ans.id).map((id, i) => ({ id, color: cols[pool.indexOf(id)] }));
    const extra = ['pentagon', 'semicircle', 'square', 'circle'].find((id) => !pool.includes(id));
    const choices = shuf(r, [ans].concat(wrong).concat(wrong.length < 2 ? [{ id: extra, color: r.pick(SHAPE_COLORS) }] : []).slice(0, 3));
    return { act: 'missing', skill: 'GE10', kind, prompt: 'Which shape is missing from the pattern?', seq: seq.map((x, i) => (i === gap ? null : x)), gap, choices, answer: choices.findIndex((c) => c.id === ans.id && c.color === ans.color), unitLen: unit.length,
      how: 'The pattern repeats every ' + unit.length + ' shapes. So the missing shape is ' + aName(SH.SHAPES_2D[ans.id].name) + '.' };
  }
  function slReal(r) {
    // a thing whose name is its shape (a kite, a pyramid) would give the answer away
    const obj = r.pick(Object.keys(SH.OBJECTS).filter((k) => { const o = SH.OBJECTS[k]; return !(o.d === 3 ? SH.SHAPES_3D : SH.SHAPES_2D)[o.shape].name.includes(o.name); })), O = SH.OBJECTS[obj], solid = O.d === 3, cat = solid ? SH.SHAPES_3D : SH.SHAPES_2D, name = cat[O.shape].name;
    const others = [...new Set((solid ? ['cube', 'cuboid', 'sphere', 'cylinder', 'cone', 'squarepyramid', 'triprism', 'hemisphere'] : ['circle', 'oval', 'triangle', 'square', 'rectangle', 'hexagon', 'octagon', 'kite']).map((id) => cat[id].name))].filter((n) => n !== name);
    return { act: 'real', skill: solid ? 'GE11' : 'GE10', obj, prompt: 'What shape is the ' + O.name + '?', answer: name, choices: shuf(r, [name].concat(shuf(r, others).slice(0, 2))), solid,
      how: 'The ' + O.name + ' is shaped like ' + aName(name) + '.' };
  }
  // Shape Builder: fill an outline with one kind of piece. The palette holds every piece that fits (one per way to fill
  // it) and pieces that do not fit; a piece that fits is placed in the next empty spot.
  const SL_BUILD = { hexagon: ['hexTriangles', 'hexRhombuses', 'hexTrapezoids'], square: ['squareTriangles', 'squareSquares'], rectangle: ['rectSquares'], trapezoid: ['trapTriangles'] };
  // pieces that cannot fill the outline on their own (checked by area and angles in test/shapelab.test.js)
  const SL_MISFIT = { hexagon: ['squareTriangles', 'squareSquares'], square: ['hexTriangles', 'hexRhombuses', 'hexTrapezoids'], rectangle: ['hexTriangles', 'hexRhombuses', 'squareTriangles'], trapezoid: ['squareSquares', 'squareTriangles'] };
  function slBuilder(r, target) {
    const whole = target || r.pick(Object.keys(SL_BUILD)), fits = SL_BUILD[whole];
    const palette = shuf(r, fits.concat(shuf(r, SL_MISFIT[whole]).slice(0, Math.max(1, 4 - fits.length))));
    return { act: 'builder', skill: 'GE14', whole, fits, palette, prompt: 'Fill the ' + whole + '. Use one kind of piece.' };
  }
  // two compositions use the same piece when their first pieces have the same side lengths
  function samePiece(a, b) {
    const pa = SH.COMPOSE[a].pieces()[0][1], pb = SH.COMPOSE[b].pieces()[0][1];
    const sides = (P) => P.map((p, i) => Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1])).sort((x, y) => x - y);
    const sa = sides(pa), sb = sides(pb);
    return sa.length === sb.length && sa.every((v, i) => Math.abs(v - sb[i]) < 1);
  }
  function slRounds(act, r, level) {
    const make = { detective: () => slDetective(r), sort: () => slSort(r), match: () => slMatch(r), missing: () => slMissing(r, level), real: () => slReal(r), builder: () => slBuilder(r), draw: () => slDraw(r, level) }[act];
    if (!make) return [];
    const out = []; let guard = 0;
    while (out.length < (act === 'builder' ? 3 : act === 'draw' ? 4 : SL_ROUNDS) && guard++ < 200) { const x = make(); if (x && !out.some((y) => JSON.stringify(y) === JSON.stringify(x))) out.push(x); }
    return out;
  }
  // Draw a Shape (Dec 25, 2026; 1.G.A.1, 2.G.A.1): the child taps dots on a 5 by 5 board, one for each corner, and the engine
  // measures what was drawn: sides, square corners, equal sides and parallel sides. Any shape that fits the words is right.
  // ex is one shape that works, for "here is how". lv: the lowest school grade that meets the task.
  const SL_DRAW = {
    triangle: { lv: 1, say: 'Draw a triangle.', n: 3, ex: [[0, 4], [2, 0], [4, 4]] },
    four: { lv: 1, say: 'Draw a shape with 4 sides.', n: 4, ex: [[0, 3], [1, 0], [4, 1], [3, 4]] },
    square: { lv: 1, say: 'Draw a square.', n: 4, right: 4, equal: 4, ex: [[1, 1], [3, 1], [3, 3], [1, 3]] },
    rectangle: { lv: 1, say: 'Draw a rectangle.', n: 4, right: 4, ex: [[0, 1], [4, 1], [4, 3], [0, 3]] },
    five: { lv: 2, say: 'Draw a pentagon. It has 5 sides.', n: 5, ex: [[2, 0], [4, 2], [3, 4], [1, 4], [0, 2]] },
    six: { lv: 2, say: 'Draw a hexagon. It has 6 sides.', n: 6, ex: [[1, 0], [3, 0], [4, 2], [3, 4], [1, 4], [0, 2]] },
    corner: { lv: 2, say: 'Draw a triangle with a square corner.', n: 3, right: 1, ex: [[0, 0], [0, 4], [3, 4]] },
    nocorner: { lv: 3, say: 'Draw a shape with 4 sides and no square corners.', n: 4, right: 0, ex: [[1, 0], [4, 0], [3, 3], [0, 3]] },
    parallel: { lv: 3, say: 'Draw a shape with 4 sides. Make 2 of the sides parallel.', n: 4, par: 1, ex: [[1, 1], [3, 1], [4, 4], [0, 4]] }
  };
  // what a drawn shape is: sides, square corners, the most sides of one length, pairs of parallel sides, and what is wrong
  function drawFacts(P) {
    const n = P.length, v = P.map((p, i) => [P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]]), cross = (a, b) => a[0] * b[1] - a[1] * b[0], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    const side = (a, b, c) => Math.sign(cross([b[0] - a[0], b[1] - a[1]], [c[0] - a[0], c[1] - a[1]]));
    const on = (a, b, c) => side(a, b, c) === 0 && Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);
    const meet = (a, b, c, d) => (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) || on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b);
    const flat = n >= 3 && v.some((x, i) => cross(x, v[(i + 1) % n]) === 0);
    let crossed = false;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && meet(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) crossed = true;
    const len = v.map((x) => dot(x, x)), equal = n ? Math.max(...len.map((l) => len.filter((x) => x === l).length)) : 0;
    const par = n === 4 ? [0, 1].filter((i) => cross(v[i], v[i + 2]) === 0).length : 0;
    return { n, flat, crossed, right: v.filter((x, i) => dot(x, v[(i + 1) % n]) === 0).length, equal, par };
  }
  // a drawing against its task: null when it fits, else a clue about the first thing to change
  function drawClue(goal, P) {
    const G = SL_DRAW[goal], f = drawFacts(P);
    if (f.n < 3) return 'A shape needs 3 corners or more. Tap more dots.';
    if (f.crossed) return 'Two sides cross or touch. Go around the outside of your shape.';
    if (f.flat) return 'One corner is on a straight line. A corner has to turn.';
    if (f.n !== G.n) return 'Your shape has ' + f.n + ' sides. This one needs ' + G.n + '.';
    if (G.right === 4 && f.right < 4) return 'All 4 corners must be square corners, like the corners of a page.';
    if (G.right === 1 && !f.right) return 'Make one square corner, like the corner of a page.';
    if (G.right === 0 && f.right) return 'Your shape has a square corner. Slant the sides more.';
    if (G.equal && f.equal < G.equal) return 'All 4 sides of a square are the same length. Count the spaces.';
    if (G.par && f.par < G.par) return 'Parallel sides go the same way and never meet. Make 2 sides like that.';
    return null;
  }
  function slDraw(r, level) {
    const goal = r.pick(Object.keys(SL_DRAW).filter((k) => SL_DRAW[k].lv <= (level || 1)));
    return { act: 'draw', skill: 'GE10', goal, prompt: SL_DRAW[goal].say };
  }
  // Shape Explorer: every solid with its facts, read from the catalog
  const SL_SOLIDS = ['cube', 'cuboid', 'triprism', 'squarepyramid', 'tripyramid', 'hexprism', 'pentpyramid', 'octahedron', 'sphere', 'cylinder', 'cone', 'hemisphere'];
  function slSolidFacts(id) {
    const D = SH.SHAPES_3D[id];
    if (D.curved) return { name: D.name, flat: D.flat, curved: D.curved, rolls: D.rolls, say: D.flat === 0 ? 'It has no flat faces and 1 curved surface. It can roll.' : 'It has ' + D.flat + ' flat ' + (D.flat === 1 ? 'face' : 'faces') + ' and 1 curved surface. It can roll.' };
    return { name: D.name, faces: D.faces, edges: D.edges, vertices: D.vertices, rolls: false, say: 'It has ' + D.faces + ' faces, ' + D.edges + ' edges and ' + D.vertices + ' corners.' };
  }
  const RACE_STOPS = 6;
  const isZuriSkill = (id) => /^(GE|MS|DA)\d/.test(id);
  const GAME_ROUNDS = 5;
  // ---------- Money & Wealth Adventures: pretend money inside one story, fresh each time ----------
  // Each adventure is a short story of engine questions. A step names the math skill it uses (its first answer counts as
  // story evidence for that skill); the last step is an idea check with two or three choices. `story` is the strip of
  // running totals the child sees, as [label, value] pairs. Investing stories open only when a parent turns them on.
  const ADVENTURES = {
    piggy: { name: 'Piggy Bank Start', needs: ['C102', 'C103'], skills: ['C102', 'C103'], idea: 'Saving adds up. Spending takes away.', real: 'Families save a little at a time. Later they buy something.', home: 'Count the coins in a jar together, add a few, and count again.' },
    shelf: { name: 'The Toy Shelf', needs: ['MY01', 'AS01'], skills: ['AS01'], idea: 'Spending takes money away', real: 'Before buying, people check how much money will be left.', home: 'Give your child a few coins at a shop and let them work out what is left after one small buy.' },
    kite: { name: 'Save for the Kite', needs: ['AS10'], skills: ['AS10', 'AS05'], idea: 'A saving goal', real: 'Set a goal. Count up to see how much more you need.', home: 'Choose something your child wants and work out together how much more is needed.' },
    jar: { name: 'Count the Jar', needs: ['MY02'], skills: ['MY02', 'AS10'], idea: 'What money is worth', real: 'Cashiers count coins starting with the ones worth the most.', home: 'Empty a coin jar together and count it, biggest coins first.' },
    change: { name: 'Check Your Change', needs: ['MY04'], skills: ['MY04', 'AS05'], idea: 'Making and checking change', real: 'Shoppers count up from the price to check their change.', home: 'At a store, guess the change before the cashier gives it.' },
    twenty: { name: 'The $20 Challenge', needs: ['FN04'], skills: ['AS01', 'AS10', 'FN04'], idea: 'Spend, save or set aside for a goal', real: 'People decide what to spend now and what to save for later.', home: 'Talk about one thing your family needs and one thing someone wants, and which comes first.' },
    stall: { name: 'Market Stall Prices', needs: ['FN01'], skills: ['FN01', 'AS05', 'AS07'], idea: 'Price times how many', real: 'Shops multiply the price by how many to find a total.', home: 'At the market, pick one item and work out the cost of several.' },
    lemonade: { name: 'Build a Lemonade Stand', needs: ['FN02'], skills: ['FN01', 'FN02'], idea: 'Money in, money out and profit', real: 'Shops take their costs away from the money that comes in. That shows if they made money.', home: 'Ask: if the lemonade cost more to make, what would happen to the profit?', explainer: true },
    company: { name: 'Become a Company Owner', needs: ['FN05'], skills: ['F408', 'FN05'], idea: 'A share means you own a part', real: 'People who own shares own part of a company. They get part of its profit.', home: 'Ask: if a company makes less profit next year, what happens to each owner’s part?', investing: true, explainer: true },
    pricetest: { name: 'Lemonade Price Test', needs: ['FN02'], skills: ['FN01', 'FN02'], idea: 'A higher price can mean fewer sales', real: 'Shops try different prices: a higher price can mean fewer sales.', home: 'Ask: if a toy cost twice as much, would as many people buy it?' },
    rainy: { name: 'A Rainy Day', needs: ['FN02'], skills: ['FN01', 'FN02'], idea: 'A loss', real: 'When costs are bigger than sales, a business has a loss that day.', home: 'Talk about a time plans changed because of the weather, and what it cost.' },
    shopping: { name: 'Shopping List', needs: ['PV13', 'AS08'], skills: ['PV13', 'AS08', 'AS12'], idea: 'Plan your shopping', real: 'Shoppers round prices. It is a quick check that the list fits their money.', home: 'Before checkout, round each item on a short list and estimate the total together.' },
    cents: { name: 'Dollars and Cents', needs: ['FN03'], skills: ['FN03'], idea: 'Money as decimals', real: 'Prices use a decimal point: dollars on the left, cents on the right.', home: 'Read prices on a receipt together and say the dollars and the cents.' },
    better: { name: 'The Better Buy', needs: ['FN06'], skills: ['FN06'], idea: 'Unit price', real: 'Shelf labels often show the price for one, so shoppers can compare packs.', home: 'At the store, find two pack sizes of the same thing and work out the price for one.' },
    split: { name: 'Split the Bill', needs: ['F408'], skills: ['F408', 'AS05'], idea: 'Sharing a cost fairly', real: 'Friends who share a meal often divide the bill so each pays the same.', home: 'Share a pretend bill for a family meal and work out each person\u2019s part.' },
    twoshops: { name: 'Two Shops', needs: ['FN05'], skills: ['FN05', 'AS05'], idea: 'Rainy days and sunny days', real: 'Some people own parts of different companies. A bad year for one company hurts them less. It does not mean more money for sure.', home: 'Ask: if it rained all summer, which shop would sell more? What if it was sunny?', investing: true },
    dividend: { name: 'Dividend Day', needs: ['FN05'], skills: ['F408', 'FN05'], idea: 'A share of the profit', real: 'Some companies pay part of their profit to the people who own shares.', home: 'Ask: if a company makes more profit, what happens to each owner\u2019s part? And if it makes less?', investing: true },
    bulk: { name: 'Lemons in Bulk', needs: ['FN06'], skills: ['FN06', 'MU06'], idea: 'What one lemon costs', real: 'Businesses compare the cost of one thing in small and big packs.', home: 'Compare the price for one in a small and a big pack of something you buy often.' },
    early: { name: 'Start a Year Early', needs: ['FN07'], skills: ['FN07'], idea: 'Time helps growth', real: 'Money saved earlier has more years to grow.', home: 'Look at how a savings jar would grow if you started this year or next year.', investing: true },
    prices: { name: 'Prices Then and Now', needs: ['FN03'], skills: ['F408', 'FN03', 'F508'], idea: 'Prices can go up over time', real: 'Prices often go up over the years. This is called inflation, so the same money can buy less later.', home: 'Ask a grown-up what a treat cost when they were your age, and compare it with today.' },
    updown: { name: 'Up and Down Prices', needs: ['FN08'], skills: ['FN08'], idea: 'Prices go up and down. Nobody knows for sure.', real: 'The price of a share goes up and down. Going up last week does not mean it goes up next week.', home: 'Track the price of one thing, like bananas, for four weeks and draw it as a line.', investing: true },
    growth: { name: 'The Money-Growing Mystery', needs: ['FN07'], skills: ['FN07'], idea: 'Interest and compound growth', real: 'Banks add interest to savings, and the interest can grow on itself.', home: 'Look at a bank savings rate together and talk about how it can change.', investing: true, explainer: true }
  };
  const litStatus = (st) => ['mastered', 'certified', 'placed'].includes(st.status);
  function adventureOpen(skills, id, opts) {
    const A = ADVENTURES[id];
    if (A.investing && !(opts && opts.investing)) return false;
    return A.needs.every((s) => skills[s] && litStatus(skills[s]));
  }
  // clue answers as text, like every engine item, and never equal to the right answer
  function advStep(skill, prompt, answer, how, story, predicted, extra) {
    const pr = {};
    Object.keys(predicted || {}).forEach((k) => { if (predicted[k] === null || predicted[k] === undefined) return; const v = String(predicted[k]); if (v !== String(answer) && !Object.values(pr).includes(v)) pr[k] = v; });
    return Object.assign({ game: 'adventure', skill, prompt, answer: String(answer), how, story, predicted: pr }, extra || {});
  }
  // story: the boxes above the question, [label, value]; 'after' as a third entry hides a box that names the answer until it is given
  const idea = (prompt, answer, choices, how, story) => advStep(null, prompt, answer, how, story, {}, { choices, idea: true });
  const D = (n) => '$' + n, CT = (n) => n + '¢';
  const ADV_BUILD = {
    piggy(r) {
      const name = r.pick(NAMES), a = r.int(2, 5), b = r.int(2, 4), t1 = a + b, c = r.int(1, 10 - t1), t2 = t1 + c, d = r.int(2, t2 - 1), t3 = t2 - d;
      return { intro: name + ' is saving pennies in a piggy bank. Every coin is pretend.', steps: [
        advStep('C102', name + ' has ' + a + ' pennies and saves ' + b + ' more. How many pennies now?', t1, a + ' + ' + b + ' = ' + t1, [['Pennies', a]], { M12: t1 - 1 }),
        advStep('C102', 'Next week ' + name + ' saves ' + c + ' more. How many pennies now?', t2, t1 + ' + ' + c + ' = ' + t2, [['Pennies', t1]], { M12: t2 - 1 }),
        advStep('C103', name + ' spends ' + d + ' pennies on a sticker. How many pennies are left?', t3, t2 + ' − ' + d + ' = ' + t3, [['Pennies', t2], ['Spent', d]], { M14: t2 + d }),
        idea('You save money. Does the bank have more or less?', 'More', ['More', 'Less'], 'Saving adds to the money. Now there is more.', [['Pennies', t3]])
      ] };
    },
    shelf(r) {
      const name = r.pick(NAMES), have = r.int(14, 20), p1 = r.int(3, 6), left1 = have - p1, p2 = r.int(2, left1 - 3), left2 = left1 - p2, want = left2 + r.int(2, Math.min(6, 20 - left2)), more = want - left2;
      return { intro: name + ' has ' + CT(have) + ' to spend at the toy shelf. The money is pretend.', steps: [
        advStep('AS01', 'A sticker costs ' + CT(p1) + '. How many cents are left after ' + name + ' buys it?', left1, have + ' − ' + p1 + ' = ' + left1, [['Have', CT(have)], ['Price', CT(p1)]], { M14: have + p1 }),
        advStep('AS01', 'A pencil top costs ' + CT(p2) + '. How many cents are left now?', left2, left1 + ' − ' + p2 + ' = ' + left2, [['Have', CT(left1)], ['Price', CT(p2)]], { M14: left1 + p2 }),
        advStep('AS01', 'A toy car costs ' + CT(want) + '. How many more cents does ' + name + ' need for it?', more, want + ' − ' + left2 + ' = ' + more, [['Have', CT(left2)], ['Price', CT(want)]], { M14: want + left2 }),
        idea('You spend money. Do you have more or less?', 'Less', ['More', 'Less'], 'Spending takes money away. Now you have less.', [['Have', CT(left2)]])
      ] };
    },
    kite(r) {
      const name = r.pick(NAMES), K = r.int(9, 18) * 5, S = r.int(12, K - 20), need1 = K - S, w = r.int(4, need1 - 6), S2 = S + w, need2 = K - S2, g = need2 + r.int(2, 9), left = S2 + g - K;
      return { intro: name + ' wants a kite that costs ' + D(K) + '. The money is pretend.', steps: [
        advStep('AS10', name + ' has saved ' + D(S) + '. How many more dollars are needed?', need1, K + ' − ' + S + ' = ' + need1, [['Goal', D(K)], ['Saved', D(S)]], { M14: K + S }),
        advStep('AS10', name + ' saves ' + D(w) + ' more. How many more dollars are needed now?', need2, K + ' − ' + S2 + ' = ' + need2, [['Goal', D(K)], ['Saved', D(S2)]], { M14: need1 + w }),
        advStep('AS05', 'Grandma adds ' + D(g) + '. After buying the kite, how many dollars are left?', left, S2 + ' + ' + g + ' − ' + K + ' = ' + left, [['Goal', D(K)], ['Saved', D(S2 + g)]], { MN6: S2 + g }),
        idea('Which reaches a goal sooner?', 'Saving more each week', ['Saving more each week', 'Saving less each week'], 'More each week means fewer weeks to the goal.', [['Goal', D(K)]])
      ] };
    },
    jar(r) {
      let coins, total;
      do { const n = r.int(3, 6); coins = Array.from({ length: n }, () => r.pick([25, 10, 10, 5, 5, 1, 1])).sort((x, y) => y - x); total = coins.reduce((a, x) => a + x, 0); } while (total > 70 || total < 20 || new Set(coins).size < 2);
      const t2 = total + 25, toDollar = 100 - t2;
      return { intro: 'Pip found a jar of coins. Let’s count it. Every coin is pretend.', steps: [
        advStep('MY02', 'How many cents are the coins in the jar worth?', total, 'Start with the biggest coin and count on: ' + coins.join(' + ') + ' = ' + total, [['Coins', coins.length]], { MY1: coins.length }, { coins }),
        advStep('MY02', 'Pip adds one quarter. How many cents are in the jar now?', t2, total + ' + 25 = ' + t2, [['Jar', CT(total)]], { MY1: coins.length + 1 }, { coins: coins.concat([25]).sort((x, y) => y - x) }),
        advStep('AS10', 'A dollar is 100 cents. How many more cents make a dollar?', toDollar, '100 − ' + t2 + ' = ' + toDollar, [['Jar', CT(t2)]], { MY2: t2 % 10 ? String((10 - Math.floor(t2 / 10)) * 10 + (10 - t2 % 10)) : null }),
        idea('Are 3 pennies worth more than 1 dime?', 'No', ['Yes', 'No'], '3 pennies are 3 cents. A dime is 10 cents.', [['Jar', CT(t2)]])
      ] };
    },
    change(r) {
      const p1 = r.int(4, 17) * 5, c1 = 100 - p1, p2 = r.int(4, 17) * 5, c2 = 100 - p2, both = c1 + c2;
      return { intro: 'Pip pays with a dollar twice. Let’s check the change. The money is pretend.', steps: [
        advStep('MY04', 'A juice costs ' + CT(p1) + '. Pip pays 100 cents. How many cents of change?', c1, 'Count up from ' + p1 + ' to 100: 100 − ' + p1 + ' = ' + c1, [['Paid', CT(100)], ['Price', CT(p1)]], { MY2: p1 % 10 ? String((10 - Math.floor(p1 / 10)) * 10 + (10 - p1 % 10)) : null }),
        advStep('MY04', 'A snack costs ' + CT(p2) + '. Pip pays 100 cents again. How many cents of change?', c2, 'Count up from ' + p2 + ' to 100: 100 − ' + p2 + ' = ' + c2, [['Paid', CT(100)], ['Price', CT(p2)]], { MY2: p2 % 10 ? String((10 - Math.floor(p2 / 10)) * 10 + (10 - p2 % 10)) : null }),
        advStep('AS05', 'How many cents of change did Pip get in all?', both, c1 + ' + ' + c2 + ' = ' + both, [['Change', CT(c1)], ['Change', CT(c2)]], { M14: Math.abs(c1 - c2) || null }),
        idea('What does counting up from the price to the money paid find?', 'Change', ['Change', 'Price'], 'The jump from the price to the money paid is the change.', [['Change', CT(both), 'after']])
      ] };
    },
    twenty(r) {
      const b = r.int(4, 12), left = 20 - b, w = r.int(2, 5), k = r.int(2, 6), G = left + w * k, need = G - left;
      return { intro: 'You have $20 of pretend money. Let’s make a plan.', steps: [
        advStep('AS01', 'A book costs ' + D(b) + '. How many dollars are left if you buy it?', left, '20 − ' + b + ' = ' + left, [['Have', D(20)], ['Book', D(b)]], { M14: 20 + b }),
        advStep('AS10', 'You save what is left for a game that costs ' + D(G) + '. How many more dollars do you need?', need, G + ' − ' + left + ' = ' + need, [['Saved', D(left)], ['Goal', D(G)]], { M14: G + left }),
        advStep('FN04', 'You save ' + D(w) + ' each week. How many weeks until you have enough?', k, need + ' ÷ ' + w + ' = ' + k, [['Still needed', D(need)], ['Each week', D(w)]], { MN6: need }),
        idea('Which of these is a need?', 'Lunch', ['Lunch', 'A toy'], 'A need is something we must have, like food. A want is nice to have.', [['Goal', D(G)]])
      ] };
    },
    stall(r) {
      const n1 = r.int(2, 6), p1 = r.int(2, 6), n2 = r.int(2, 6), p2 = r.int(2, 6), a = n1 * p1, b = n2 * p2, tot = a + b, pay = (Math.floor(tot / 10) + 1) * 10, ch = pay - tot;
      return { intro: 'Pip is shopping at the market stall. The money is pretend.', steps: [
        advStep('FN01', 'Melons cost ' + D(p1) + ' each. How many dollars do ' + n1 + ' melons cost?', a, n1 + ' × ' + p1 + ' = ' + a, [['Melons', n1], ['Price', D(p1)]], { M15: n1 + p1 }),
        advStep('FN01', 'Notebooks cost ' + D(p2) + ' each. How many dollars do ' + n2 + ' notebooks cost?', b, n2 + ' × ' + p2 + ' = ' + b, [['Notebooks', n2], ['Price', D(p2)]], { M15: n2 + p2 }),
        advStep('AS05', 'How many dollars for the melons and the notebooks together?', tot, a + ' + ' + b + ' = ' + tot, [['Melons', D(a)], ['Notebooks', D(b)]], {}),
        advStep('AS07', 'Pip pays with ' + D(pay) + '. How many dollars of change?', ch, pay + ' − ' + tot + ' = ' + ch, [['Total', D(tot)], ['Paid', D(pay)]], { M14: pay + tot }),
        idea('When every thing costs the same, which finds the total?', 'Multiply', ['Multiply', 'Subtract'], 'How many things times the price is the total.', [['Total', D(tot)]])
      ] };
    },
    lemonade(r) {
      const n = r.pick([10, 12, 15, 20, 24, 30]), p = r.int(2, 5), c = 1, e = r.int(4, 9), R = n * p, C = n * c, G = R - C, N = G - e;
      return { intro: 'Let’s run a lemonade stand. Every number is pretend money for this story.', explain: { cups: n, price: p, cost: c, sign: e }, steps: [
        advStep('FN01', 'You sold ' + n + ' cups at ' + D(p) + ' each. How many dollars came in?', R, 'Money in is revenue. ' + n + ' × ' + p + ' = ' + R, [['Cups', n], ['Price', D(p)]], { M15: n + p }),
        advStep('FN01', 'Each cup cost ' + D(c) + ' to make. How many dollars did the ' + n + ' cups cost?', C, n + ' × ' + c + ' = ' + C, [['Cups', n], ['Price', D(p)], ['Sales', D(R)]]),
        advStep('FN02', 'Profit is the money in take away the costs. What is the profit?', G, R + ' − ' + C + ' = ' + G, [['Cups', n], ['Price', D(p)], ['Sales', D(R)], ['Costs', D(C)]], { MW1: R, MW3: R + C }),
        advStep('FN02', 'The sign for the stand cost ' + D(e) + '. What is the profit now?', N, R + ' − ' + C + ' − ' + e + ' = ' + N, [['Cups', n], ['Price', D(p)], ['Sales', D(R)], ['Costs', D(C + e)]], { MW1: R, MW2: G, MW3: R + C + e }),
        idea('Which is bigger, the revenue or the profit?', 'Revenue', ['Revenue', 'Profit'], 'The revenue is ' + R + '. The profit is ' + N + '. Profit is what is left after costs, so it is smaller.', [['Sales', D(R)], ['Costs', D(C + e)], ['Profit', D(N)]])
      ] };
    },
    company(r) {
      const T = 10, k = r.int(2, 5), m = r.int(3, 9), P = T * m, m2 = r.int(1, m - 1), P2 = T * m2;
      return { intro: 'A lemonade company is split into 10 equal shares. You own ' + k + ' of them. The money is pretend.', explain: { shares: T, own: k, profit: P, profit2: P2 }, steps: [
        advStep('F408', 'The company makes ' + D(P) + ' profit. How many dollars does each share get?', m, P + ' ÷ ' + T + ' = ' + m, [['Shares', T], ['You own', k], ['Profit', D(P)]], {}),
        advStep('FN05', 'You own ' + k + ' shares. How many dollars is your part?', k * m, k + ' × ' + m + ' = ' + k * m, [['You own', k], ['Each share', D(m)]], { MW5: P, M15: k + m }),
        advStep('FN05', 'Next year the profit is only ' + D(P2) + '. How many dollars is your part now?', k * m2, P2 + ' ÷ ' + T + ' = ' + m2 + ', and ' + k + ' × ' + m2 + ' = ' + k * m2, [['You own', k], ['Profit', D(P2)]], { MW5: P2 }),
        idea('Does owning a share mean sure money every year?', 'No', ['Yes', 'No'], 'Profit can go up or down. So a share does not mean sure money.', [['Your part', D(k * m2)]])
      ] };
    },
    growth(r) {
      const A = r.int(1, 9) * 100, a = A / 10, flat2 = A + 2 * a, A1 = A + a, b = A1 / 10, A2 = A1 + b, diff = A2 - flat2;
      return { intro: 'Two jars each start with ' + D(A) + '. Which one grows more? The money is pretend.', explain: { start: A }, steps: [
        advStep('FN07', 'Jar A adds ' + D(a) + ' each year. How many dollars after 2 years?', flat2, A + ' + ' + a + ' + ' + a + ' = ' + flat2, [['Jar A', D(A)]], {}),
        advStep('FN07', 'Jar B grows by one tenth of what is in it. How many dollars after 1 year?', A1, 'One tenth of ' + A + ' is ' + a + '. ' + A + ' + ' + a + ' = ' + A1, [['Jar B', D(A)]], {}),
        advStep('FN07', 'How many dollars are in Jar B after 2 years?', A2, 'One tenth of ' + A1 + ' is ' + b + '. ' + A1 + ' + ' + b + ' = ' + A2, [['Jar B', D(A1)]], { MW4: A1 + a }),
        advStep('FN07', 'Look at the jars after 2 years. How many more dollars does Jar B have than Jar A?', diff, A2 + ' − ' + flat2 + ' = ' + diff, [['Jar A', D(flat2)], ['Jar B', D(A2)]], {}),
        idea('Why does Jar B grow more?', 'It grows on its growth', ['It grows on its growth', 'It started with more'], 'Both started the same. Jar B adds a tenth of a bigger amount each year.', [['Jar B', D(A2)]])
      ] };
    }
  };
  // short animated explainers (plan section 7, scripts A, B and C): frames of a picture and one Pip line, numbers from here
  function adventureExplainer(id, r) {
    if (id === 'lemonade') {
      const n = r.pick([10, 12, 15, 20]), p = r.int(2, 4), e = r.int(4, 9), R = n * p, C = n, N = R - C - e;
      return [
        { say: 'I\u2019m Pip! Let\u2019s run a lemonade stand.', pic: { type: 'stand' } },
        { say: 'We sold ' + n + ' cups. Each cup sells for $' + p + '.', pic: { type: 'cups', n } },
        { say: 'Money in is called revenue. ' + n + ' × ' + p + ' = ' + R, pic: { type: 'bars', bars: [['Revenue', R]] } },
        { say: 'Each cup costs $1 to make. ' + n + ' × 1 = ' + C, pic: { type: 'bars', bars: [['Revenue', R], ['Costs', C]] } },
        { say: 'Profit is what is left after costs. The sign cost $' + e + '. ' + R + ' − ' + C + ' − ' + e + ' = ' + N, pic: { type: 'bars', bars: [['Revenue', R], ['Costs', C + e], ['Profit', N]] } }
      ];
    }
    if (id === 'growth') {
      const A = r.int(1, 9) * 100, a = A / 10, A1 = A + a, b = A1 / 10, A2 = A1 + b, flat2 = A1 + a;
      return [
        { say: 'Two jars start with $' + A + '. Which one grows faster?', pic: { type: 'bars', bars: [['Jar A', A], ['Jar B', A]] } },
        { say: 'Jar A adds $' + a + ' each year. Jar B adds one tenth of what it holds.', pic: { type: 'bars', bars: [['Jar A', A], ['Jar B', A]] } },
        { say: 'After one year, both jars have $' + A1 + '. ' + A + ' + ' + a + ' = ' + A1, pic: { type: 'bars', bars: [['Jar A', A1], ['Jar B', A1]] } },
        { say: 'Now one tenth of ' + A1 + ' is ' + b + '. ' + A1 + ' + ' + b + ' = ' + A2 + '. Jar A has ' + flat2 + '.', pic: { type: 'bars', bars: [['Jar A', flat2], ['Jar B', A2]] } },
        { say: 'Growth on growth is called compound growth. Banks use it for interest. A bank tells you how fast your money grows. That can change.', pic: { type: 'bars', bars: [['Jar A', flat2], ['Jar B', A2]] } }
      ];
    }
    if (id === 'company') {
      const k = r.int(2, 5), m = r.int(3, 9), P = 10 * m, m2 = r.int(1, m - 1), P2 = 10 * m2;
      return [
        { say: 'A company can be split into equal parts called shares. This one has 10.', pic: { type: 'pie', n: 10, own: 0 } },
        { say: 'You own ' + k + ' of the 10 shares. You own ' + k + ' tenths of the company.', pic: { type: 'pie', n: 10, own: k } },
        { say: 'The company made $' + P + ' profit. Each share gets ' + P + ' ÷ 10 = ' + m, pic: { type: 'pie', n: 10, own: k } },
        { say: 'Your ' + k + ' shares get ' + k + ' × ' + m + ' = ' + k * m, pic: { type: 'bars', bars: [['Profit', P], ['Your part', k * m]] } },
        { say: 'Next year the profit is $' + P2 + '. Your part is ' + k + ' × ' + m2 + ' = ' + k * m2 + '. Profit can be smaller. So a share does not mean sure money.', pic: { type: 'bars', bars: [['Profit', P2], ['Your part', k * m2]] } }
      ];
    }
    return null;
  }
  Object.assign(ADV_BUILD, {
    pricetest(r) {
      const sA = r.int(5, 8) * 5, sB = r.int(2, sA / 5 - 2) * 5, rA = 2 * sA, rB = 3 * sB, pA = rA - sA, pB = rB - sB;
      if (pA === pB) return ADV_BUILD.pricetest(r);
      const best = pA > pB ? '$2' : '$3';
      return { intro: 'Each cup costs $1 to make. Let\u2019s test two prices. The money is pretend.', steps: [
        advStep('FN01', 'At $2 a cup, ' + sA + ' cups sold. How many dollars came in?', rA, sA + ' × 2 = ' + rA, [['Price', D(2)], ['Cups', sA]], { M15: sA + 2 }),
        advStep('FN02', 'The cups cost $1 each. What is the profit at $2?', pA, rA + ' − ' + sA + ' = ' + pA, [['Sales', D(rA)], ['Costs', D(sA)]], { MW1: rA, MW3: rA + sA }),
        advStep('FN01', 'At $3 a cup, only ' + sB + ' cups sold. How many dollars came in?', rB, sB + ' × 3 = ' + rB, [['Price', D(3)], ['Cups', sB]], { M15: sB + 3 }),
        advStep('FN02', 'What is the profit at $3?', pB, rB + ' − ' + sB + ' = ' + pB, [['Sales', D(rB)], ['Costs', D(sB)]], { MW1: rB, MW3: rB + sB }),
        idea('Which price made more profit this time?', best, ['$2', '$3'], 'At $2 the profit is ' + pA + '. At $3 the profit is ' + pB + '.', [['Profit at $2', D(pA)], ['Profit at $3', D(pB)]])
      ] };
    },
    rainy(r) {
      const m = r.int(10, 20), s2 = r.int(2, Math.floor((m - 1) / 3)), R = 3 * s2, L2 = m - R;
      return { intro: 'It rained on the day of the lemonade stand. The money is pretend.', steps: [
        advStep('FN01', 'You made ' + m + ' cups. Each cup cost $1 to make. How many dollars did they cost?', m, m + ' × 1 = ' + m, [['Cups made', m]], {}),
        advStep('FN01', 'Only ' + s2 + ' cups sold, at $3 each. How many dollars came in?', R, s2 + ' × 3 = ' + R, [['Costs', D(m)], ['Cups sold', s2]], { M15: s2 + 3 }),
        advStep('FN02', 'How many dollars bigger are the costs than the sales?', L2, m + ' − ' + R + ' = ' + L2, [['Sales', D(R)], ['Costs', D(m)]], { M14: m + R }),
        idea('What is it called when costs are bigger than sales?', 'A loss', ['A loss', 'A profit'], 'The costs were ' + L2 + ' dollars more than the sales. So the stand had a loss.', [['Loss', D(L2), 'after']])
      ] };
    },
    shopping(r) {
      const pick = () => { let x; do { x = r.int(11, 39); } while (x % 10 === 0 || x % 10 === 5); return x; };
      let p1, p2, p3; do { p1 = pick(); p2 = pick(); p3 = pick(); } while (p1 + p2 + p3 > 95); // the list fits in $100
      const rd = (x) => Math.round(x / 10) * 10, r1 = rd(p1), est = rd(p1) + rd(p2) + rd(p3), tot = p1 + p2 + p3;
      return { intro: 'You have $100 of pretend money for a shopping list.', steps: [
        advStep('PV13', 'Shoes cost ' + D(p1) + '. What is ' + p1 + ' rounded to the nearest ten?', r1, p1 + ' is between ' + Math.floor(p1 / 10) * 10 + ' and ' + (Math.floor(p1 / 10) * 10 + 10) + '. It is closer to ' + r1 + '.', [['Shoes', D(p1)]], {}),
        advStep('AS08', 'A hat costs ' + D(p2) + ' and a ball costs ' + D(p3) + '. Round all three prices and add them. What is the estimate?', est, rd(p1) + ' + ' + rd(p2) + ' + ' + rd(p3) + ' = ' + est, [['Shoes', D(p1)], ['Hat', D(p2)], ['Ball', D(p3)]], {}),
        advStep('AS08', 'Now add the real prices. How many dollars in all?', tot, p1 + ' + ' + p2 + ' + ' + p3 + ' = ' + tot, [['Estimate', D(est)]], {}),
        advStep('AS12', 'How many dollars are left from $100?', 100 - tot, '100 − ' + tot + ' = ' + (100 - tot), [['Have', D(100)], ['Total', D(tot)]], { M14: 100 + tot }),
        idea('Why round the prices first?', 'To check if it fits', ['To check if it fits', 'To pay less'], 'Rounding gives a quick estimate. The real total is close to it.', [['Total', D(tot)]])
      ] };
    },
    cents(r) {
      let a, b; do { a = r.int(105, 495); b = r.int(105, 495); } while (a % 5 || b % 5);
      const t = a + b, pay = Math.ceil((t + 1) / 100) * 100, ch = pay - t;
      return { intro: 'Prices with dollars and cents. The money is pretend.', decimal: true, steps: [
        advStep('FN03', 'A pen costs $' + money(a) + ' and a pad costs $' + money(b) + '. How many dollars for both?', dec(t, 2), money(a) + ' + ' + money(b) + ' = ' + money(t), [['Pen', '$' + money(a)], ['Pad', '$' + money(b)]], {}, { decimal: true }),
        advStep('FN03', 'You pay $' + money(pay) + '. How many dollars of change?', dec(ch, 2), money(pay) + ' − ' + money(t) + ' = ' + money(ch), [['Total', '$' + money(t)], ['Paid', '$' + money(pay)]], {}, { decimal: true }),
        advStep('FN03', 'A dollar is 100 cents. How many cents is $' + money(t) + '?', t, money(t) + ' dollars is ' + Math.floor(t / 100) + ' dollars and ' + (t % 100) + ' cents. ' + Math.floor(t / 100) + ' × 100 + ' + (t % 100) + ' = ' + t, [['Total', '$' + money(t)]], { MY1: Math.floor(t / 100) + (t % 100) }),
        idea('In $' + money(t) + ', what does the ' + Math.floor((t % 100) / 10) + ' after the point stand for?', Math.floor((t % 100) / 10) + ' dimes', [Math.floor((t % 100) / 10) + ' dimes', Math.floor((t % 100) / 10) + ' dollars'], 'The first place after the point is tenths of a dollar: dimes.', [['Total', '$' + money(t)]])
      ] };
    },
    better(r) {
      let nA, uA, nB, uB; do { nA = r.pick([2, 3, 4, 5]); nB = r.pick([6, 8, 10]); uA = r.int(6, 19) * 5; uB = r.int(4, 18) * 5; } while (uA === uB);
      const PA = nA * uA, PB = nB * uB, best = uA < uB ? 'The small pack' : 'The big pack';
      return { intro: 'Two packs of pencils. Which is the better buy? The money is pretend.', decimal: true, steps: [
        advStep('FN06', 'The small pack has ' + nA + ' pencils for $' + money(PA) + '. How many dollars is one pencil?', dec(uA, 2), money(PA) + ' ÷ ' + nA + ' = ' + money(uA), [['Small pack', '$' + money(PA)], ['Pencils', nA]], {}, { decimal: true }),
        advStep('FN06', 'The big pack has ' + nB + ' pencils for $' + money(PB) + '. How many dollars is one pencil?', dec(uB, 2), money(PB) + ' ÷ ' + nB + ' = ' + money(uB), [['Big pack', '$' + money(PB)], ['Pencils', nB]], {}, { decimal: true }),
        advStep('FN06', 'Which pack costs less for one pencil?', best, 'One pencil costs ' + money(uA) + ' in the small pack and ' + money(uB) + ' in the big pack.', [['Small pack', '$' + money(uA)], ['Big pack', '$' + money(uB)]], {}, { choices: ['The small pack', 'The big pack'] }),
        idea('Is the bigger pack always the better buy?', 'No, check the price for one', ['No, check the price for one', 'Yes, always'], 'Sometimes the big pack costs more for each one. Check the price for one.', [['Better buy', best === 'The small pack' ? 'Small pack' : 'Big pack']])
      ] };
    },
    split(r) {
      const n = r.int(3, 6), each = r.int(4, 12), bill = n * each, extra = n * r.int(1, 3), n2 = n + 1, tot2 = bill + extra;
      if (tot2 % n2) return ADV_BUILD.split(r);
      return { intro: 'Friends share a pizza dinner and split the bill. The money is pretend.', steps: [
        advStep('F408', 'The bill is ' + D(bill) + ' for ' + n + ' friends. How many dollars does each pay?', each, bill + ' ÷ ' + n + ' = ' + each, [['Bill', D(bill)], ['Friends', n]], { MN4: bill - n }),
        advStep('AS05', 'They add a dessert for ' + D(extra) + '. How many dollars is the bill now?', tot2, bill + ' + ' + extra + ' = ' + tot2, [['Bill', D(bill)], ['Dessert', D(extra)]], {}),
        advStep('F408', 'One more friend joins and shares it all. How many dollars does each of the ' + n2 + ' pay?', tot2 / n2, tot2 + ' ÷ ' + n2 + ' = ' + tot2 / n2, [['Bill', D(tot2)], ['Friends', n2]], { MN4: tot2 - n2 }),
        idea('What makes a split fair here?', 'Everyone pays the same part', ['Everyone pays the same part', 'The first one pays it all'], 'Dividing the bill into equal parts means everyone pays the same.', [['Each pays', D(tot2 / n2)]])
      ] };
    },
    dividend(r) {
      const T = r.pick([10, 20]), k = r.int(2, 5), m = r.int(2, 6), P = T * m, m2 = m + r.int(1, 4), P2 = T * m2;
      return { intro: 'You own ' + k + ' of the ' + T + ' shares in a lemonade company. The money is pretend.', steps: [
        advStep('F408', 'The company pays out ' + D(P) + ' of its profit to its owners. How many dollars does each share get?', m, P + ' ÷ ' + T + ' = ' + m, [['Shares', T], ['Paid out', D(P)]], {}),
        advStep('FN05', 'You own ' + k + ' shares. How many dollars is your dividend?', k * m, k + ' × ' + m + ' = ' + k * m, [['You own', k], ['Each share', D(m)]], { MW5: P, M15: k + m }),
        advStep('FN05', 'Next year it pays out ' + D(P2) + '. How many dollars is your dividend now?', k * m2, P2 + ' ÷ ' + T + ' = ' + m2 + ', and ' + k + ' × ' + m2 + ' = ' + k * m2, [['You own', k], ['Paid out', D(P2)]], { MW5: P2 }),
        idea('Where does a dividend come from?', 'The company\u2019s profit', ['The company\u2019s profit', 'The bank gives it as a gift'], 'A dividend is part of the profit. If the profit is smaller, the dividend can be smaller or nothing.', [['Your dividend', D(k * m2)]])
      ] };
    },
    twoshops(r) {
      // a written scenario, the same every time: a rainy year, then a sunny year; only the dollar amounts change
      const hi = r.int(5, 8), lo = r.int(1, 2), n = r.pick([4, 6]), h = n / 2;
      const aRain = n * hi, aSun = n * lo, bRain = h * hi + h * lo, aAll = aRain + aSun, bAll = 2 * bRain;
      return { intro: 'Two pretend shops: an umbrella shop and a sunscreen shop. Each share pays part of its shop’s profit. The money is pretend.', steps: [
        advStep('FN05', 'In a rainy year each umbrella share pays ' + D(hi) + '. You own ' + n + ' umbrella shares. How many dollars do you get?', aRain, n + ' × ' + hi + ' = ' + aRain, [['Umbrella shares', n], ['Each pays', D(hi)]], { M15: n + hi }),
        advStep('FN05', 'In a sunny year each umbrella share pays only ' + D(lo) + '. How many dollars do your ' + n + ' shares get?', aSun, n + ' × ' + lo + ' = ' + aSun, [['Umbrella shares', n], ['Each pays', D(lo)]], { M15: n + lo }),
        advStep('FN05', 'Now you own ' + h + ' umbrella shares and ' + h + ' sunscreen shares. In the rainy year umbrella shares pay ' + D(hi) + ' and sunscreen shares pay ' + D(lo) + '. How many dollars in all?', bRain, h + ' × ' + hi + ' + ' + h + ' × ' + lo + ' = ' + bRain, [['Umbrella', h], ['Sunscreen', h]], {}),
        advStep('AS05', 'In the sunny year it flips: sunscreen pays ' + D(hi) + ' and umbrella pays ' + D(lo) + '. Both years together, how many dollars does owning both shops get?', bAll, bRain + ' + ' + bRain + ' = ' + bAll, [['Rainy year', D(bRain)], ['Sunny year', D(bRain)]], { MN6: bRain }),
        idea('Owning only umbrella shares got ' + D(aRain) + ' and then ' + D(aSun) + '. Owning both got ' + D(bRain) + ' each year. Which has smaller ups and downs?', 'Owning both shops', ['Owning both shops', 'Owning only one shop'], 'Spreading money over different shops makes the ups and downs smaller. It does not mean more money for sure.', [['One shop', D(aAll)], ['Both shops', D(bAll)]])
      ] };
    },
    bulk(r) {
      let u1, u2; do { u1 = r.int(5, 12) * 5; u2 = r.int(4, 11) * 5; } while (u2 >= u1);
      const n1 = 12, n2 = 20, P1 = n1 * u1, P2 = n2 * u2, packs = r.int(2, 5), cost = packs * P2;
      return { intro: 'The lemonade stand needs lemons. Which pack is cheaper for one lemon? The money is pretend.', decimal: true, steps: [
        advStep('FN06', 'A bag of ' + n1 + ' lemons costs $' + money(P1) + '. How many dollars is one lemon?', dec(u1, 2), money(P1) + ' ÷ ' + n1 + ' = ' + money(u1), [['Small bag', '$' + money(P1)], ['Lemons', n1]], {}, { decimal: true }),
        advStep('FN06', 'A box of ' + n2 + ' lemons costs $' + money(P2) + '. How many dollars is one lemon?', dec(u2, 2), money(P2) + ' ÷ ' + n2 + ' = ' + money(u2), [['Big box', '$' + money(P2)], ['Lemons', n2]], {}, { decimal: true }),
        advStep('MU06', 'You buy ' + packs + ' boxes. Each box costs $' + money(P2) + '. How many dollars in all?', dec(cost, 2), packs + ' × ' + money(P2) + ' = ' + money(cost), [['Boxes', packs], ['Each box', '$' + money(P2)]], {}, { decimal: true }),
        idea('Why can a big box be a better buy?', 'Each lemon costs less', ['Each lemon costs less', 'The box is bigger'], 'One lemon costs ' + money(u2) + ' in the box and ' + money(u1) + ' in the bag.', [['Box, one lemon', '$' + money(u2)]])
      ] };
    },
    prices(r) {
      const p = r.pick([2, 3, 4, 5]), B = 10 * p, P0 = 100 * p, up1 = 10 * p, P1 = P0 + up1, up2 = 11 * p, P2 = P1 + up2, cost9 = 9 * P1, left = 100 * B - cost9;
      return { intro: 'A loaf of bread costs ' + D(p) + ' today. Let’s see how prices change. The money is pretend.', decimal: true, steps: [
        advStep('F408', 'How many loaves does ' + D(B) + ' buy at ' + D(p) + ' each?', 10, B + ' ÷ ' + p + ' = 10', [['Have', D(B)], ['Loaf', D(p)]], { M15: B * p }),
        advStep('FN03', 'Next year the price goes up by one tenth of $' + money(P0) + ', which is $' + money(up1) + '. What does a loaf cost next year?', dec(P1, 2), money(P0) + ' + ' + money(up1) + ' = ' + money(P1), [['Loaf', '$' + money(P0)], ['Goes up', '$' + money(up1)]], {}, { decimal: true }),
        advStep('F508', 'The year after, it goes up by one tenth of $' + money(P1) + ', which is $' + money(up2) + '. What does a loaf cost then?', dec(P2, 2), money(P1) + ' + ' + money(up2) + ' = ' + money(P2), [['Loaf', '$' + money(P1)], ['Goes up', '$' + money(up2)]], { MW4: dec(P1 + up1, 2) }, { decimal: true }),
        advStep('F508', 'At $' + money(P1) + ' a loaf, 9 loaves cost $' + money(cost9) + '. How many dollars are left from ' + D(B) + '?', dec(left, 2), money(100 * B) + ' − ' + money(cost9) + ' = ' + money(left), [['Have', D(B)], ['9 loaves', '$' + money(cost9)]], {}, { decimal: true }),
        idea('Would you rather have $100 today or $100 in 5 years?', 'Today', ['Today', 'In 5 years'], 'Money today can be saved and can grow. Prices can also go up, so $100 later may buy less.', [['Loaf now', D(p)], ['In 2 years', '$' + money(P2)]])
      ] };
    },
    early(r) {
      const A = r.int(1, 9) * 100, a = A / 10, A1 = A + a, b = A1 / 10, A2 = A1 + b, diff = A2 - A1;
      return { intro: 'Maya and Kai each put ' + D(A) + ' in a savings jar. The jar grows by one tenth each year. Maya starts a year earlier. The money is pretend.', steps: [
        advStep('FN07', 'How many dollars does Maya have after 1 year?', A1, 'One tenth of ' + A + ' is ' + a + '. ' + A + ' + ' + a + ' = ' + A1, [['Maya', D(A)]], {}),
        advStep('FN07', 'How many dollars does Maya have after 2 years?', A2, 'One tenth of ' + A1 + ' is ' + b + '. ' + A1 + ' + ' + b + ' = ' + A2, [['Maya', D(A1)]], { MW4: A1 + a }),
        advStep('FN07', 'Kai started a year later, so Kai has had 1 year. How many dollars does Kai have?', A1, A + ' + ' + a + ' = ' + A1, [['Kai', D(A)]], {}),
        advStep('FN07', 'How many more dollars does Maya have than Kai?', diff, A2 + ' − ' + A1 + ' = ' + diff, [['Maya', D(A2)], ['Kai', D(A1)]], {}),
        idea('Why does starting early help?', 'There is more time to grow', ['There is more time to grow', 'The jar is bigger'], 'Both jars grow the same way. Maya\u2019s jar had one more year.', [['Maya', D(A2)], ['Kai', D(A1)]])
      ] };
    },
    updown(r) {
      const p = priceWeeks(r), ups = [0, 1, 2].filter((i) => p[i + 1] > p[i]), downs = [0, 1, 2].filter((i) => p[i + 1] < p[i]), u = r.pick(ups), d = r.pick(downs), model = { type: 'priceline', prices: p };
      return { intro: 'A pretend company\u2019s share price, week by week.', steps: [
        advStep('FN08', 'Look at week ' + (u + 1) + ' and week ' + (u + 2) + '. How many dollars did the price go up?', p[u + 1] - p[u], p[u + 1] + ' − ' + p[u] + ' = ' + (p[u + 1] - p[u]), [['Week ' + (u + 1), D(p[u])], ['Week ' + (u + 2), D(p[u + 1])]], { MW6: p[u + 1] }, { model }),
        advStep('FN08', 'Look at week ' + (d + 1) + ' and week ' + (d + 2) + '. How many dollars did the price go down?', p[d] - p[d + 1], p[d] + ' − ' + p[d + 1] + ' = ' + (p[d] - p[d + 1]), [['Week ' + (d + 1), D(p[d])], ['Week ' + (d + 2), D(p[d + 1])]], { MW6: p[d + 1] }, { model }),
        advStep('FN08', 'In which week was the price highest?', p.indexOf(Math.max(...p)) + 1, 'The highest point is ' + Math.max(...p) + ' dollars. It is above week ' + (p.indexOf(Math.max(...p)) + 1) + '.', [['Highest', D(Math.max(...p))]], { MW7: Math.max(...p) }, { model }),
        idea('The price went up last week. Will it go up again for sure next week?', 'No', ['No', 'Yes'], 'Prices go up and down. Going up before does not mean it will go up again.', [['Week 4', D(p[3])]])
      ] };
    }
  });
  // ---------- Build Lab (Real-World Math plan, step 2, Nov 28, 2026) ----------
  // A project is a chain of engine questions; each right answer (or "here is how") adds a part to the thing being built,
  // drawn in code from the project's own numbers (`plan`). Same rules as adventures: the first answer to a math step is
  // story evidence for its skill, a project never lights a lantern by itself, any money is pretend and is not kept.
  const PROJECTS = {
    bridge: { name: 'Bridge Builder', guide: 'zuri', needs: ['MS03'], skills: ['MU13', 'MS03', 'MU06', 'C106', 'GE02'], idea: 'Triangles keep their shape', real: 'Engineers use triangles in bridges. A triangle keeps its shape when it is pushed.', home: 'Make a triangle and a square from straws and tape. Push each one. Which one keeps its shape?' },
    house: { name: 'Dream House', guide: 'zuri', needs: ['MS04'], skills: ['MS04', 'AS05', 'MS03', 'F405', 'AS12'], idea: 'Area for floors, perimeter for fences', real: 'Builders use area to buy floors and perimeter to buy fences. They keep to a budget.', home: 'Measure one room at home in steps or feet. Work out its area together.' },
    garden: { name: 'Garden Plot', guide: 'zuri', needs: ['MS04', 'MU02'], skills: ['MS04', 'MS03', 'MU02', 'F408', 'F405', 'MS07'], idea: 'Equal rows help you count plants', real: 'Farmers plant in rows. Rows are easy to count and water.', home: 'Plan a small garden on paper. How many rows? How many plants in each row? How many in all?' },
    company: { name: 'Lemonade Company', guide: 'pip', needs: ['FN02'], skills: ['FN01', 'FN02', 'F408', 'FN04', 'MU06'], idea: 'Make money, then build more', real: 'A new business first earns back what it spent to start. Then it can use its profit to grow.', home: 'A lemonade stand cost $12 to start. How many cups must it sell to earn that back?' }
  };
  const PROJ_BUILD = {
    bridge(r) {
      const k = r.int(3, 5), s = r.int(2, 5), W = k * s, slant = 2 * k, top = k - 1, beams = k + slant + top, a = r.pick([20, 25, 30, 35, 40, 50, 55, 60, 65, 70]), b = 90 - a;
      return { intro: 'Zuri is building a bridge across a river. Each right answer adds a part.', plan: { k, s, a }, steps: [
        advStep('MU13', 'The river is ' + W + ' meters wide. Each deck board is ' + s + ' meters long. How many boards cover the river?', k, k + ' × ' + s + ' = ' + W + ', so ' + k + ' boards cover it.', [['River', W + ' m'], ['Board', s + ' m']], {}),
        advStep('MS03', 'Each triangle in the side frame has 3 sides of ' + s + ' meters. What is the perimeter of one triangle?', 3 * s, s + ' + ' + s + ' + ' + s + ' = ' + 3 * s, [['Side', s + ' m']], { MM2: 2 * s }),
        advStep('MU06', 'The frame has ' + k + ' triangles. Each triangle has 2 slanted beams. How many slanted beams in all?', slant, k + ' × 2 = ' + slant, [['Triangles', k]], { M15: k + 2 }),
        advStep('C106', 'The bottom row has ' + k + ' beams and the top row has ' + top + '. Add the ' + slant + ' slanted beams. How many beams in all?', beams, k + ' + ' + top + ' + ' + slant + ' = ' + beams, [['Bottom', k], ['Top', top], ['Slanted', slant]], {}),
        advStep('GE02', 'A railing post meets the deck at a right angle. A brace splits the right angle. One part is ' + a + ' degrees. How many degrees is the other part?', b, '90 − ' + a + ' = ' + b, [['Right angle', '90°'], ['One part', a + '°']], { MG1: 100 - a }),
        idea('Why do builders use triangles in bridges?', 'A triangle keeps its shape', ['A triangle keeps its shape', 'A triangle is the biggest shape'], 'Push on a triangle and it keeps its shape. A square can lean over.', [['Beams', beams]])
      ] };
    },
    house(r) {
      const a = r.int(4, 7), b = r.int(3, 6), c = r.int(3, 5), d = r.int(3, 5), A1 = a * b, A2 = c * d, tot = A1 + A2;
      const e = r.int(3, 9), f = r.int(2, 8), per = 2 * (e + f), p = r.int(2, 4), cost = p * A2, budget = (Math.floor(cost / 100) + 2) * 100, left = budget - cost;
      return { intro: 'Zuri is designing a dream house. Each right answer adds a part to the plan.', plan: { a, b, c, d, e, f, left }, steps: [
        advStep('MS04', 'The living room is ' + a + ' meters long and ' + b + ' meters wide. What is its area in square meters?', A1, a + ' × ' + b + ' = ' + A1, [['Length', a + ' m'], ['Width', b + ' m']], { MM3: 2 * (a + b) }),
        advStep('MS04', 'The bedroom is ' + c + ' meters long and ' + d + ' meters wide. What is its area in square meters?', A2, c + ' × ' + d + ' = ' + A2, [['Length', c + ' m'], ['Width', d + ' m']], { MM3: 2 * (c + d) }),
        advStep('AS05', 'How many square meters of floor do the two rooms have together?', tot, A1 + ' + ' + A2 + ' = ' + tot, [['Living room', A1], ['Bedroom', A2]], {}),
        advStep('MS03', 'The garden is ' + e + ' meters long and ' + f + ' meters wide. How many meters of fence go all the way around it?', per, e + ' + ' + f + ' + ' + e + ' + ' + f + ' = ' + per, [['Length', e + ' m'], ['Width', f + ' m']], { MM2: e + f, MM3: e * f }),
        advStep('F405', 'Carpet costs ' + D(p) + ' for each square meter. How many dollars to carpet the bedroom?', cost, A2 + ' × ' + p + ' = ' + cost, [['Bedroom', A2], ['Price', D(p)]], { M15: A2 + p }),
        advStep('AS12', 'The budget is ' + D(budget) + '. How many dollars are left after the carpet?', left, budget + ' − ' + cost + ' = ' + left, [['Budget', D(budget)], ['Carpet', D(cost)]], { M14: budget + cost }),
        idea('Which do you need to buy a fence?', 'Perimeter', ['Perimeter', 'Area'], 'A fence goes around the edge, so you need the perimeter.', [['Fence', per + ' m']])
      ] };
    },
    garden(r) {
      let L, W; do { L = r.int(6, 10); W = r.int(3, 6); } while (L * W % 2 && L * W % 3);
      const A = L * W, k = r.pick([2, 3, 4].filter((x) => A % x === 0)), rows = r.int(3, 6), per = r.int(4, 8), plants = rows * per, h = r.int(2, 5), w = r.int(2, 5);
      return { intro: 'Zuri is planning a vegetable garden. Each right answer adds a part to the garden.', plan: { L, W, k, rows, per }, steps: [
        advStep('MS04', 'The garden bed is ' + L + ' meters long and ' + W + ' meters wide. What is its area in square meters?', A, L + ' × ' + W + ' = ' + A, [['Length', L + ' m'], ['Width', W + ' m']], { MM3: 2 * (L + W) }),
        advStep('MS03', 'How many meters of fence go all the way around the bed?', 2 * (L + W), L + ' + ' + W + ' + ' + L + ' + ' + W + ' = ' + 2 * (L + W), [['Length', L + ' m'], ['Width', W + ' m']], { MM2: L + W, MM3: A }),
        advStep('F408', 'Zuri splits the bed into ' + k + ' equal parts for different vegetables. How many square meters is each part?', A / k, A + ' ÷ ' + k + ' = ' + A / k, [['Bed', A + ' m²'], ['Parts', k]], { M15: A - k }),
        advStep('MU02', 'She plants ' + rows + ' rows of tomatoes. Each row has ' + per + ' plants. How many tomato plants?', plants, rows + ' × ' + per + ' = ' + plants, [['Rows', rows], ['In each row', per]], { M15: rows + per }),
        advStep('F405', 'Each plant gives ' + h + ' tomatoes. How many tomatoes from all the plants?', plants * h, plants + ' × ' + h + ' = ' + plants * h, [['Plants', plants], ['Each plant', h]], { M15: plants + h }),
        advStep('MS07', 'Each row needs ' + w + ' liters of water a day. How many liters for the ' + rows + ' rows?', rows * w, rows + ' × ' + w + ' = ' + rows * w, [['Rows', rows], ['Each row', w + ' L']], { M15: rows + w }),
        idea('Why do gardeners plant in equal rows?', 'Rows times plants in each row counts them', ['Rows times plants in each row counts them', 'Plants only grow in rows'], 'Equal rows make an array. You can multiply to count.', [['Plants', plants]])
      ] };
    },
    company(r) {
      const n = r.int(10, 20), p = r.int(2, 4), c = r.int(1, p - 1), u = p - c, m = r.int(4, n - 2), S = u * m, R = n * p, C = n * c, P1 = R - C - S, G = n * u, days = r.int(2, 5), T = G * days;
      return { intro: 'Pip is starting a lemonade company. Every dollar is pretend. Each right answer grows the company.', plan: { R, C, S, G }, steps: [
        advStep('FN01', 'On day 1 the stand sells ' + n + ' cups at ' + D(p) + ' each. How many dollars come in?', R, n + ' × ' + p + ' = ' + R, [['Cups', n], ['Price', D(p)]], { M15: n + p }),
        advStep('FN01', 'Each cup costs ' + D(c) + ' to make. How many dollars did the ' + n + ' cups cost to make?', C, n + ' × ' + c + ' = ' + C, [['Cups', n], ['Cost', D(c)]], { M15: n + c }),
        advStep('FN02', 'The table and sign cost ' + D(S) + ' to start. What is the profit on day 1?', P1, R + ' − ' + C + ' − ' + S + ' = ' + P1, [['Revenue', D(R)], ['Cups', D(C)], ['Start', D(S)]], { MW1: R, MW2: R - C, MW3: R + C + S }),
        advStep('F408', 'Each cup earns ' + D(u) + ' after its own cost. How many cups earn back the ' + D(S) + ' start cost?', m, S + ' ÷ ' + u + ' = ' + m, [['Start', D(S)], ['Each cup', D(u)]], {}),
        advStep('FN04', 'From now on the stand makes ' + D(G) + ' profit each day. A second stand costs ' + D(T) + '. How many days of saving profit buy it?', days, T + ' ÷ ' + G + ' = ' + days, [['Each day', D(G)], ['Second stand', D(T)]], {}),
        advStep('MU06', 'Now 2 stands each make ' + D(G) + ' profit a day. How many dollars of profit a day in all?', 2 * G, '2 × ' + G + ' = ' + 2 * G, [['Stands', 2], ['Each', D(G)]], { M15: G + 2 }),
        idea('How did the company grow?', 'It used its profit to buy a second stand', ['It used its profit to buy a second stand', 'It raised the price'], 'The profit was saved and put back into the business. That is called reinvesting.', [['Profit a day', D(2 * G)]])
      ] };
    }
  };
  // ---------- Pip's Path (Real-World plan step 5, Dec 1, 2026): a route for Pip on the across-and-up grid ----------
  // The child taps arrow blocks (each moves Pip 1 to 3 squares) and, in the last kind of puzzle, a repeat; then runs it.
  // Every puzzle has a known solution within its block limit. Nothing is kept (decision 4: self-contained).
  const PATH_SIZE = 7, PATH_MAX_N = 3, PATH_DIRS = { R: [1, 0], U: [0, 1], L: [-1, 0], D: [0, -1] };
  const PATH_KINDS = ['straight', 'rocks', 'repeat'];
  function pathPuzzle(kind, r) {
    if (kind === 'repeat') {
      for (;;) { const a = r.int(1, 2), b = r.int(1, 2), k = r.int(2, 3); if (a * k > PATH_MAX_N || b * k > PATH_MAX_N) return { kind, goal: [a * k, b * k], rocks: [], maxBlocks: 2, repeat: true, sol: { prog: [['R', a], ['U', b]], rep: k } }; }
    }
    for (;;) {
      const a = r.int(2, 5), b = r.int(2, 5);
      if (kind === 'straight') { if (a > PATH_MAX_N && b > PATH_MAX_N) continue; return { kind, goal: [a, b], rocks: [], maxBlocks: 4, repeat: false, sol: { prog: blocksFor('R', a).concat(blocksFor('U', b)), rep: 1 } }; }
      // rocks: one on the corner of each L-shaped route, so the child goes up part way, across, then up again
      const m = r.int(1, b - 1), rocks = [[a, 0], [0, b], [r.int(1, a - 1), 0]].filter((x, i, A) => A.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === i);
      const sol = { prog: blocksFor('U', m).concat(blocksFor('R', a), blocksFor('U', b - m)), rep: 1 };
      const res = pathRun(sol.prog, 1, { goal: [a, b], rocks });
      if (res.hit || res.end[0] !== a || res.end[1] !== b || sol.prog.length > 5) continue;
      return { kind, goal: [a, b], rocks, maxBlocks: 5, repeat: false, sol };
    }
  }
  function blocksFor(d, n) { const out = []; while (n > 0) { const k = Math.min(PATH_MAX_N, n); out.push([d, k]); n -= k; } return out; }
  // run a program: the squares Pip visits, where he stops, and what stopped him early
  function pathRun(prog, rep, pz) {
    let x = 0, y = 0; const path = [[0, 0]];
    for (let t = 0; t < (rep || 1); t++) for (const [d, n] of prog) for (let i = 0; i < n; i++) {
      const nx = x + PATH_DIRS[d][0], ny = y + PATH_DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= PATH_SIZE || ny >= PATH_SIZE) return { path, end: [x, y], hit: 'edge' };
      if ((pz.rocks || []).some(([rx, ry]) => rx === nx && ry === ny)) return { path, end: [x, y], hit: 'rock', at: [nx, ny] };
      x = nx; y = ny; path.push([x, y]);
    }
    return { path, end: [x, y], hit: null };
  }
  // the island-style check: a kind clue for a near miss, or the question about the child's own path
  function pathCheck(pz, prog, rep) {
    if (!prog.length) return { ok: false, clue: 'Tap the arrows to give Pip a path.' };
    if (prog.length > pz.maxBlocks) return { ok: false, clue: pz.repeat ? 'Use at most ' + pz.maxBlocks + ' blocks. Try the repeat.' : 'Use at most ' + pz.maxBlocks + ' blocks.' };
    const res = pathRun(prog, rep, pz);
    if (res.hit === 'rock') return { ok: false, res, clue: 'Pip bumped into a rock. Find a way around it.' };
    if (res.hit === 'edge') return { ok: false, res, clue: 'Pip came to the edge of the grid. Check each arrow.' };
    if (res.end[0] !== pz.goal[0] || res.end[1] !== pz.goal[1]) return { ok: false, res, clue: 'Pip stopped at ' + res.end[0] + ' across and ' + res.end[1] + ' up. The lantern is at ' + pz.goal[0] + ' across and ' + pz.goal[1] + ' up.' };
    const steps = prog.map(([, n]) => n), one = steps.reduce((a, b) => a + b, 0), total = one * (rep || 1);
    const ask = (rep || 1) > 1
      ? { skill: 'MU06', prompt: 'Your path repeats ' + rep + ' times. Each time Pip takes ' + one + ' steps. How many steps does he take in all?', answer: String(total), how: one + ' × ' + rep + ' = ' + total }
      : { skill: 'GE03', prompt: 'How many steps did Pip take in all?', answer: String(total), how: steps.length > 1 ? steps.join(' + ') + ' = ' + total : 'Pip took ' + total + ' steps.' };
    return { ok: true, res, ask };
  }
  // ---------- Growth Lab and Prices Then and Now (Real-World Math plan, step 3, Nov 28, 2026) ----------
  // Growth is taught in tenths (owner's decision): each year a jar grows by 1 or 2 tenths. Amounts are exact fractions
  // (start × (10 + t)^y / 10^y); a value shown to the cent says when it was rounded. Nothing here is kept.
  const GROWTH_STARTS = [100, 500, 1000], GROWTH_TENTHS = [1, 2], GROWTH_MODES = ['compound', 'early', 'each'];
  function centsOf(num, den) { return { cents: Math.round(num * 100 / den), exact: (num * 100) % den === 0 }; }
  function growthSim(mode, start, t, years) {
    const r = 10 + t, Y = mode === 'each' ? 5 : years, rows = [];
    for (let y = 1; y <= Y; y++) {
      const den = Math.pow(10, y), grown = (n, k) => n * Math.pow(r, k) * Math.pow(10, y - k); // n dollars grown k years, over 10^y
      let a, b;
      if (mode === 'compound') { a = centsOf(grown(start, y), den); b = { cents: start * 100 + start * 10 * t * y, exact: true }; }
      else if (mode === 'early') { a = centsOf(grown(start, y), den); b = centsOf(grown(start, y - 1), den); }
      else { a = centsOf(grown(start, y), den); let num = 0; for (let k = 1; k <= y; k++) num += grown(start / 5, k); b = centsOf(num, den); }
      rows.push({ y, a, b });
    }
    return { mode, start, t, years: Y, rows };
  }
  const TENTHS_WORD = { 1: 'one tenth', 2: 'two tenths' };
  const DC = (n) => '$' + Number(n).toLocaleString('en-US'); // $1,000 with a comma
  const cap1 = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  // questions about the child's own settings (answers always whole dollars), then one idea check
  function growthQuiz(mode, start, t) {
    const r = 10 + t, g1 = start * t / 10, y1 = start * r / 10, y2 = start * r * r / 100, flat2 = start + 2 * g1, grow = TENTHS_WORD[t], G = cap1(grow);
    if (mode === 'early') {
      return { intro: 'Maya and Kai each save ' + DC(start) + '. Maya starts a year earlier. The money is pretend.', steps: [
        advStep('FN07', 'Maya’s savings grow by ' + grow + ' each year. How many dollars does Maya have after 1 year?', y1, G + ' of ' + start + ' is ' + g1 + '. ' + start + ' + ' + g1 + ' = ' + y1, [['Maya', DC(start)]], {}),
        advStep('FN07', 'How many dollars does Maya have after 2 years?', y2, G + ' of ' + y1 + ' is ' + (y2 - y1) + '. ' + y1 + ' + ' + (y2 - y1) + ' = ' + y2, [['Maya', DC(y1)]], { MW4: y1 + g1 }),
        advStep('FN07', 'Kai started a year later and has ' + DC(y1) + '. How many more dollars does Maya have?', y2 - y1, y2 + ' − ' + y1 + ' = ' + (y2 - y1), [['Maya', DC(y2)], ['Kai', DC(y1)]], {}),
        idea('Why does Maya have more?', 'Her money had more time to grow', ['Her money had more time to grow', 'She put in more money'], 'They put in the same amount. Maya’s money grew for one more year.', [['Maya', DC(y2)], ['Kai', DC(y1)]])
      ] };
    }
    if (mode === 'each') {
      const part = start / 5, p1 = part * r / 10;
      return { intro: 'Two ways to save ' + DC(start) + '. All at once, or ' + DC(part) + ' each year for 5 years. The money is pretend.', steps: [
        advStep('FN07', 'All at once: ' + DC(start) + ' grows by ' + grow + ' in a year. How many dollars after 1 year?', y1, G + ' of ' + start + ' is ' + g1 + '. ' + start + ' + ' + g1 + ' = ' + y1, [['All at once', DC(start)]], {}),
        advStep('FN07', 'Each year: the first ' + DC(part) + ' grows by ' + grow + '. How many dollars after 1 year?', p1, G + ' of ' + part + ' is ' + (p1 - part) + '. ' + part + ' + ' + (p1 - part) + ' = ' + p1, [['Each year', DC(part)]], {}),
        advStep('FN07', 'Then the next ' + DC(part) + ' goes in. How many dollars does each year have now?', p1 + part, p1 + ' + ' + part + ' = ' + (p1 + part), [['Each year', DC(p1)], ['Goes in', DC(part)]], {}),
        idea('After 5 years, which has more?', 'All at once', ['All at once', 'A part each year'], 'Both put in ' + DC(start) + ' in all. Money put in sooner has more years to grow.', [['All at once', DC(y1)]])
      ] };
    }
    return { intro: 'Two jars each start with ' + DC(start) + '. The money is pretend.', steps: [
      advStep('FN07', 'Jar A adds ' + DC(g1) + ' each year. How many dollars after 2 years?', flat2, start + ' + ' + g1 + ' + ' + g1 + ' = ' + flat2, [['Jar A', DC(start)]], {}),
      advStep('FN07', 'Jar B grows by ' + grow + ' of what is in it each year. How many dollars after 1 year?', y1, G + ' of ' + start + ' is ' + g1 + '. ' + start + ' + ' + g1 + ' = ' + y1, [['Jar B', DC(start)]], {}),
      advStep('FN07', 'How many dollars are in Jar B after 2 years?', y2, G + ' of ' + y1 + ' is ' + (y2 - y1) + '. ' + y1 + ' + ' + (y2 - y1) + ' = ' + y2, [['Jar B', DC(y1)]], { MW4: y1 + g1 }),
      advStep('FN07', 'Look at the jars after 2 years. How many more dollars does Jar B have than Jar A?', y2 - flat2, y2 + ' − ' + flat2 + ' = ' + (y2 - flat2), [['Jar A', DC(flat2)], ['Jar B', DC(y2)]], {}),
      idea('Why does Jar B grow more?', 'It grows on its growth', ['It grows on its growth', 'It started with more'], 'Both started the same. Jar B adds a part of a bigger amount each year.', [['Jar B', DC(y2)]])
    ] };
  }
  // ---------- Loan Lab (Real-World Math plan, step 4, Nov 28, 2026; owner's decision 2) ----------
  // Grades 4-5, whole-dollar loans, interest in tenths of what is still owed, paid once a year. Each year: interest on what
  // is owed (rounded to the nearest cent), then the payment pays that interest first and the rest pays down the loan.
  // Children read "loan" and "pay back", never "borrow" (hard rule 5 keeps that word out of child text). Nothing is kept.
  const LOAN_AMOUNTS = [100, 500, 1000], LOAN_TENTHS = [1, 2], LOAN_PAYS = [[1, 4], [2, 5], [1, 2]]; // payment = loan × fraction
  const loanPay = (P, k) => P * LOAN_PAYS[k][0] / LOAN_PAYS[k][1];
  function loanSim(P, t, k, extra) {
    const pay = loanPay(P, k) * 100, more = extra ? P * 10 : 0, rows = [];
    let owed = P * 100, interestAll = 0, paidAll = 0, rounded = false;
    for (let y = 1; owed > 0 && y <= 40; y++) {
      const exact = owed * t;                                  // interest in tenths of a cent
      const interest = Math.floor((exact + 5) / 10);           // to the nearest cent, half up
      if (exact % 10) rounded = true;
      const due = owed + interest, payment = Math.min(due, pay + (y === 1 ? more : 0));
      const down = payment - interest, end = due - payment;
      rows.push({ y, start: owed, interest, payment, down, end });
      interestAll += interest; paidAll += payment; owed = end;
    }
    return { P, t, k, extra: !!extra, pay: pay / 100, rows, years: rows.length, interest: interestAll, paid: paidAll, rounded };
  }
  // whole-dollar questions on the child's own settings, then one idea check
  function loanQuiz(P, t, k) {
    const pay = loanPay(P, k), i1 = P * t / 10, down1 = pay - i1, owe1 = P - down1, i2 = owe1 * t / 10, word = TENTHS_WORD[t];
    const steps = [
      advStep('FN07', 'You take a loan of ' + DC(P) + '. Each year the interest is ' + word + ' of what you still owe. How many dollars of interest in year 1?', i1, cap1(word) + ' of ' + P + ' is ' + i1 + '. ' + P + ' × ' + t + ' ÷ 10 = ' + i1, [['Loan', DC(P)]], {}),
      advStep('AS12', 'You pay ' + DC(pay) + ' at the end of year 1. ' + DC(i1) + ' of it is interest. How many dollars pay down the loan?', down1, pay + ' − ' + i1 + ' = ' + down1, [['Payment', DC(pay)], ['Interest', DC(i1)]], { M14: pay + i1 }),
      advStep('AS12', 'How many dollars do you still owe after year 1?', owe1, P + ' − ' + down1 + ' = ' + owe1, [['Loan', DC(P)], ['Paid down', DC(down1)]], { M14: P - pay })
    ];
    if (Number.isInteger(i2)) steps.push(advStep('FN07', 'In year 2 the interest is ' + word + ' of ' + DC(owe1) + '. How many dollars is that?', i2, cap1(word) + ' of ' + owe1 + ' is ' + i2 + '. ' + owe1 + ' × ' + t + ' ÷ 10 = ' + i2, [['Still owed', DC(owe1)]], {}));
    steps.push(idea('Is a smaller payment each year cheaper in all?', 'No, it costs more interest', ['No, it costs more interest', 'Yes, it is always cheaper'], 'A smaller payment takes more years, and you pay interest every year.', [['Loan', DC(P)]]));
    return { intro: 'A loan is money you get now and pay back later, with interest. The money is pretend.', steps };
  }
  // ---------- Tenbright Maker Island (owner, Dec 1, 2026: "something way more superior" than a block game) ----------
  // A 10 × 10 island the child builds on with taps. The island itself checks what is built: building is the answer.
  // Challenges are open-ended where the math allows (a floor of 12 tiles can be 2 × 6 or 3 × 4), every follow-up question
  // is computed from the child's own build, and new materials open as skills open or are lit, never with coins.
  const ISLAND_W = 10, ISLAND_H = 10, ISLAND_MAX_H = 5;
  const ISLAND_MATS = [
    { id: 'grass', code: 'g', name: 'Grass', stack: false },
    { id: 'path', code: 'p', name: 'Path', stack: false },
    { id: 'wood', code: 'w', name: 'Wood', stack: true },
    { id: 'stone', code: 's', name: 'Stone', stack: true },
    { id: 'flower', code: 'f', name: 'Flower', stack: false },
    { id: 'tree', code: 't', name: 'Tree', stack: false },
    { id: 'water', code: 'a', name: 'Water', stack: false },
    { id: 'crop', code: 'c', name: 'Crop', stack: false, open: 'MU02' },
    { id: 'fence', code: 'n', name: 'Fence', stack: false, open: 'MS03' },
    { id: 'glass', code: 'l', name: 'Glass', stack: true, lit: 'F301' },
    { id: 'lantern', code: 'x', name: 'Lantern', stack: false, lit: 'PV03' }
  ];
  const MAT_BY_ID = {}, MAT_BY_CODE = {};
  ISLAND_MATS.forEach((m) => { MAT_BY_ID[m.id] = m; MAT_BY_CODE[m.code] = m; });
  // a grid is rows of { m: material id or null, h: height }; saved as one string, two characters a tile
  function islandNew() { return Array.from({ length: ISLAND_H }, () => Array.from({ length: ISLAND_W }, () => ({ m: null, h: 0 }))); }
  function islandEncode(g) { return g.map((row) => row.map((t) => (t.m ? MAT_BY_ID[t.m].code + t.h : '.0')).join('')).join(''); }
  function islandDecode(s) {
    const g = islandNew();
    if (typeof s !== 'string' || s.length !== ISLAND_W * ISLAND_H * 2) return g;
    for (let i = 0; i < ISLAND_W * ISLAND_H; i++) {
      const m = MAT_BY_CODE[s[2 * i]], h = Number(s[2 * i + 1]);
      if (m && h >= 1 && h <= ISLAND_MAX_H) g[Math.floor(i / ISLAND_W)][i % ISLAND_W] = { m: m.id, h: m.stack ? h : 1 };
    }
    return g;
  }
  // tap a tile with a material: empty → 1 block; the same stackable material → one higher (up to 5); else → replaced
  function islandPlace(g, r, c, mat) {
    const t = g[r][c], M = MAT_BY_ID[mat];
    if (!M) return g;
    if (t.m === mat && M.stack) t.h = Math.min(ISLAND_MAX_H, t.h + 1); else { t.m = mat; t.h = 1; }
    return g;
  }
  function islandRemove(g, r, c) { const t = g[r][c]; if (t.m) { t.h -= 1; if (t.h <= 0) { t.m = null; t.h = 0; } } return g; }
  const matOpen = (skills, M) => (M.open ? !!skills[M.open] && skills[M.open].status !== 'locked' : true) && (M.lit ? !!skills[M.lit] && litStatus(skills[M.lit]) : true);
  // 4-connected groups of tiles with one of the given materials
  function components(g, mats) {
    const seen = new Set(), out = [];
    for (let r = 0; r < ISLAND_H; r++) for (let c = 0; c < ISLAND_W; c++) {
      if (seen.has(r * ISLAND_W + c) || !mats.includes(g[r][c].m)) continue;
      const cells = [], stack = [[r, c]]; seen.add(r * ISLAND_W + c);
      while (stack.length) {
        const [y, x] = stack.pop(); cells.push([y, x]);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dy, dx]) => { const ny = y + dy, nx = x + dx; if (ny >= 0 && ny < ISLAND_H && nx >= 0 && nx < ISLAND_W && !seen.has(ny * ISLAND_W + nx) && mats.includes(g[ny][nx].m)) { seen.add(ny * ISLAND_W + nx); stack.push([ny, nx]); } });
      }
      const ys = cells.map((p) => p[0]), xs = cells.map((p) => p[1]), r0 = Math.min(...ys), r1 = Math.max(...ys), c0 = Math.min(...xs), c1 = Math.max(...xs);
      out.push({ cells, r0, r1, c0, c1, rows: r1 - r0 + 1, cols: c1 - c0 + 1, rect: cells.length === (r1 - r0 + 1) * (c1 - c0 + 1) });
    }
    return out;
  }
  // straight runs (left to right, top to bottom) of tiles whose material is in mats
  function runs(g, mats) {
    const out = [];
    for (let r = 0; r < ISLAND_H; r++) { let cur = []; for (let c = 0; c <= ISLAND_W; c++) { const ok = c < ISLAND_W && mats.includes(g[r][c].m); if (ok) cur.push(g[r][c].m); if (!ok && cur.length) { out.push(cur); cur = []; } } }
    for (let c = 0; c < ISLAND_W; c++) { let cur = []; for (let r = 0; r <= ISLAND_H; r++) { const ok = r < ISLAND_H && mats.includes(g[r][c].m); if (ok) cur.push(g[r][c].m); if (!ok && cur.length) { out.push(cur); cur = []; } } }
    return out;
  }
  const FLOOR_SIZES = [12, 16, 18, 20, 24];
  // every rectangle that fits on the island, as [rows, cols] with rows <= cols
  const rectWays = (n) => { const w = []; for (let a = 1; a * a <= n; a++) if (n % a === 0 && n / a <= ISLAND_W) w.push([a, n / a]); return w; };
  const ISLAND_QUESTS = {
    tower: { name: 'Lookout Tower', guide: 'zuri', open: 'C101', real: 'Builders count each floor they build.', make: (r) => ({ n: r.int(3, 5), m: 0 }) },
    row: { name: 'Wood and Stone Wall', guide: 'zuri', open: 'C102', real: 'Builders add up blocks. Then they know how many to buy.', make: (r) => ({ a: r.int(2, 5), b: r.int(2, 4) }) },
    field: { name: 'Crop Field', guide: 'pip', open: 'MU02', real: 'Farmers plant in rows to count a field. Rows times plants in each row!', make: (r) => { const a = r.int(2, 5), b = r.int(3, 6); return { rows: a, cols: b }; } },
    floor: { name: 'Town Hall Floor', guide: 'zuri', open: 'MS04', real: 'Builders choose the shape of a floor. Many shapes can have the same area.', make: (r) => ({ n: r.pick(FLOOR_SIZES) }) },
    pen: { name: 'Fenced Garden', guide: 'zuri', open: 'MS03', real: 'A fence goes around a garden. That length is the perimeter.', make: (r) => ({ a: r.int(2, 4), b: r.int(3, 5) }) },
    mirror: { name: 'Mirror Garden', guide: 'zuri', open: 'MU01', real: 'Artists and architects use symmetry: the same on both sides of a line.', make: () => ({}) },
    pattern: { name: 'Pattern Path', guide: 'pip', open: 'MU06', real: 'A pattern tells you what comes next.', make: (r) => ({ len: r.pick([6, 8]), far: r.pick([12, 16, 20]) }) }
  };
  const QUEST_ORDER = ['tower', 'row', 'field', 'floor', 'pen', 'mirror', 'pattern'];
  const questOpen = (skills, id) => { const s = skills[ISLAND_QUESTS[id].open]; return !!s && s.status !== 'locked'; };
  function islandQuest(id, r) { const Q = ISLAND_QUESTS[id]; const p = Q.make(r); if (id === 'tower') p.m = p.n + r.int(2, 4); return { id, p, goal: questGoal(id, p) }; }
  function questGoal(id, p) {
    if (id === 'tower') return 'Build a tower ' + p.n + ' blocks tall. Tap the same wood or stone tile ' + p.n + ' times.';
    if (id === 'row') return 'Build a straight wall in one line. Use ' + p.a + ' wood blocks and ' + p.b + ' stone blocks.';
    if (id === 'field') return 'Plant ' + p.rows + ' rows. Put ' + p.cols + ' plants in each row.';
    if (id === 'floor') return 'Make a rectangle floor of exactly ' + p.n + ' stone tiles. Any rectangle works.';
    if (id === 'pen') return 'Make a grass garden ' + p.a + ' tiles by ' + p.b + ' tiles. Put a fence tile next to every side of it.';
    if (id === 'mirror') return 'Plant flowers on both sides of the gold line. Make them match. Use at least 4 flowers.';
    return 'Make a path of ' + p.len + ' tiles in a line. Go wood, stone, wood, stone, and so on.';
  }
  // does the build meet the goal? { ok, clue, found } — clue is a kind next step, never a "wrong"
  function islandCheck(q, g) {
    const p = q.p, id = q.id;
    if (id === 'tower') {
      const hs = []; g.forEach((row) => row.forEach((t) => { if (t.m === 'wood' || t.m === 'stone') hs.push(t.h); }));
      if (hs.includes(p.n)) return { ok: true, found: { n: p.n } };
      const best = hs.length ? Math.max(...hs) : 0;
      return { ok: false, clue: best > p.n ? 'Your tallest tower is ' + best + ' blocks. Tap it with the eraser to take some off.' : best ? 'Your tallest tower is ' + best + ' blocks. Keep tapping the same tile.' : 'Pick wood or stone. Tap the same tile again and again.' };
    }
    if (id === 'row') {
      const rs = runs(g, ['wood', 'stone']);
      const hit = rs.find((x) => x.filter((m) => m === 'wood').length === p.a && x.filter((m) => m === 'stone').length === p.b);
      if (hit) return { ok: true, found: { a: p.a, b: p.b } };
      const big = rs.sort((x, y) => y.length - x.length)[0];
      return { ok: false, clue: big ? 'Your longest wall has ' + big.filter((m) => m === 'wood').length + ' wood and ' + big.filter((m) => m === 'stone').length + ' stone. Keep the blocks touching in one straight line.' : 'Make one straight line of wood and stone blocks.' };
    }
    if (id === 'field') {
      const cs = components(g, ['crop']);
      const hit = cs.find((x) => x.rect && ((x.rows === p.rows && x.cols === p.cols) || (x.rows === p.cols && x.cols === p.rows)));
      if (hit) return { ok: true, found: { rows: p.rows, cols: p.cols } };
      const big = cs.sort((x, y) => y.cells.length - x.cells.length)[0];
      return { ok: false, clue: big ? (big.rect ? 'Your field has ' + big.rows + ' rows of ' + big.cols + '. It needs ' + p.rows + ' rows of ' + p.cols + '.' : 'Fill every gap so your field is a full rectangle.') : 'Pick Crop, then plant your rows.' };
    }
    if (id === 'floor') {
      const cs = components(g, ['stone']).filter((x) => x.rect && x.cells.length === p.n);
      if (cs.length) { const x = cs[0], a = Math.min(x.rows, x.cols), b = Math.max(x.rows, x.cols); return { ok: true, found: { n: p.n, a, b } }; }
      const any = components(g, ['stone']).sort((x, y) => y.cells.length - x.cells.length)[0];
      return { ok: false, clue: any ? (any.rect ? 'Your floor has ' + any.cells.length + ' tiles. It needs ' + p.n + '.' : 'Fill every gap so your floor is a full rectangle.') : 'Pick Stone and make a rectangle.' };
    }
    if (id === 'pen') {
      const cs = components(g, ['grass']).filter((x) => x.rect && ((x.rows === p.a && x.cols === p.b) || (x.rows === p.b && x.cols === p.a)));
      for (const x of cs) {
        const sides = [];
        for (let c = x.c0; c <= x.c1; c++) sides.push([x.r0 - 1, c], [x.r1 + 1, c]);
        for (let r = x.r0; r <= x.r1; r++) sides.push([r, x.c0 - 1], [r, x.c1 + 1]);
        const missing = sides.filter(([y, z]) => y < 0 || z < 0 || y >= ISLAND_H || z >= ISLAND_W || g[y][z].m !== 'fence').length;
        if (!missing) return { ok: true, found: { a: p.a, b: p.b, fence: sides.length } };
        return { ok: false, clue: 'Your garden is ready. ' + missing + ' sides still need a fence tile. Leave room for the fence at the edge of the island.' };
      }
      return { ok: false, clue: 'First make a grass garden ' + p.a + ' tiles by ' + p.b + ' tiles.' };
    }
    if (id === 'mirror') {
      let n = 0, odd = 0;
      for (let r = 0; r < ISLAND_H; r++) for (let c = 0; c < ISLAND_W; c++) if (g[r][c].m === 'flower') { n++; if (g[r][ISLAND_W - 1 - c].m !== 'flower') odd++; }
      if (n >= 4 && !odd) return { ok: true, found: { n, pairs: n / 2 } };
      return { ok: false, clue: n < 4 ? 'Plant at least 4 flowers.' : odd + ' flowers have no partner on the other side of the line.' };
    }
    const rs = runs(g, ['wood', 'stone']);
    // the longest stretch where no two tiles next to each other are the same
    const best = Math.max(0, ...rs.map((x) => { let run = 1, top = 1; for (let i = 1; i < x.length; i++) { run = x[i] !== x[i - 1] ? run + 1 : 1; top = Math.max(top, run); } return top; }));
    if (best >= p.len) return { ok: true, found: { len: p.len } };
    return { ok: false, clue: 'Make a line of ' + p.len + ' tiles: wood, stone, wood, stone. No two the same side by side.' };
  }
  // one question about the child's own build (engine math, plain "how")
  function islandFollow(q, f) {
    const p = q.p, id = q.id, ask = (skill, prompt, answer, how) => ({ skill, prompt, answer: String(answer), how, predicted: {} });
    if (id === 'tower') return ask('C107', 'Your tower is ' + p.n + ' blocks tall. How many more blocks would make it ' + p.m + ' tall?', p.m - p.n, p.m + ' − ' + p.n + ' = ' + (p.m - p.n));
    if (id === 'row') return ask('C102', 'Your wall has ' + p.a + ' wood and ' + p.b + ' stone blocks. How many blocks long is it?', p.a + p.b, p.a + ' + ' + p.b + ' = ' + (p.a + p.b));
    if (id === 'field') return ask('MU02', 'Your field has ' + p.rows + ' rows. Each row has ' + p.cols + ' plants. How many plants did you grow?', p.rows * p.cols, p.rows + ' × ' + p.cols + ' = ' + p.rows * p.cols);
    if (id === 'floor') return ask('MS04', 'Your floor is ' + f.a + ' tiles by ' + f.b + ' tiles. What is its area in tiles?', f.a * f.b, f.a + ' × ' + f.b + ' = ' + f.a * f.b);
    if (id === 'pen') return ask('MS03', 'Each side of a grass tile is 1 meter. How many meters of fence go around your garden?', 2 * (p.a + p.b), p.a + ' + ' + p.b + ' + ' + p.a + ' + ' + p.b + ' = ' + 2 * (p.a + p.b));
    if (id === 'mirror') return ask('MU01', 'Your design has ' + f.n + ' flowers in matching pairs. How many pairs?', f.pairs, f.n + ' ÷ 2 = ' + f.pairs);
    return ask('MU06', 'Your path goes wood, stone, wood, stone. The path grows to ' + p.far + ' tiles. How many are wood?', p.far / 2, p.far + ' ÷ 2 = ' + p.far / 2);
  }
  // Maker badges (owner's decision 3, Nov 28): earned, never a rank. Computed from what is already kept.
  const MAKER_BADGES = [
    { id: 'explorer', name: 'Young Explorer', how: 'Finish 1 island challenge.', test: (I) => Object.keys(I.done || {}).length >= 1 },
    { id: 'creator', name: 'Young Creator', how: 'Finish 3 different island challenges.', test: (I) => Object.keys(I.done || {}).length >= 3 },
    { id: 'entrepreneur', name: 'Young Business Builder', how: 'Grow the Lemonade Company in the Build Lab.', test: (I, ch) => !!((ch.projects || {}).company || []).length },
    { id: 'innovator', name: 'Young Inventor', how: 'Find 2 different rectangles for the same floor.', test: (I) => Object.values(I.ways || {}).some((w) => w.length >= 2) },
    { id: 'builder', name: 'Future Builder', how: 'Finish all 7 island challenges.', test: (I) => QUEST_ORDER.every((q) => (I.done || {})[q]) }
  ];
  function project(id, r) { const b = PROJ_BUILD[id]; return b ? Object.assign({ id }, b(r)) : null; }
  function projectOpen(skills, id) { return PROJECTS[id].needs.every((s) => skills[s] && litStatus(skills[s])); }
  function adventure(id, r) {
    const b = ADV_BUILD[id];
    if (!b) return null;
    return Object.assign({ id }, b(r));
  }
  const lit = (st) => !!st && ['mastered', 'certified', 'placed'].includes(st.status);
  // the highest level open for this child, or 0 while the game is still closed
  function gameLevel(skills, game) {
    const lv = GAMES[game].levels;
    let n = 0;
    lv.forEach((ids, i) => { if (ids.some((id) => lit(skills[id]))) n = i + 1; });
    return n;
  }
  // Build the Bridge: the bridge must reach the far bank; the planks laid so far reach part of the way.
  // Which plank fills the gap? (missing part = whole − part)
  function bridgeRound(level, r) {
    const max = [20, 100, 1000][level - 1];
    let total, have;
    if (level === 1) { total = r.int(11, 20); have = r.int(3, total - 2); }
    else if (level === 2) { total = r.int(4, 10) * 10 + r.int(0, 9); have = r.int(12, total - 8); }
    else { total = r.int(3, 9) * 100 + r.int(0, 99); have = r.int(120, total - 40); }
    const gap = total - have;
    const wrong = new Set();
    [total + have, gap + 1, gap - 1, level > 1 ? gap + 10 : gap + 2, level > 1 ? gap - 10 : gap - 2].forEach((w) => { if (w > 0 && w !== gap && w <= max * 2) wrong.add(w); });
    const choices = [gap].concat([...wrong].slice(0, 2));
    for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
    return { game: 'bridge', level, total, have, answer: String(gap), choices: choices.map(String),
      prompt: 'The bridge must reach ' + total + '. The planks reach ' + have + '. Which plank fills the gap?',
      how: 'The gap is the whole take away the part. ' + total + ' − ' + have + ' = ' + gap + '.' };
  }
  // Pizza Shop: serve the order by tapping slices. Level 2 cuts the pizza into smaller slices (equivalent fractions);
  // level 3 serves two orders on one pizza (adding fractions with the same bottom number).
  function pizzaRound(level, r) {
    const d = r.pick([2, 3, 4, 6, 8]);
    if (level === 1) { const n = r.int(1, d - 1); return { game: 'pizza', level, slices: d, order: [[n, d]], answer: String(n), prompt: 'A customer wants ' + n + '/' + d + ' of a pizza. Tap the slices to serve it.', how: 'The pizza is cut into ' + d + ' equal slices. ' + n + '/' + d + ' means ' + n + ' of them.' }; }
    if (level === 2) {
      const dd = r.pick([2, 3, 4]), k = r.pick([2, 3, 4].filter((x) => dd * x <= 12)), n = r.int(1, dd - 1), slices = dd * k;
      return { game: 'pizza', level, slices, order: [[n, dd]], answer: String(n * k), prompt: 'A customer wants ' + n + '/' + dd + ' of a pizza. This pizza is cut into ' + slices + ' slices. Tap the slices to serve it.', how: 'Each ' + (dd === 2 ? 'half' : dd === 3 ? 'third' : 'quarter') + ' is ' + k + ' slices. ' + n + ' × ' + k + ' = ' + n * k + '.' };
    }
    const a = r.int(1, d - 2 > 0 ? d - 2 : 1), b = r.int(1, Math.max(1, d - 1 - a));
    if (a + b >= d) return pizzaRound(level, r);
    return { game: 'pizza', level, slices: d, order: [[a, d], [b, d]], answer: String(a + b), prompt: 'Two friends share one pizza. One wants ' + a + '/' + d + ' and one wants ' + b + '/' + d + '. Tap all the slices they get.', how: 'The slices are the same size, so count them. ' + a + ' + ' + b + ' = ' + (a + b) + '.' };
  }
  // Number Detective: find the hidden number. Level 1: patterns that add. Level 2: patterns that multiply, and number
  // sentences with a hidden number.
  function detectiveRound(level, r) {
    const kind = level === 1 ? 'add' : r.pick(['add', 'times', 'missing']);
    if (kind === 'missing') {
      const op = r.pick(['+', '×']);
      if (op === '+') { const a = r.int(5, 60), b = r.int(5, 39), first = r.next() < 0.5; return { game: 'detective', level, kind, answer: String(first ? a : b), clue: (first ? '?' : a) + ' + ' + (first ? b : '?') + ' = ' + (a + b), prompt: 'Find the hidden number.', how: 'Take away the part you know. ' + (a + b) + ' − ' + (first ? b : a) + ' = ' + (first ? a : b) + '.' }; }
      const a = r.int(2, 9), b = r.int(2, 9);
      return { game: 'detective', level, kind, answer: String(b), clue: a + ' × ? = ' + a * b, prompt: 'Find the hidden number.', how: 'How many groups of ' + a + ' make ' + a * b + '? ' + a + ' × ' + b + ' = ' + a * b + '.' };
    }
    let seq, rule, step;
    if (kind === 'add') { step = level === 1 ? r.pick([1, 2, 5, 10]) : r.int(3, 12); const s0 = r.int(1, level === 1 ? 20 : 40); seq = [0, 1, 2, 3, 4].map((i) => s0 + i * step); rule = 'add ' + step; }
    else { step = r.pick([2, 3]); const s0 = r.int(1, 4); seq = [0, 1, 2, 3, 4].map((i) => s0 * Math.pow(step, i)); rule = 'multiply by ' + step; }
    const hide = r.int(1, 4), ans = seq[hide];
    const shown = seq.map((x, i) => (i === hide ? '?' : String(x)));
    const prev = seq[hide - 1];
    return { game: 'detective', level, kind, answer: String(ans), seq: shown, rule, prompt: 'Find the hidden number in the pattern.',
      how: 'The rule is ' + rule + '. ' + prev + (kind === 'add' ? ' + ' : ' × ') + step + ' = ' + ans + '.' };
  }
  // a race: RACE_STOPS engine questions from the skills this child has lit for that racer (no "build" questions)
  function raceRounds(game, skills, r, n) {
    const pool = GAMES[game].levels[0].filter((id) => lit(skills[id]));
    if (!pool.length) return [];
    const out = [];
    for (let k = 0; out.length < (n || RACE_STOPS) && k < 200; k++) {
      const id = r.pick(pool), it = generate(id, r);
      if (it.format !== 'number' && it.format !== 'choice') continue;
      out.push({ game, skill: id, item: it, prompt: it.prompt, answer: String(it.answer), how: (it.steps || []).slice(-2).map((x) => (/[.?!]$/.test(x) ? x : x + '.')).join(' ') });
    }
    return out;
  }
  // Number Friends Challenge: each round comes from one open stage (the newest stage half the time): 1 the friend that makes
  // 10, 2 take away by thinking adding, 3 the missing friend within 20, 4 which way works for this sum (exactly one choice
  // fits), 5 use the times fact you know, 6 dividing as a friend of multiplying. No clock and no score.
  const FRIEND_WAYS = ['make-ten', 'doubles', 'near-doubles', 'count-on'];
  function friendsRound(level, r) {
    const stage = level === 1 || r.next() < 0.5 ? level : r.int(1, level), R = (o) => Object.assign({ game: 'friends', level, stage }, o);
    if (stage === 1) { const a = r.int(1, 9); return R({ clue: a + ' + ? = 10', answer: String(10 - a), prompt: 'Find the friend that makes 10.', how: a + ' + ' + (10 - a) + ' = 10.' }); }
    if (stage === 2) { const w = r.int(5, 10), p = r.int(1, w - 1); return R({ clue: w + ' − ' + p + ' = ?', answer: String(w - p), prompt: 'Think adding to take away.', how: p + ' + ' + (w - p) + ' = ' + w + ', so ' + w + ' − ' + p + ' = ' + (w - p) + '.' }); }
    if (stage === 3) { const w = r.int(11, 20), p = r.int(2, w - 2); return R({ clue: w + ' = ' + p + ' + ?', answer: String(w - p), prompt: 'Find the missing friend.', how: p + ' + ' + (w - p) + ' = ' + w + '.' }); }
    if (stage === 4) {
      for (let k = 0; k < 200; k++) {
        const a = r.int(2, 9), b = r.int(2, 9), fit = FRIEND_WAYS.filter((id) => WAYS[id].ok(a, b)), no = FRIEND_WAYS.filter((id) => !WAYS[id].ok(a, b));
        if (fit.length !== 1 || no.length < 2) continue;
        const pick = fit[0], wrong = [];
        while (wrong.length < 2) { const x = r.pick(no); if (!wrong.includes(x)) wrong.push(x); }
        const choices = [pick].concat(wrong).map((id) => WAYS[id].name);
        for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
        return R({ clue: a + ' + ' + b + ' = ?', answer: WAYS[pick].name, choices, prompt: 'Which way works for ' + a + ' + ' + b + '?', how: WAYS[pick].name + ' works here. ' + WAYS[pick].steps(a, b).join('. ') + '.' });
      }
    }
    if (stage === 5) {
      const x = r.int(2, 10);
      if (r.next() < 0.5) return R({ clue: '10 × ' + x + ' = ' + 10 * x + ', so 9 × ' + x + ' = ?', answer: String(9 * x), prompt: 'Use the fact you know.', how: '9 groups is 10 groups take away one group. ' + 10 * x + ' − ' + x + ' = ' + 9 * x + '.' });
      return R({ clue: '2 × ' + x + ' = ' + 2 * x + ', so 4 × ' + x + ' = ?', answer: String(4 * x), prompt: 'Use the fact you know.', how: 'Double it. ' + 2 * x + ' + ' + 2 * x + ' = ' + 4 * x + '.' });
    }
    const b = r.int(2, 10), q = r.int(2, 10), a = b * q;
    return R({ clue: a + ' ÷ ' + b + ' = ?', answer: String(q), prompt: 'Think: ' + b + ' times what makes ' + a + '?', how: b + ' × ' + q + ' = ' + a + ', so ' + a + ' ÷ ' + b + ' = ' + q + '.' });
  }
  function gameRound(game, level, r) { return game === 'bridge' ? bridgeRound(level, r) : game === 'pizza' ? pizzaRound(level, r) : game === 'friends' ? friendsRound(level, r) : detectiveRound(level, r); }

  // ---------- Lantern Line: number-line estimation warm-up ----------
  // Placing numbers on an empty number line trains the sense of how big numbers are, which strongly predicts later math.
  // The score is the percent absolute error (PAE): how far the tap was from the true spot, as a share of the whole line.
  function lineItem(grade, r) {
    const g = Number(grade) || 2;
    const pickRange = () => {
      if (g <= 1) return r.pick([[0, 20], [0, 100], [0, 100]]);
      if (g === 2) return r.pick([[0, 100], [0, 100], [0, 1000]]);
      if (g === 3) return r.pick([[0, 1000], [0, 1000], [0, 100], ['frac']]);
      if (g === 4) return r.pick([[0, 1000], [0, 10000], ['frac'], ['frac']]);
      return r.pick([[0, 10000], ['frac'], ['dec'], ['dec']]);
    };
    const rg = pickRange();
    if (rg[0] === 'frac') {
      const d = r.pick([2, 3, 4, 5, 8, 10]), n = r.int(1, d - 1);
      return { kind: 'line', lo: 0, hi: 1, target: n / d, label: n + '/' + d, hiLabel: '1' };
    }
    if (rg[0] === 'dec') {
      const t = r.int(1, 99);
      return { kind: 'line', lo: 0, hi: 1, target: t / 100, label: (t % 10 ? (t / 100).toFixed(2) : (t / 100).toFixed(1)), hiLabel: '1' };
    }
    const [lo, hi] = rg, span = hi - lo;
    let v; do { v = r.int(lo + Math.ceil(span * 0.03), hi - Math.ceil(span * 0.03)); } while (v % (span / 10) === 0 && r.next() < 0.8);
    return { kind: 'line', lo, hi, target: v, label: String(v), hiLabel: String(hi) };
  }
  const linePAE = (item, placed) => Math.abs(placed - item.target) / (item.hi - item.lo);

  // ---------- Bayesian knowledge tracing ----------
  const BKT = { L0: 0.10, T: 0.15, S: 0.10, G: { number: 0.05, build: 0.05, choice: 0.25, mistake: 0.05, stepfill: 0.05 } };
  function bktUpdate(pKnown, correct, format, hintLevel) {
    const G = BKT.G[format] ?? 0.1;
    const S = BKT.S;
    let post;
    if (correct) post = (pKnown * (1 - S)) / (pKnown * (1 - S) + (1 - pKnown) * G);
    else post = (pKnown * S) / (pKnown * S + (1 - pKnown) * (1 - G));
    // a level-1 nudge halves the evidence of a correct answer
    if (correct && hintLevel === 1) post = pKnown + (post - pKnown) * 0.5;
    return post + (1 - post) * BKT.T;
  }

  // ---------- mastery and scheduling ----------
  const DAY = 86400000;
  const CHECK_DAYS = [7, 30, 90];

  function newSkillState() {
    return { status: 'locked', p: BKT.L0, attempts: [], learned: false, masteredAt: null, checks: [], misconceptions: {}, certifiedAt: null };
  }

  // skill: the skill id; with it, mastery also needs the separate kinds of evidence (Tenbright 2.0 Phase 4)
  function masteryMet(st, skill) {
    if (skill && evidenceMissing(st, skill).length) return false;
    const indep = st.attempts.filter((a) => (a.hint === 0 || a.hint === 1) && (a.kind || 'plain') === 'plain');
    if (indep.length < 10) return false;
    const last = indep.slice(-10);
    const acc = last.filter((a) => a.correct).length / 10;
    const formats = new Set(indep.map((a) => a.format));
    return st.p >= 0.95 && acc >= 0.9 && formats.size >= 2;
  }

  function refreshUnlocks(skills) {
    SKILL_ORDER.forEach((id) => {
      const st = skills[id];
      if (st.status === 'locked') {
        const ok = SKILLS[id].prereqs.every((p) => ['mastered', 'certified', 'placed'].includes(skills[p].status));
        if (ok) st.status = 'learning';
      }
    });
  }

  function recordAttempt(skills, id, item, result, hintLevel, now) {
    const st = skills[id];
    const kind = item.kind || (item.format === 'mistake' ? 'mistake' : 'plain');
    st.attempts.push({ correct: result.correct, format: item.format, hint: hintLevel, mis: result.misconception, at: now, kind });
    explainOutcome(st, result.correct);
    if (st.attempts.length > 60) st.attempts.shift();
    if (hintLevel <= 1) st.p = bktUpdate(st.p, result.correct, item.format, hintLevel);
    if (result.misconception) {
      st.misconceptions[result.misconception] = (st.misconceptions[result.misconception] || 0) + 1;
    }
    if (result.correct && st.activeMis) {
      st.clearRun = (st.clearRun || 0) + 1;
      if (st.clearRun >= 3) { st.misconceptions[st.activeMis] = 0; st.activeMis = null; st.clearRun = 0; }
    }
    if (!result.correct) st.clearRun = 0;
    // a misconception is confirmed after two matches within the last five attempts
    if (result.misconception) {
      const recent = st.attempts.slice(-5).filter((a) => a.mis === result.misconception).length;
      if (recent >= 2) st.activeMis = result.misconception;
    }
    if (st.status === 'learning' && st.learned) st.status = 'practiced';
    if ((st.status === 'practiced' || st.status === 'learning') && st.learned && masteryMet(st, id)) {
      st.status = 'mastered';
      st.masteredAt = now;
      st.checks = CHECK_DAYS.map((d) => ({ day: d, due: now + d * DAY, done: false, passed: null, items: [] }));
      refreshUnlocks(skills);
    }
  }

  function dueCheck(st, now) {
    if (!['mastered', 'certified', 'placed'].includes(st.status)) return null;
    return st.checks.find((c) => !c.done && c.due <= now) || null;
  }

  // records one retention-check item; a check is 4 items, passed at >= 3 correct (75%, the closest to 80% on 4 items is 3 of 4)
  function recordCheckItem(skills, id, correct, now) {
    const st = skills[id];
    const c = dueCheck(st, now);
    if (!c) return null;
    c.items.push(correct);
    if (c.items.length >= 4) {
      c.done = true;
      const n = c.items.filter(Boolean).length;
      c.passed = n >= 3;
      if (!c.passed) {
        st.status = 'practiced';
        st.p = Math.min(st.p, 0.6);
        st.checks = [];
      } else if (c.day === 30) {
        st.status = 'certified';
        st.certifiedAt = now;
      }
    }
    return c;
  }

  // next activity rule from the Phase 2 mastery spec
  // ---------- grade levels ----------
  // Each skill's grade comes from its Common Core code (2.NBT... is grade 2). Grade never locks a skill:
  // a grade focus only changes which open skill comes first.
  const GRADE_LEVELS = [1, 2, 3, 4, 5];
  const SCHOOL_GRADES = ['1', '2', '3', '4', '5', 'other'];
  const gradeOf = (id) => parseInt(SKILLS[id].ccss, 10);
  function defaultFocus(schoolGrade) {
    const g = parseInt(schoolGrade, 10);
    return g >= 1 && g <= 5 ? g : 'all';
  }
  function gradeProgress(skills) {
    return GRADE_LEVELS.map((g) => {
      const ids = SKILL_ORDER.filter((id) => gradeOf(id) === g);
      return { grade: g, total: ids.length, lit: ids.filter((id) => ['mastered', 'certified', 'placed'].includes(skills[id].status)).length, open: ids.filter((id) => skills[id].status !== 'locked').length };
    });
  }

  function nextActivity(skills, now, focus) {
    for (const id of SKILL_ORDER) if (skills[id].activeMis) return { kind: 'remediate', skill: id, reason: 'A clue keeps coming up in this skill, so we practice it with the model.' };
    for (const id of SKILL_ORDER) if (dueCheck(skills[id], now)) return { kind: 'check', skill: id, reason: 'A lantern dimmed, so it is time to recheck this skill.' };
    const g = GRADE_LEVELS.includes(Number(focus)) ? Number(focus) : null;
    const active = SKILL_ORDER.filter((id) => ['learning', 'practiced'].includes(skills[id].status));
    if (active.length) {
      let pool = active, note = '';
      if (g) {
        const onGrade = active.filter((id) => gradeOf(id) === g);
        if (onGrade.length) { pool = onGrade; note = ' (Grade ' + g + ' focus)'; }
        else {
          // nothing open in the chosen grade yet: work on the earlier skills that unlock it
          const need = new Set();
          SKILL_ORDER.filter((id) => gradeOf(id) === g && skills[id].status === 'locked').forEach((id) => ancestors(id).forEach((a) => need.add(a)));
          const bridge = active.filter((id) => need.has(id));
          if (bridge.length) { pool = bridge; note = ' It opens the Grade ' + g + ' skills.'; }
          else note = ' Every Grade ' + g + ' skill is lit, so Pip moves on.';
        }
      }
      pool = pool.slice().sort((x, y) => skills[x].p - skills[y].p);
      const id = pool[0];
      return { kind: skills[id].learned ? 'practice' : 'learn', skill: id, reason: (skills[id].learned ? 'This skill needs practice the most right now.' : 'All of its earlier skills are mastered, so it is ready to learn.') + note };
    }
    const lit = SKILL_ORDER.filter((id) => ['mastered', 'certified', 'placed'].includes(skills[id].status));
    const litOnGrade = g ? lit.filter((id) => gradeOf(id) === g) : [];
    return { kind: 'review', skill: litOnGrade[0] || lit[0] || 'PV03', reason: 'Every skill shown here is mastered, so we mix in some review.' };
  }

  function newLearner(nickname, birthYear, startHint, schoolGrade) {
    const skills = {};
    SKILL_ORDER.forEach((id) => { skills[id] = newSkillState(); });
    refreshUnlocks(skills);
    const grade = SCHOOL_GRADES.includes(String(schoolGrade)) ? String(schoolGrade) : null;
    return { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), nickname, birthYear, grade, focus: grade ? defaultFocus(grade) : 'all', skills, placementDone: false, sessions: [], created: Date.now() };
  }

  // ---------- placement (Phase 2, section 5) ----------
  const PLACEMENT_ANCHORS = ['PV04', 'PV10', 'AS05', 'AS07', 'AS12', 'AS15', 'MU03', 'MU12'];
  const PLACEMENT_MAX_ITEMS = 31; // 29 until Dec 1, 2026: the data spot check adds 2, so no core check is lost
  function ancestors(id, acc) {
    acc = acc || new Set();
    SKILLS[id].prereqs.forEach((p) => { if (!acc.has(p)) { acc.add(p); ancestors(p, acc); } });
    return acc;
  }
  // anchors for the added grades; the walk starts near the child's school grade and drops down if the first anchor is missed
  const ANCHORS_G1 = ['C107', 'C111'];
  const ANCHORS_G4 = ['F404', 'F406', 'F413'];
  const ANCHORS_G5 = ['F508', 'F511', 'F506'];
  // story anchors (Tenbright 2.0 Discovery Adventure): every walk also checks one or two word problems
  const STORY_ANCHORS = ['C114', 'WP02', 'WP04', 'F411', 'WP05'];
  function placementPlan(schoolGrade) {
    const g = parseInt(schoolGrade, 10);
    if (g === 1) return { queue: ANCHORS_G1.concat(['C114', 'PV04', 'PV10', 'AS05', 'AS07']), fallback: [] };
    if (g === 4) return { queue: ['AS12', 'MU12'].concat(ANCHORS_G4.slice(0, 2), ['F411'], ANCHORS_G4.slice(2), ['F418'], ANCHORS_G5.slice(0, 1)), fallback: ['PV04', 'PV10', 'AS05', 'AS07', 'MU03'] };
    if (g === 5) return { queue: ['AS15', 'MU12', 'WP05', 'F406', 'F413', 'F418'].concat(ANCHORS_G5), fallback: ['PV04', 'AS05', 'AS07', 'AS12', 'MU03'] };
    return { queue: ['PV04', 'PV10', 'AS05', 'WP02', 'AS07', 'AS12', 'AS15', 'MU03', 'MU12', 'WP04'].concat(ANCHORS_G4, ANCHORS_G5), fallback: ANCHORS_G1 };
  }
  // Phase 7 strands in the walk: one money or time check and one measuring or shapes check, matched to the school grade.
  // They wait at the end of the queue and move to the front once the questions left are just enough to ask them.
  const STRAND_REGIONS = ['market', 'clock', 'workshop', 'shapes'];
  // the third check (owner's consent, Dec 1, 2026) is data and graphs, matched to the school grade
  const STRAND_ANCHORS = { 1: ['TM01', 'GE01', 'DA01'], 2: ['MY02', 'MS01', 'DA02'], 3: ['TM03', 'MS04', 'DA03'], 4: ['MY04', 'GE02', 'DA05'], 5: ['GE03', 'TM04', 'DA06'] };
  const isStrandAnchor = (id) => STRAND_REGIONS.includes(SKILLS[id].region);
  function strandAnchors(schoolGrade) { return (STRAND_ANCHORS[parseInt(schoolGrade, 10)] || STRAND_ANCHORS[2]).slice(); }
  // a strand check is a 2-question spot check: 2 of 2 counts as known; anything less means the child practices that
  // strand on the map, which is the safe side to err on. It costs exactly 2 questions and brings no follow-up.
  const STRAND_COST = 2;
  function strandsForward(ps) {
    const left = ps.queue.filter(isStrandAnchor);
    if (!left.length) return;
    // a child who has not passed any check yet is not asked the strands: their skills open later on the map
    if (!ps.passed.length && ps.current && isStrandAnchor(ps.current)) { ps.queue = ps.queue.filter((a) => !isStrandAnchor(a)); ps.current = ps.queue[0] || null; return; }
    // this is looked at between checks, so leave room for the core check that would come next: up to 4 questions and
    // a follow-up
    if (PLACEMENT_MAX_ITEMS - ps.items - 5 < STRAND_COST * left.length && !isStrandAnchor(ps.queue[0])) {
      ps.queue = left.concat(ps.queue.filter((a) => !isStrandAnchor(a)));
      ps.current = ps.queue[0];
      strandsForward(ps);
    }
  }
  // gentle: the parent said the child does not enjoy math yet or feels worried, so the walk opens with an easier check
  function newPlacement(schoolGrade, opts) {
    const plan = placementPlan(schoolGrade);
    const queue = plan.queue.slice().concat(strandAnchors(schoolGrade)), fallback = plan.fallback.slice();
    if (opts && opts.gentle && fallback.length) queue.unshift(fallback.shift());
    return { queue, fallback, current: queue[0], answers: [], passed: [], failed: [], items: 0, done: false, ev: {}, probe: null, probes: [], decided: 0, restedAt: 0, grade: schoolGrade || null };
  }
  // A follow-up question after a miss, to tell what kind of difficulty it is (Discovery Adventure):
  //  reading: a story was missed, so the same kind of math is asked without a story;
  //  foundation: a check was not passed, so one question from the skill underneath shows where to start.
  const READING_PROBE = { C114: 'C102', WP02: 'AS05', WP04: 'MU16', WP05: 'AS05', F411: 'MU16' };
  // a near miss: one away, ten away, a hundred away, or two digits swapped
  function isSlip(answer, response) {
    const a = Number(answer), r = Number(response);
    if (!Number.isFinite(a) || !Number.isFinite(r) || a === r) return false;
    const d = Math.abs(a - r);
    if (d === 1 || d === 10 || d === 100) return true;
    const sa = String(answer), sr = String(response);
    return sa.length === sr.length && sa.length > 1 && sa.split('').sort().join('') === sr.split('').sort().join('');
  }
  function evFor(ps, id) { ps.ev = ps.ev || {}; return (ps.ev[id] = ps.ev[id] || { n: 0, right: 0, formats: [], slips: 0, patterns: {}, probe: null }); }
  // rule: 3 of 3 passes; 0 or 1 of 3 fails; 2 of 3 gets one more item that decides; 0 of 2 stops early
  // info (optional): { format, response, answer, misconception, op } from the item just answered
  function placementRecord(ps, correct, info) {
    info = info || {};
    const anchor = ps.current, ev = evFor(ps, anchor);
    ev.n++; if (correct) ev.right++;
    if (info.format && !ev.formats.includes(info.format)) ev.formats.push(info.format);
    if (!correct && info.misconception) ev.patterns[info.misconception] = (ev.patterns[info.misconception] || 0) + 1;
    if (!correct && !info.misconception && isSlip(info.answer, info.response)) ev.slips++;
    ps.answers.push(!!correct); ps.items++;
    const n = ps.answers.length, right = ps.answers.filter(Boolean).length;
    let verdict = null;
    if (isStrandAnchor(anchor)) { if (n === 2) verdict = right === 2 ? 'pass' : 'fail'; }
    else if (n === 2 && right === 0) verdict = 'fail';
    else if (n === 3 && right === 3) verdict = 'pass';
    else if (n === 3 && right <= 1) verdict = 'fail';
    else if (n === 4) verdict = ps.answers[3] ? 'pass' : 'fail';
    if (verdict) {
      (verdict === 'pass' ? ps.passed : ps.failed).push(ps.current);
      ps.queue.shift();
      // missed the very first anchor: step down a grade before going on
      if (verdict === 'fail' && ps.passed.length === 0 && ps.failed.length === 1 && ps.fallback && ps.fallback.length) {
        ps.queue = ps.fallback.filter((a) => !ps.queue.includes(a) && a !== ps.current).concat(ps.queue);
        ps.fallback = [];
      }
      // skip anchors that depend on a failed one
      if (verdict === 'fail') ps.queue = ps.queue.filter((a) => !ancestors(a).has(ps.current));
      ps.current = ps.queue[0] || null;
      ps.answers = [];
      ps.decided = (ps.decided || 0) + 1;
      strandsForward(ps);
    }
    // follow-up question (counts toward the 29-question limit, never toward pass or fail)
    if (ps.ev && !ps.probe && ps.items < PLACEMENT_MAX_ITEMS - 1 && !isStrandAnchor(anchor)) {
      const nothingKnown = !Object.keys(ev.patterns).length;
      if (!correct && STORY_ANCHORS.includes(anchor) && !ev.probe && nothingKnown) {
        const skill = anchor === 'C114' && info.op === '−' ? 'C103' : READING_PROBE[anchor];
        if (skill) { ev.probe = { kind: 'reading', skill, correct: null }; ps.probe = { anchor, kind: 'reading', skill }; }
      } else if (verdict === 'fail' && !ev.probe && nothingKnown && ev.slips < ev.n - ev.right) {
        const known = new Set(ps.passed.concat(ps.failed, ps.queue, ps.fallback || []));
        const skill = SKILLS[anchor].prereqs.find((p) => !known.has(p));
        if (skill) { ev.probe = { kind: 'foundation', skill, correct: null }; ps.probe = { anchor, kind: 'foundation', skill }; }
      }
    }
    if (!ps.current || ps.items >= PLACEMENT_MAX_ITEMS) ps.done = true;
    if (ps.done) ps.probe = null;
    return verdict;
  }
  // what the walk asks next: a pending follow-up first, then the current check
  function placementNext(ps) {
    if (ps.done) return null;
    if (ps.probe) return { skill: ps.probe.skill, probe: ps.probe.kind };
    return { skill: ps.current, probe: null };
  }
  function placementProbeRecord(ps, correct) {
    const p = ps.probe; if (!p) return;
    ps.items++;
    const ev = evFor(ps, p.anchor);
    ev.probe = { kind: p.kind, skill: p.skill, correct: !!correct };
    ps.probes = (ps.probes || []).concat([{ anchor: p.anchor, kind: p.kind, skill: p.skill, correct: !!correct }]);
    ps.probe = null;
    if (ps.items >= PLACEMENT_MAX_ITEMS) ps.done = true;
  }
  // a rest stop after every 3 decided checks; the child can keep going or take a break and come back
  const REST_EVERY = 3;
  function placementRestDue(ps) {
    return !ps.done && !ps.probe && ps.decided > 0 && ps.decided % REST_EVERY === 0 && ps.restedAt !== ps.decided;
  }
  function placementRested(ps) { ps.restedAt = ps.decided; }
  function placementStage(ps) { return Math.floor((ps.decided || 0) / REST_EVERY) + 1; }
  // what the walk found, for the parent report: facts only, no levels or labels
  function discoverySummary(ps) {
    const ev = ps.ev || {};
    const notes = [];
    Object.keys(ev).forEach((id) => {
      const e = ev[id], passed = ps.passed.includes(id);
      const pat = Object.keys(e.patterns).sort((a, b) => e.patterns[b] - e.patterns[a])[0];
      if (pat) notes.push({ skill: id, kind: 'pattern', misconception: pat });
      else if (e.probe && e.probe.kind === 'reading' && e.probe.correct === true) notes.push({ skill: id, kind: 'reading', probeSkill: e.probe.skill });
      else if (e.probe && e.probe.kind === 'foundation') notes.push({ skill: id, kind: e.probe.correct ? 'newStep' : 'foundation', probeSkill: e.probe.skill });
      else if (passed && e.slips) notes.push({ skill: id, kind: 'slip' });
    });
    return { strong: ps.passed.slice(), building: ps.failed.slice(), notes, items: ps.items, grade: ps.grade || null };
  }

  // ---------- understanding states (Tenbright 2.0) ----------
  // One state per skill, from all the evidence so far. Shown to parents in plain words, never to the child.
  //  understands · partly · withHelp (right mostly with big hints or Work it with Pip) · cantExplainYet (right, but
  //  "Why did that work?" mostly missed) · notYet · needsCheck (too little evidence) · notStarted
  const UNDERSTANDING = ['understands', 'partly', 'withHelp', 'cantExplainYet', 'notYet', 'needsCheck', 'notStarted'];
  function understanding(st) {
    const a = st.attempts || [];
    if (!a.length) {
      if (['placed', 'mastered', 'certified'].includes(st.status)) return 'understands';
      return st.status === 'locked' ? 'notStarted' : 'needsCheck';
    }
    const indep = a.filter((x) => x.hint <= 1).slice(-10), helped = a.filter((x) => x.hint >= 2).slice(-10);
    const acc = (xs) => (xs.length ? xs.filter((x) => x.correct).length / xs.length : null);
    const ia = acc(indep), ha = acc(helped);
    const why = st.why;
    if (indep.length >= 3 && ia >= 0.9) return why && why.total >= 2 && why.right / why.total < 0.5 ? 'cantExplainYet' : 'understands';
    if (indep.length < 3) {
      if (['placed', 'mastered', 'certified'].includes(st.status)) return 'understands';
      if (helped.length >= 3 && ha >= 0.7) return 'withHelp';
      return 'needsCheck';
    }
    if (ia >= 0.5) return 'partly';
    if (helped.length >= 3 && ha >= 0.7) return 'withHelp';
    return 'notYet';
  }
  function recordWhy(skills, id, right) {
    const st = skills[id]; if (!st) return;
    st.why = st.why || { right: 0, total: 0 };
    st.why.total++; if (right) st.why.right++;
  }
  function applyPlacement(learner, passedAnchors, now) {
    passedAnchors.forEach((id) => {
      // a strand check (money, time, measuring, shapes) vouches only for the skills of its own strand
      // a data check (DA) vouches only for data skills, not for the measuring skills of the same region
      const strandOf = (x) => (/^DA\d/.test(x) ? 'data' : SKILLS[x].region);
      const under = [...ancestors(id)].filter((a) => !isStrandAnchor(id) || strandOf(a) === strandOf(id));
      [id, ...under].forEach((s) => {
        const st = learner.skills[s];
        st.status = 'placed';
        st.learned = true;
        st.p = Math.max(st.p, 0.9);
        st.masteredAt = now;
        st.checks = [{ day: 7, due: now + 7 * DAY, done: false, passed: null, items: [] }];
      });
    });
    refreshUnlocks(learner.skills);
    learner.placementDone = true;
  }
  function migrateLearner(L) {
    SKILL_ORDER.forEach((id) => { if (!L.skills[id]) L.skills[id] = newSkillState(); });
    // skills added under a later map that sit underneath something already strong count as already strong
    SKILL_ORDER.forEach((id) => {
      if (!['mastered', 'certified', 'placed'].includes(L.skills[id].status)) return;
      ancestors(id).forEach((a) => { const st = L.skills[a]; if (st.status === 'locked' || (st.status === 'learning' && !st.learned && !st.attempts.length)) { st.status = 'placed'; st.learned = true; st.p = Math.max(st.p, 0.9); } });
    });
    // a skill unlocked under an older map but whose new prerequisites are not met stays open, so progress is never taken away
    refreshUnlocks(L.skills);
    if (L.grade === undefined) L.grade = null;
    if (L.focus === undefined) L.focus = 'all';
    return L;
  }

  GAMES.race.levels = [SKILL_ORDER.filter((id) => !isZuriSkill(id))];
  GAMES.zrace.levels = [SKILL_ORDER.filter(isZuriSkill)];
  const api = { evalExpr, SL_DRAW, drawFacts, drawClue, MIS_GRADE, SHAPE_ACTS, SHAPE_ACT_ORDER, SL_ROUNDS, SL_CLUES, SL_SORTS, SL_BUILD, SL_MISFIT, SL_SOLIDS, slOpen, slRounds, slDetective, slSort, slMatch, slMissing, slReal, slBuilder, slWhy, slSolidFacts, samePiece, PATH_SIZE, PATH_MAX_N, PATH_KINDS, pathPuzzle, pathRun, pathCheck, makeRng, digits, MISCONCEPTIONS, SKILLS, SKILL_ORDER, generate, check, bktUpdate, BKT, masteryMet, recordAttempt, recordCheckItem, dueCheck, nextActivity, newLearner, refreshUnlocks, PLACEMENT_ANCHORS, PLACEMENT_MAX_ITEMS, STRAND_ANCHORS, strandAnchors, placementPlan, newPlacement, placementRecord, applyPlacement, STORY_ANCHORS, READING_PROBE, isSlip, placementNext, placementProbeRecord, placementRestDue, placementRested, placementStage, discoverySummary, UNDERSTANDING, understanding, recordWhy, migrateLearner, GAMES, GAME_ROUNDS, gameLevel, gameRound, RACE_STOPS, raceRounds, ADVENTURES, adventureOpen, adventure, adventureExplainer, PROJECTS, project, projectOpen, GROWTH_STARTS, GROWTH_TENTHS, GROWTH_MODES, growthSim, growthQuiz, LOAN_AMOUNTS, LOAN_TENTHS, LOAN_PAYS, loanPay, loanSim, loanQuiz, ISLAND_W, ISLAND_H, ISLAND_MAX_H, ISLAND_MATS, ISLAND_QUESTS, QUEST_ORDER, FLOOR_SIZES, rectWays, matOpen, questOpen, islandNew, islandEncode, islandDecode, islandPlace, islandRemove, islandQuest, questGoal, islandCheck, islandFollow, MAKER_BADGES, makeTransfer, makeStepFill, useIt, USE_REAL, canOffer, evidence, evidenceMissing, EXPLAIN_KINDS, explainPick, explainShown, explainOutcome, explainBest, stepResult, ancestors, numberName, DAY, CHECK_DAYS, GRADE_LEVELS, SCHOOL_GRADES, gradeOf, defaultFocus, gradeProgress, makeMistake, PIP_DID, lineItem, linePAE, WAYS, WAYS_PILOT, SKILL_WAY, ways, sentenceTrue, makeTeach, teachCheck, makeNames, namesCheck, WB_LEVELS, worksheetPlan, workbookLevel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TBEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
