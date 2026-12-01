import assert from 'node:assert/strict';
import { protectPdfText, selectPdfPaintGlyphs } from '../src/main/pdfProtection.ts';
import { pdfTextBlocks } from '../src/main/pdfLayout.ts';
const item = (str, x, y = 40, size = 10, fontName = 'roman') => ({ str, fontName, transform: [size,0,0,size,x,y], width: str.length*5, height: size, dir: 'ltr', hasEOL: false });
const check = items => protectPdfText({ items, styles: {} }, null, items.map((item,index) => ({operator:index,text:item.str,color:[0,0,0]})), () => '', 3);
// PDF.js separates subscripts from their variable. Adjacent single-letter
// identifiers are not evidence of natural-language prose in a norm expression.
const norm = [item('∥',20),item('f',25),item('(',30),item('τ',35),item('j',40,38.5,7),item(')',45),item('−',50),
 item('f',55),item('(',60),item('τ',65),item('j',70,38.5,7),item('−',75,38.5,7),item('1',80,38.5,7),item(')',85),item('∥',90),item('2',95,38.5,7)];
const protectedNorm = check(norm);
assert.ok(protectedNorm.items.every(item => item.protection === 'math'), 'every norm glyph, including subscripts and punctuation, must be immutable');
assert.equal(protectedNorm.retained.size, norm.length);
for (const text of ['Energy is E = mc2', 'It is x = y.', '能量为 E = mc2。']) assert.throws(() => check([item(text,20)]), /mixed with unmarked prose/);
const styledProse=[item('drawn',20),item('i',50,40,10,'mono'),item('trajectories; the second reverses the roles',60)];
assert.ok(protectPdfText({items:styledProse,styles:{}},null,styledProse.map((i,index)=>({operator:index,text:i.str,color:[0,0,0]})),id=>id==='mono'?'Courier':'Times-Roman',20).items.every(i=>!i.protection),'a monospace word must not turn neighboring prose into code');
const inline=[item('Surrounding prose',0),item('f',85,40,10,'math'),item('(',90),item('t',95,40,10,'math'),item(')',100),item(' remains translatable',110)];
const inlineProtected=protectPdfText({items:inline,styles:{}},null,inline.map((i,index)=>({operator:index,text:i.str,color:[0,0,0]})),id=>id==='math'?'Subset+CMMI10':'Subset+CMR10',3);
assert.deepEqual(inlineProtected.items.map(i=>i.protection),[undefined,'math','math','math','math',undefined],'a Roman font reused by prose must still preserve every inline formula delimiter');
const header=[item('Mean (',0),item('±',40,40,10,'math'),item('SD',50),item(')',65),item('Mean rank',100)];
const headerProtected=protectPdfText({items:header,styles:{}},null,[{operator:1,text:'Mean (',color:[0,0,0]},{operator:2,text:'±',color:[0,0,0]},{operator:3,text:'SD)Mean rank',color:[0,0,0]}],id=>id==='math'?'Subset+CMSY10':'Times-Roman',25);
assert.deepEqual(headerProtected.items.map(i=>i.protection),[undefined,'math',undefined,undefined,undefined],'a statistics acronym in prose typeface must not freeze a table header');
const accented=[item('ordinary prose',0),item('˜',75,43,10,'roman'),item('C',75,40,10,'math'),item('another prose phrase',90)];
const accentedProtected=protectPdfText({items:accented,styles:{}},null,accented.map((i,index)=>({operator:index,text:i.str,color:[0,0,0]})),id=>id==='math'?'Subset+CMMI10':'Subset+CMR10',15);
assert.deepEqual(accentedProtected.items.map(i=>i.protection),[undefined,'math','math',undefined],'an accent over a mathematical variable remains immutable when the Roman typeface also has prose');
const hat=accented.map(i=>i.str==='˜'?{...i,str:'ˆ'}:i);
assert.equal(protectPdfText({items:hat,styles:{}},null,hat.map((i,index)=>({operator:index,text:i.str,color:[0,0,0]})),id=>id==='math'?'Subset+CMMI10':'Subset+CMR10',30).items[1].protection,'math','a spacing modifier letter hat is also a mathematical accent');
assert.equal(protectPdfText({items:[item('B',20)],styles:{}},null,[{operator:1,text:'B',color:[0,0,0]}],()=> 'Subset+CMSS10',29).items[0].protection,'math','a sans-serif Computer Modern matrix symbol has the same math-only font evidence');
assert.deepEqual([...selectPdfPaintGlyphs([{unicode:'F'},{unicode:'W'},-100,{unicode:'1'},{unicode:'2'},{unicode:'0'},{unicode:'–'}], [{operator:1,start:2,end:5}],text=>text)], [3,4,5]);
assert.throws(()=>selectPdfPaintGlyphs([{unicode:'12'}],[{operator:1,start:1,end:2}],text=>text),/indivisible glyph/);
assert.throws(()=>selectPdfPaintGlyphs([{unicode:'1'}],[{operator:1,start:0,end:2}],text=>text),/incomplete/);
const latinModern = [item('A separate paragraph', 0), item('(', 25, 80, 12, 'extension'),
  item('−', 35, 60, 10, 'symbols'), item('q', 40, 60, 10, 'italic'), item('3', 45, 63, 7, 'script'),
  item(')', 55, 80, 12, 'extension')];
const latinModernFonts = {roman: 'Subset+LMRoman10-Regular', extension: 'Subset+LMMathExtension10-Regular',
  symbols: 'Subset+LMMathSymbols10-Regular', italic: 'Subset+LMMathItalic10-Regular', script: 'Subset+LMRoman7-Regular'};
const latinModernProtected = protectPdfText({items:latinModern,styles:{}},null,
  latinModern.map((i,operator)=>({operator,text:i.str,color:[0,0,0]})),id=>latinModernFonts[id],1);
assert.deepEqual(latinModernProtected.items.map(i=>i.protection),[undefined,'math','math','math','math','math'],
  'Latin Modern stretchy delimiters and a detached script in a math-only Roman font belong to the equation');
const radical = [item('Compute the value', 0), item('√', 95, 40, 10, 'extension'),
  item('(tanh', 100), item('q', 125, 40, 10, 'italic'), item(')', 130), item('then proceed', 138)];
const protectedRadical = protectPdfText({items:radical,styles:{}},null,
  radical.map((i,operator)=>({operator,text:i.str,color:[0,0,0]})),id=>latinModernFonts[id],1);
assert.deepEqual(protectedRadical.items.map(i=>i.protection),[undefined,'math','math','math','math',undefined],
  'a Roman hyperbolic function under a radical retains the whole formula and leaves both prose sides writable');
const stacked = [item('A duration in minutes',0,180),item('min',0,160),item('5 min',30,140),
  item('lim',70,100),item('k',68,93,7,'italic'),item('→',74,93,7,'symbols'),item('∞',82,93,7,'symbols'),
  item('a',94,100,10,'italic'),item('lim',120,55),item('j',137,48,7,'italic'),item('b',144,55,10,'italic')];
const protectedStack = protectPdfText({items:stacked,styles:{}},null,
  stacked.map((i,operator)=>({operator,text:i.str,color:[0,0,0]})),id=>latinModernFonts[id],1);
assert.deepEqual(protectedStack.items.map(i=>i.protection),
  [undefined,undefined,undefined,'math','math','math','math','math',undefined,'math','math'],
  'a centered lower limit and a neighboring operand protect the stacked operator without freezing unrelated labels');
assert.deepEqual(protectedStack.items[3].paintOperations,[3]);
assert.ok(protectedStack.retained.has(3),'the Roman operator must keep its original paint');
const matrix = [item('Unrelated heading',0), item('\uf8eb',20,90,10,'extension'), item('\uf8ec',20,76,10,'extension'),
  item('\uf8ed',20,68,10,'extension'), item('β',31,82,10,'italic'), item('4',64,59), item('9',84,59),
  item('\uf8f6',108,90,10,'extension'), item('\uf8f7',108,76,10,'extension'), item('\uf8f8',108,68,10,'extension'), item('7',129,59)];
const protectedMatrix = protectPdfText({items:matrix,styles:{}},null,
  matrix.map((i,operator)=>({operator,text:i.str,color:[0,0,0]})),id=>latinModernFonts[id],1);
assert.deepEqual(protectedMatrix.items.slice(5,7).map(i=>i.protection),['math','math'], 'assembled side delimiters protect separated matrix entries');
assert.equal(protectedMatrix.items.at(-1).protection,undefined,'a number outside the closing delimiter stays independent');

const mergedItems = [item('Value', 0), item('q',32,40,10,'italic'), item('3',37,43,7,'script'), item('= 8. A new instruction',45)];
const mergedPaints = ['Value','q','3','= 8','. A new instruction'].map((text,operator)=>({operator,text,color:[0,0,0],
  origin:[[0,40],[32,40],[37,43],[45,40],[65,40]][operator]}));
const split = protectPdfText({items:mergedItems,styles:{}},null,mergedPaints,id=>latinModernFonts[id],1);
assert.deepEqual(split.items.slice(-2).map(i=>[i.str,i.transform[4],i.protection,i.paintOperations]),
  [['= 8',45,'math',[3]],['. A new instruction',65,undefined,[4]]], 'original paint origins split PDF.js merged math and prose');
assert.throws(()=>protectPdfText({items:mergedItems,styles:{}},null,mergedPaints.map((p,i)=>i===4?{...p,origin:[65,80]}:p),
  id=>latinModernFonts[id],1),/mixed with unmarked prose/, 'a contradictory paint baseline cannot split a text item');
assert.equal(check([item('10.4321/12.345.', 10)]).items[0].protection,undefined,'a numeric DOI remains a citation instead of tripping the formula detector');
assert.ok(check([item('10.4321/AB-1234.', 10),item('URL', 88)]).items.every(i=>!i.protection),'a DOI stays in prose even beside an uppercase citation label');
assert.equal(check([item('12.35/7.82', 10)]).items[0].protection,'math','an ordinary numeric division remains math');
const power = [
  {...item('The chamber pressure reaches 25', 20, 100), width: 158},
  {...item('−', 178, 104.6, 6, 'symbols'), width: 4},
  {...item('7', 182, 104.6, 6, 'script'), width: 3},
  {...item('.', 185.2, 100), width: 3},
];
const powerPaint = [
  {text:'The chamber pressure reaches',origin:[20,100]},
  {text:'25',origin:[168,100]},
  {text:'−',origin:[178,104.6]},
  {text:'7',origin:[182,104.6]},
  {text:'.',origin:[185.2,100]},
].map((paint,operator)=>({...paint,operator,color:[0,0,0]}));
const powerRuns = protectPdfText({items:power,styles:{}},null,powerPaint,id=>latinModernFonts[id],1);
assert.deepEqual(powerRuns.items.map(run=>[run.str.trim(),run.protection]),
  [['The chamber pressure reaches',undefined],['25','math'],['−','math'],['7','math'],['.',undefined]]);
const powerBlocks = pdfTextBlocks(powerRuns.items,{transform:[1,0,0,-1,0,400],width:300,height:400},1,undefined,{visualRowsOnly:true});
assert.equal(powerBlocks.length,1,'a numeric power and the sentence punctuation stay on one source row');
assert.deepEqual(powerBlocks[0].inlineProtections.map(node=>node.paintOperations),[[1,2,3]]);
assert.deepEqual(powerBlocks[0].proseSegments.map(segment=>segment.text.trim()),['The chamber pressure reaches','.']);
const displaced = power.map((run,index)=>index===1||index===2?{...run,transform:[...run.transform.slice(0,4),run.transform[4]+15,run.transform[5]]}:run);
assert.equal(protectPdfText({items:displaced,styles:{}},null,powerPaint,id=>latinModernFonts[id],1).items[0].str,power[0].str,
  'a raised number with a horizontal gap does not claim the neighboring base');
console.log('PDF split mathematical glyph runs retain every formula glyph without freezing mixed prose');
