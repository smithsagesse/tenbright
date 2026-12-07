// The Tenbright narration engine (src/speech.js): every math reading rule, the clip plan and the lexicon.
// Standard: docs/narration-standard.md. Run: node test/speech.test.js
const assert = require('assert');
const S = require('../src/speech.js');
let n = 0;
const said = (t) => S.sentences(t).join(' ');
const eq = (input, want) => { n++; assert.strictEqual(said(input), want, input); };
// what a child hears when the sentence plays from clips: every clip's words, in order
const heard = (t) => S.sentences(t).map((s) => (S.segment(s) || []).map((p) => p.text).join(' ')).join(' ').replace(/[.!]/g, '').replace(/\s+/g, ' ').trim();
const hears = (input, want) => { n++; assert.strictEqual(heard(input), want, input); };

// operators and equations (unchanged rules)
eq('38 + 27 = ?', '38 plus 27 equals what?');
eq('So 8 + 8 = ?. Try it.', 'So 8 plus 8 equals what? Try it.');
eq('9 − 4 = 5', '9 minus 4 equals 5');
eq('6 × 7 = 42', '6 times 7 equals 42');
eq('42 ÷ 6 = 7', '42 divided by 6 equals 7');
eq('17 R 2', '17 remainder 2');
// fractions, mixed numbers, ordinals
eq('3/4 of the pizza', '3 fourths of the pizza');
eq('1/2', '1 half');
eq('?/4 inch', 'how many fourths inch');
eq('1 1/5 = ?/5', '1 and 1 fifth equals how many fifths');
eq('2 3/4 inches', '2 and 3 fourths inches');
eq('Use 20ths: 4/5 = 16/20.', 'Use twentieths: 4 fifths equals 16 twentieths.');
eq('the 3rd row', 'the third row');
// counting by a number
eq('Count by 10s.', 'Count by tens.');
eq('Count by 6s and 5s.', 'Count by sixes and fives.');
eq('Count by 20s and 100s.', 'Count by twenties and hundreds.');
eq('How many 0.2s fit in 1?', 'How many groups of 0.2 fit in 1?');
// money and time
eq('It costs $4.50.', 'It costs 4 dollars and 50 cents.');
eq('$1 of it is interest.', '1 dollar of it is interest.');
eq('$0.75 left', '75 cents left');
eq('$1,207.70 in all', '1,207 dollars and 70 cents in all');
eq('$1.05', '1 dollar and 5 cents');
eq('A juice costs 25¢.', 'A juice costs 25 cents.');
eq('1¢', '1 cent');
eq('$? in all', 'how many dollars in all');
eq('It starts at 4:00.', "It starts at 4 o'clock.");
eq('It starts at 4:05.', 'It starts at 4 oh 5.');
eq('It ends at 1:40.', 'It ends at 1 40.');
// grouping keeps its meaning
eq('(2 + 9) × 3 = ?', 'the sum of 2 and 9, then times 3 equals what?');
eq('4 × (2 + 3) = 20', '4 times the sum of 2 and 3 equals 20');
eq('10 − (2 + 3) = ?', '10 minus the sum of 2 and 3 equals what?');
eq('(8 − 3) × 2', 'the result of 8 minus 3, then times 2');
// a missing number anywhere
eq('8 + 5 = 9 + ?', '8 plus 5 equals 9 plus what');
eq('4 × 5 = 20, so ? = 5.', '4 times 5 equals 20, so the missing number equals 5.');
eq('Count by 5s: 110, 115, 120, ?', 'Count by fives: 110, 115, 120, what comes next?');
// comparison signs
eq('0.4 < 0.5', '0.4 is less than 0.5');
eq('7 > 3', '7 is greater than 3');
eq('The answer is <.', 'The answer is the less-than sign.');
eq('The answer is >.', 'The answer is the greater-than sign.');
eq('5 ≤ 6', '5 is less than or equal to 6');
// degrees, percent, units, negatives, powers
eq('A right angle is 90°.', 'A right angle is 90 degrees.');
eq('Turn 1°.', 'Turn 1 degree.');
eq('25% of them', '25 percent of them');
eq('It is 12 cm long.', 'It is 12 centimeters long.');
eq('It is 1 ft long.', 'It is 1 foot long.');
eq('It is 3 kg.', 'It is 3 kilograms.');
eq('-3 is less than 2', 'negative 3 is less than 2');
eq('10³ = 1,000', '10 cubed equals 1,000');
eq('10^4', '10 to the fourth power');
// subtraction is never read as a negative
eq('12 - 5 = 7', '12 minus 5 equals 7');

// what is heard from clips: no symbol is lost, no stray letters
hears('$10 of it is interest.', 'ten dollars of it is interest');
hears('A juice costs 25¢.', 'A juice costs twenty-five cents');
hears('It starts at 4:00.', "It starts at four o'clock");
hears('Count by 10s along the pictures.', 'Count by tens along the pictures');
hears('Use 20ths.', 'Use twentieths');
hears('The answer is 1000000.', 'The answer is one million');
hears('1,234,567', 'one million two hundred thirty-four thousand five hundred sixty-seven');
hears('3.05', 'three point zero five');
for (const t of ['$10 of it', '25¢', '(2 + 9) × 3 = ?', 'The answer is <.', 'Count by 5s: 110, 115, 120, ?', '90°']) {
  n++; assert.ok(!/[$¢()<>?°%]|\bths\b|\bs\b/.test(heard(t).replace(/\?$/, '')), 'a symbol or fragment is lost or read as a letter: ' + t + ' -> ' + heard(t));
}
// the plan finds clips through the same keys
// a comma becomes a pause between clips (lists of numbers, a group in parentheses)
n++; assert.deepStrictEqual(S.plan('Count by 5s: 110, 115, 120.', (k) => !k.startsWith('S:')), [['P:count by fives', S.PAUSE, 'N:one hundred', 'N:ten', S.PAUSE, 'N:one hundred', 'N:fifteen', S.PAUSE, 'N:one hundred', 'N:twenty']]);
n++; assert.deepStrictEqual(S.plan('(2 + 9) × 3 = ?', (k) => !k.startsWith('S:')), [['P:the sum of', 'N:two', 'P:and', 'N:nine', S.PAUSE, 'P:then times', 'N:three', 'P:equals what']]);
const keys = new Set(['P:it costs', 'N:four', 'P:dollars and', 'N:fifty', 'P:cents']);
n++; assert.deepStrictEqual(S.plan('It costs $4.50.', (k) => keys.has(k)), [['P:it costs', 'N:four', 'P:dollars and', 'N:fifty', 'P:cents']]);

// lexicon: device respellings apply only where meant
n++; assert.strictEqual(S.deviceText('Zuri draws a decagon.'), 'Zoori draws a decka gon.');
n++; assert.strictEqual(S.deviceText('Two decagons.'), 'Two decka gons.');
n++; assert.strictEqual(S.deviceText('Fractions live on the number line.'), 'Fractions liv on the number line.');
n++; assert.strictEqual(S.deviceText('A live show.'), 'A live show.');
for (const e of S.LEXICON) { n++; assert.ok(e.ipa && e.say && e.match && e.why, 'lexicon entry incomplete: ' + e.word); }

// the same meaning-keeping rules in the five other languages (device voice; wording pending native-speaker review)
const I = require('../src/i18n.js');
const L = (l, t, want) => { n++; assert.strictEqual(I.speakableL(l, t), want, l + ': ' + t); };
L('es', '2 3/4', '2 y 3 cuartos');
L('es', '(2 + 9) × 3 = ?', 'la suma de 2 y 9, luego por 3 es igual a ¿cuánto?');
L('es', '8 + 5 = 9 + ?', '8 más 5 es igual a 9 más cuánto');
L('es', 'Kai paga $3.00 y $1.05.', 'Kai paga 3 dólares y 1 dólar con 5 centavos.');
L('es', 'Empieza a las 4:20.', 'Empieza a las 4 y 20.');
L('fr', 'Kai paie 3,00 $ pour 1,05 $.', 'Kai paie 3 dollars pour 1 dollar et 5 cents.');
L('fr', 'Combien de degrés mesure l’autre angle ?', 'Combien de degrés mesure l’autre angle ?');
L('fr', '10 − (2 + 3) = ?', '10 moins la somme de 2 et 3 égale combien ?');
L('ht', 'Li fini a 6:30.', 'Li fini a 6 è 30.');
L('zh', '2 3/4', '2又4分之3');
L('zh', '凱付了3.05元。', '凱付了3元5分。');
L('zh', '游泳課4:20開始', '游泳課4點20分開始');
L('ar', 'الجواب <.', 'الجواب إشارة أصغر من.');
L('ar', '3.05 دولار', '3 دولار و5 سنت');
L('ar', '90°', '90 درجة');
// a comparison sign between two numbers is said as the comparison, not named as a sign (Dec 5, 2026: "25 > 19" was read
// "25 the greater-than sign 19" in all five languages)
L('es', '25 > 19', '25 es mayor que 19');
L('fr', '3/4 < 4/5', '3 quarts est plus petit que 4 cinquièmes');
L('ht', '25 > 19', '25 pi gran pase 19');
L('ht', '3/4 < 4/5', '3 ka pi piti pase 4 senkyèm');
L('zh', '25 > 19', '25大於19');
L('ar', '25 > 19', '25 أكبر من 19');
// recorded narration in other languages: spelled-out numbers become number clips, numbers split into reusable pieces
{
  const I = require('../src/i18n.js'), eq = (a, b, m) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { console.error('FAIL', m, JSON.stringify(a), '!=', JSON.stringify(b)); process.exit(1); } };
  eq(I.segmentL('ht', 'Tape nonb lan: twa san swasantuit.').map((p) => p.key), ['P:tape nonb lan', 'N:twa san swasantuit'], 'ht spelled-out number');
  eq(I.segmentL('es', 'Escribe el número: trescientos sesenta y ocho.').map((p) => p.key), ['P:escribe el número', 'N:trescientos sesenta y ocho'], 'es spelled-out number');
  eq(I.segmentL('ht', 'Mwen se yon èd.').map((p) => p.key), ['P:mwen se yon èd'], 'ht: an ordinary word stays in its phrase');
  eq(I.numberChunksL('zh', '34567'), ['三萬', '四千', '五百六十七'], 'zh wan');
  eq(I.numberChunksL('zh', '1034'), ['一千', '零', '三十四'], 'zh zero');
  eq(I.numberChunksL('es', '21000'), ['veintiún mil'], 'es thousands');
  eq(I.numberChunksL('es', '1250000'), ['un millón', 'doscientos cincuenta mil'], 'es millions');
  eq(I.numberChunksL('fr', '3,5'), ['trois', 'virgule', 'cinq'], 'fr decimal comma');
  eq(I.numberChunksL('ht', '1,234'), ['mil', 'de san trannkat'], 'ht thousands');
  // a child's spoken answer in words reads back as the same number, every number 0-999 in every language (Dec 5, 2026:
  // Kreyòl "katòz" lost its ò, so 714 was heard as 704; French "quatre cent vingt" was heard as 476)
  for (const l of ['es', 'fr', 'ht', 'zh', 'ar', 'ko']) for (let k = 0; k < 1000; k++) eq(String(I.wordsNumber(l, I.numberWords(l, k))), String(k), l + ' says ' + k);
  // Korean (Dec 6, 2026): particles follow the sound before them (받침), after numbers, names and things alike
  global.TBi18n = I; require('../src/i18n/ko.js');
  const ko = (en) => I.t(en, 'ko');
  eq(ko('So 30 is odd.'), '그러니까 30은 홀수예요.', 'ko 30은'); eq(ko('So 32 is even.'), '그러니까 32는 짝수예요.', 'ko 32는');
  eq(ko('It is 6.'), '6이에요.', 'ko 6이에요'); eq(ko('It is 5.'), '5예요.', 'ko 5예요');
  eq(ko('Share 12 into 3 equal groups.'), '12를 똑같은 3묶음으로 나눠요.', 'ko 12를');
  eq(ko('Omar wants a kite that costs $7.'), '오마르는 7달러짜리 연을 갖고 싶어요.', 'ko name 는');
  eq(ko('Compare the shells and the acorns.'), '조개껍데기와 도토리를 비교해요.', 'ko thing 와/를');
  eq(ko('Count by 2s until you reach 10.'), '10이 될 때까지 2씩 세어요.', 'ko 10이');
  eq(I.speakableL('ko', '7 × 8 = ?'), '7 곱하기 8은 얼마일까요?', 'ko speak eqq'); eq(I.speakableL('ko', '25 < 30'), '25는 30보다 작아요', 'ko speak lt');
  eq(I.speakableL('ko', '3/4'), '4분의 3', 'ko fraction'); eq(I.numberWords('ko', 1205), '천이백오', 'ko words');
  eq(I.parseVoiceL('ko', ['다음'], null, (x) => x).value, 'next', 'ko next');
  // Chinese (Dec 6, 2026): a sentence joined by 。 with no clip of its own plays its recorded parts; data things and ribbon
  // colours are clips of their own, so a pair of them never needs a recording of its own
  { const segs = (s) => I.segmentL('zh', s).map((p) => p.key);
    eq(segs('比較珠子和葉子。'), ['P:比較', 'P:珠子', 'P:和', 'P:葉子'], 'zh things are their own clips');
    eq(segs('藍色緞帶比綠色緞帶長。'), ['P:藍色', 'P:緞帶比', 'P:綠色', 'P:緞帶長'], 'zh colours are their own clips');
    const rec = new Set(['S:比較珠子和葉子', 'S:葉子少多少']), has = (k) => rec.has(k);
    eq(I.planL('zh', '比較珠子和葉子。葉子少多少？', has, ','), [['S:比較珠子和葉子'], ['S:葉子少多少']], 'zh plays the parts of a joined sentence');
    eq(I.planL('zh', '比較珠子和葉子。葉子多多少？', has, ','), null, 'zh a missing part still goes to the device voice');
    eq(I.segmentL('fr', 'Mets les billes et les coquilles ensemble.').map((p) => p.text), ['Mets les', 'billes', 'et les', 'coquilles', 'ensemble.'], 'fr things are their own clips');
    eq(I.segmentL('fr', 'Compare les cartes postales et les cartes.').map((p) => p.text), ['Compare les', 'cartes postales', 'et les', 'cartes'], 'fr longest thing first');
    eq(I.segmentL('ht', 'Mete mab yo ak kokiy yo ansanm.').map((p) => p.text), ['Mete', 'mab', 'yo ak', 'kokiy', 'yo ansanm.'], 'ht things are their own clips');
    eq(I.segmentL('ht', 'Mabèl ap konte.').length, 1, 'ht a thing inside another word is not split');
    eq(I.planL('es', 'Hola.Adiós.', (k) => k === 'S:hola' || k === 'S:adiós', ','), null, 'only 。！？ split this way'); }
  for (const l of ['es', 'fr', 'ht', 'zh']) for (const k of [1000, 1234, 4500, 20009, 99999]) eq(String(I.wordsNumber(l, I.numberChunksL(l, String(k)).join(l === 'zh' ? '' : ' '))), String(k), l + ' says ' + k);
}
console.log('Narration engine checks passed: ' + n);
