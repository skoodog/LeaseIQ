// Local topic routing. Use bounded, word-level rules, with specific intents
// ahead of general terms like "payment", "rate", "save" and "dealer".
function normalize(input) {
  return String(input ?? '').slice(0, 1200).normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/&/g, ' and ').replace(/[^a-z0-9$%]+/g, ' ').trim();
}

const rules = [
  ['negotiate', /\b(?:quick (?:quot|offer|compar)|compare (?:two|2|dealer) (?:quotes|offers)|negotiat(?:e|ion) (?:a lease|desk|tool)|payment ceiling|which payment is better)/],
  ['request', /\b(?:get quotes|request (?:a |an )?(?:written |lease )?(?:quote|offer)|message (?:a |the )?dealer|email (?:the )?dealers?|quote request)\b/],
  ['signCheck', /\b(?:pin (?:a |my |the )?(?:deal|offer|quote)|signing (?:check|day)|contract (?:changed|check)|changed (?:the |my )?(?:contract|terms))\b/],
  ['tour', /\b(?:tours?|walk ?through|guided (?:guide|demo|visit)|walk (?:us|me) (?:through|thru)|show (?:me|us) around|take (?:me|us) around|guide (?:me|us) through|step by step|how does (?:this app|lease ?(?:dial|iq)) work)\b/],
  ['map', /\b(?:site ?map|map|contents|all (?:topics|sections|screens|features|tools)|topic (?:list|index)|menu|navigation|what can (?:you|i) (?:help|ask|do|show|answer)|what (?:topics|features|parts of the app)|what can this (?:app|site) do|what do you (?:cover|know))\b/],

  // These tools often contain broad terms like "compare", "payment" and "rate".
  ['audit', /\b(?:implied (?:rate|mf|money factor)|lease audit|worksheet (?:check|reader|audit)|(?:check|audit|upload|read|scan|paste|load|import|review|verify|photo|copy|from|on) .{0,32}work ?sheet|(?:find|derive|back out|calculate|reverse engineer) (?:my |the )?(?:mf|money factor))\b/],
  ['loans', /\b(?:bank|credit union|dealer loan|dealer financing|pre ?approval|compare loans|bank rates?)\b/],
  ['early', /\b(?:refinanc\w*|holding period|hold (?:my |the )?(?:car|vehicle)|how long (?:to |should i )?keep|early (?:buy ?out|payoff|purchase)|(?:buy|pay off|purchase) (?:the car |it |my lease )?(?:now|early|before|or wait)|buy ?out (?:timing|loan|rate|apr|financing)|(?:bank|credit union) (?:vs|versus|or) dealer|dealer (?:financing )?(?:vs|versus|or) (?:a )?(?:bank|credit union)|dealer (?:financing|rates?) .{0,25}(?:best|better|bank|cheaper))\b/],
  ['swap', /\b(?:rate (?:vs|versus|for|or) (?:a )?(?:lower )?price|price (?:vs|versus|or) (?:rate|money factor)|higher (?:mf|money factor)|(?:higher rate|money factor|mf|rate)\b.{0,40}\b(?:worth it|trade ?off|lower price|discount|price cut)|(?:trade|give|concede|offset|accept)\b.{0,28}\b(?:mf|money factor|higher rate))\b/],
  ['strategy', /\b(?:payment strategy|effective monthly(?: payment| cost)?|(?:pv|npv) (?:equivalent|of (?:my |the )?(?:das|cash|signing|down payment))|signing cash|(?:das|signing|cash down|up ?front)\b.{0,36}\b(?:add|adds|per month|pv|npv|monthly))\b/],
  ['waterfall', /\b(?:waterfall|dealer profit (?:model|breakdown)|profit bridge|sources of dealer profit)\b/],
  ['resale', /\b(?:return or buy|buy or return|lease end (?:equity|value)|brand (?:average|comparison|trends?|retention|value)|(?:resale|value retention|retained value|depreciation)\b.{0,32}\b(?:bid|trends?|curves?|chart|brands?|comparison)|(?:compare|net|estimated net)\b.{0,24}\b(?:resale|retention|brands?)|buy and sell|sell (?:it|the car) (?:back|at)|equity at (?:the )?(?:lease )?end)\b/],
  ['factor', /\b(?:where|who)\b.{0,40}\b(?:buy rate|money factor|mf)\b/],

  // What the other side might say.
  ['required', /\b(?:mandatory|obligatory|compulsory|non ?optional|cannot remove|cant remove|have to (?:buy|take|pay for|purchase)|must (?:buy|take|purchase)|wont remove|wont take off|opt out|factory installed|already installed)\b|\b(?:required|require|requires|optional|need|force|forced)\b.*\b(?:package|maintenance|coverage|warranty|protection|add ?ons?|gap|service|extras?|tint|products?|accessories)\b|\b(?:package|maintenance|coverage|warranty|add ?ons?|gap|service|protection|extras?|lender|bank)\b.*\b(?:required|requires|optional|have to|included by default)\b|^is (?:that|it|this) required$/],
  ['monthlyPitch', /\b(?:what|which|how much)\b.*\b(?:monthly payment|payment|per month|a month)\b.*\b(?:want|looking for|comfortable|like|need|afford|fit|work for)\b|\b(?:they|he|she|salesperson|salesman|rep|manager|dealer|sales|seller)\b.*\b(?:asking|asks?|wants?|keeps?|focused?|only|talks?|pushing|says?|said|told|quoted me only)\b.*\b(?:payment|monthly|budget|per month|a month|afford)\b|\b(?:tell|share|reveal|give)\b.*\b(?:them|dealer|salesperson|him|her)\b.*\b(?:budget|payment|monthly)\b|\b(?:monthly only|only (?:the )?(?:payment|monthly)|what (?:is |do you want )?your (?:monthly )?budget|(?:want|looking for|trying to be|comfortable) (?:to pay |with )?(?:a |per )?month|monthly pitch|payment packing|whats your (?:monthly )?budget|shop by payment)\b/],
  ['pressure', /\b(?:pressure|pressuring|pushing me|pushy|rush(?:ed|ing)?|ends? today|last chance|today only|only (?:good |available |valid )?(?:today|tonight)|expires? (?:today|tonight|in an hour)|right now or|take it or leave it|sign (?:right )?(?:now|today|immediately)|walk away|leave the dealership|refus(?:e|es|ed|ing)|wont (?:budge|show|share|give|tell|provide|let|put|negotiate|lower|move)|said no|say no|says no|last one|someone else|other buyer|best (?:and final|we can do|i can do)|non ?negotiable)\b/],
  ['final', /\b(?:before (?:i |we )?(?:sign|signing|agree|accept|leave|commit|pay)|ready to sign|final (?:check|quote|review|steps?|contract|paperwork|numbers|document)|sign (?:the|this|my) (?:contract|lease|agreement|papers)|fine print|paperwork|lease agreement|checklist|review (?:the |my )?contract|should i (?:sign|accept)|finance office|f and i office|delivery day)\b/],
  ['dealer', /\b(?:dealer (?:view|mode|screen|sheet|presentation)|share (?:my|this|a|the) (?:quote|deal|lease)|salesperson view|private view|hide (?:my|the)|show (?:it |this |that |the quote |the numbers |my screen )?(?:to )?(?:the |a |my )?(?:dealer|seller|salesperson|salesman|sales rep|them)|share .*with (?:the |a |my )?(?:dealer|salesperson|seller|them)|hand .*phone|before (?:dealer )?credits)\b/],
  ['export', /\b(?:export|download|csv|spreadsheet|excel|print|printable|pdf|save as pdf)\b/],
  ['sources', /\b(?:sources?|source data|data (?:from|sources?|age|quality)|how (?:old|current|accurate|fresh|reliable|often)\b.*\b(?:data|information|numbers|prices?|offers?|invoices?|listings?|sources?|estimates?|updated|credits?)|where (?:did|do|does|are) .*\b(?:come from|get|from|find this data|sourced)|photo credits?|image credits?|attribution|last (?:verified|updated|checked)|real time|live data|assumptions|methodology)\b/],
  ['optimizer', /\b(?:optim(?:ize|ise|izer|iser|izing|ising|ization|isation)|best combination|dealer (?:cost )?floor|price floor|minimum (?:dealer )?profit|break ?even price|lowest (?:possible )?(?:selling )?price|profit (?:buffer|cushion)|dealer cushion|effective dealer cost)\b/],
  ['saved', /\b(?:save|bookmark) (?:a |my |the |this |that |current |new |another )*(?:counter ?offer|offer|comparison|comparable|scenario)\b/],
  ['counter', /\b(?:counter(?:s|ed|ing)?(?: ?offers?)?|negotia(?:te|tion|ting) (?:a |the |my )?(?:selling )?price|what (?:price )?(?:should|can|do|would) (?:i|we|you) (?:offer|bid)|(?:build|make|send|write|copy|compose|draft) (?:me |them )?(?:a |an |the |my |new )*(?:offer|response|reply|bid)|what (?:do|should|can) i (?:say|text|send) (?:back|in response)|(?:what|how much) (?:should|can|do) (?:i|we) (?:offer|bid)|(?:what price|what number|how much) (?:should|do|can) (?:i|we) ask for|target price|selling price target|talk them down)\b/],
  ['worksheet', /\b(?:work ?sheet|itemi[sz]ed|written (?:quote|estimate)|in writing|quote (?:request|template)|ask for (?:a |the )?quote|(?:request|get) (?:a |an |the )?(?:full |initial |first |lease )?quote|what (?:information|details|numbers|documents|figures) (?:should|do|will) (?:i|we) (?:need|ask|get|request)|what (?:do|should|can) i ask (?:them |(?:the |a )?dealer )?for)\b/],
  ['prepare', /\b(?:prepar(?:e|ation|ing)|before (?:going|visiting|shopping|negotiating|i go|i talk|i visit|i walk)|first visit|at (?:the|a) dealership|going to (?:the|a) dealer|dealership visit|conversation starter|start (?:a |the )?(?:conversation|negotiation)|talk(?:ing)? (?:with|to) (?:the |a |my )?(?:dealer|salesperson|seller)|open (?:the )?conversation)\b/],

  // Shopping, financing and the quote itself.
  ['chart', /\b(?:charts?|graphs?|trends?|timeline|over time|cash ?flows?|plots?|lines|curves?)\b/],
  ['compare', /\b(?:compare|comparing|comparison|comparisons|side by side|apples to apples|which (?:deal|offer|quote|lease)|(?:two|three|four|[234]) (?:deals|quotes|leases|offers)|versus|vs)\b/],
  ['saved', /\b(?:saved|saving|save) (?:as |a |my |the |this |that |current |new |another )*(?:deals?|scenarios?|quotes?|offer|comparables?|estimate|lease|progress|changes|work)|\b(?:saved|bookmark|retrieve|reopen|restore|delete|remove a deal|local storage|stored|where did (?:my|our) (?:deal|quote|saved|data).*go|privacy|private data)\b|\b(?:how (?:do|can) i save|save it|save|save this|comparables?)$/],
  ['discount', /\b(?:discount(?:ing|ed)? (?:rate|value|margin|profit|cash|cost|dollars|payments)|discounting|opportunity cost|time value|net present|present (?:day )?value|pv|npv|todays dollars|future (?:dollars|value|payments)|tvm|cost of capital|annual return|worth today)\b/],
  ['breakdown', /\b(?:cap(?:itali[zs]ed)? (?:costs?|reduction)|gross cap|adjusted cap)\b/],
  ['inventory', /\b(?:floor ?plan|inventory|days? (?:in stock|on (?:the )?lot|on (?:the )?ground)|on (?:their|the) lot|lot (?:age|cost)|holding cost|carrying cost|carrying charges|dealer financing (?:cost|assistance)|stock (?:days|financing|rate|cost))\b/],
  ['holdback', /\b(?:hold ?backs?|dealer (?:cash|credits?|rebates?|incentives?|bonus(?:es)?)|hidden (?:incentives|credits|money|profit)|manufacturer (?:to dealer|assistance)|back end (?:money|profit)|after credits|other credits)\b/],
  ['invoice', /\b(?:invoices?|wholesale|dealer(?:s)? (?:cost|paid|pays?)|what (?:did|does|would) (?:the |a )?dealer pay|how much (?:did|does) (?:they|the dealer) pay|cost to the dealer|cost unknown)\b/],
  ['incentives', /\b(?:incentives?|rebates?|loyalty|conquest|bonus cash|lease cash|customer cash|military|college grad(?:uate)?|qualify|eligib(?:le|ility)|stack(?:ing|able)?|combine (?:these |the )?(?:offers|discounts)|credits?|cash back|double count)\b/],
  ['good', /\b(?:good|fair|bad|great|competitive|reasonable|decent|terrible) (?:lease |dealer )?(?:price|deal|offer|quote|lease)\b|\b(?:offer|deal|quote) (?:any )?(?:good|fair|bad|competitive|worth it)\b/],
  ['taxes', /\b(?:include[sd]?|including|excluding|exclude[sd]?|before|after) (?:sales )?tax(?:es)?\b/],
  ['offers', /\b(?:offers?|specials?|deals near|ads?|advertis(?:ed|ement|ements|ing)|promos?|promotions?|zip(?:code)?|local deals|national deals|deals in|current deals|available deals|lease deals|find deals)\b/],
  ['vehicle', /\b(?:vehicles?|cars?|model|trim|vin|make and model|catalog|library|nhtsa|sticker|photos?|images?|custom|change model|select model)\b.*\b(?:selection|search|catalog|missing|photo|image|lookup|library|not listed|unavailable|not there)\b|\b(?:pick|choose|change|find|custom|select|search|switch|look up|enter|add|missing|another|different)\b.*\b(?:vehicles?|cars?|models?|trims?|brands?|make|suv|truck)\b|^(?:my )?(?:vehicle|car|vehicles|cars|model|trim|vin|catalog|library|nhtsa|photos?|images?|custom vehicle|make and model|vehicle picker|vehicle search|vehicle lookup|model year)$/],
  ['trade', /\b(?:trade(?:s|d|in|ins)?|trading|negative equity|positive equity|upside down|underwater|owe more|payoff|previous (?:car|loan)|prior (?:debt|loan)|rolled over|old (?:car|loan))\b/],
  ['maintenance', /\b(?:maintenance|maintain|warrant(?:y|ies)|service (?:contract|plan|package|cost)|oil changes?|packages?|add ?ons?|extras?|protection|tire and wheel|gap (?:coverage|insurance)|extended service|tint|ceramic|accessories)\b/],
  ['mileage', /\b(?:miles?|mileage|mileages|mi yr|mpy|overage|overages|annual allowance|driv(?:e|ing) (?:too much|more)|go over|excess mileage)\b/],
  ['return', /\b(?:disposition|wear|damage|termination|early exit|turn ?in|give (?:it|the car) back|return(?:ing)? (?:the|my|this|a) (?:car|vehicle|lease)|buy ?out|buy (?:it|the car) (?:out|at)|purchase option|get out of|return (?:fee|charge|cost)|when .*lease ends)\b|^return$/],
  ['residual', /\b(?:residuals?|rv|guaranteed value|contract (?:end )?value|end value|residualized)\b/],
  ['depreciation', /\b(?:depreciat(?:e|es|ed|ion|ing)|resale|retention|retained|market value|value (?:loss|at return)|worth (?:in|at|after)|lose value|drop in value)\b/],
  ['return', /\b(?:lease end|end of (?:my |the |a )?lease|early return|turning it in|return (?:it|my lease))\b/],
  ['factor', /\b(?:money ?factors?|mf|buy rate|base rate|lender rate|better rate|lower rate|higher rate|interest charges?|mark ?ups?|apr|finance (?:charge|rate)|rent (?:charge|fee)|interest (?:rate|charge)|lease rate|rate mark ?up|rate sheet|2400|2 400)\b|^(?:my |the )?(?:rate|interest|financing)$/],
  ['taxes', /\b(?:tax|taxes|taxed|taxable|taxation|sales tax|vat)\b/],
  ['fees', /\b(?:fees?|doc(?:umentation)? fee|registration|acquisition|dealer prep|documentation|title charges?|junk charges?|rolled in|roll in|hidden charges?)\b/],
  ['signing', /\b(?:das|signing|drive ?off|down ?payment|down payments|money down|cash down|put down|put more down|put less down|up ?front|first (?:months? )?(?:payment|installment)|due today|zero down|0 down|nothing down|sign and drive|cap(?:italized)? (?:cost )?reduction|cash due|security deposits?|delayed payment|deferred)\b/],
  ['budget', /\b(?:budgets?|afford(?:able|ability)?|target payment|payment (?:goal|target|limit|cap)|maximum (?:monthly )?payment|stay under|can i get (?:it |this )?(?:to|under)|(?:under|below|at most) \$?\d+|\$?\d+ (?:monthly|a month|per month|per mo|mo))\b/],
  ['payment', /\b(?:doesnt match|dont match|payment gap|mismatch|payment difference|quote higher|payment higher|higher than|discrepancy|doesnt add up)\b/],
  ['term', /\b(?:term|duration|length|shorter lease|longer lease|how long|months?|(?:12|18|24|27|30|33|36|39|42|48|54|60) mo)\b/],
  ['chart', /\b(?:break ?even|lease owner|lessor|combined|perspective|discounted vs nominal)\b/],
  ['profits', /\b(?:profits?|margins?|dealers? economics|gross|reserve|what (?:they|the dealer) make|how much .*mak(?:e|ing)|what(?:s| is) in it for them)\b/],
  ['savings', /\b(?:savings|save money|save more|save \$?\d+|spend less|better (?:price|deal)|lower (?:my |the |this )?(?:monthly )?(?:payments?|cost|bill)|reduce|cheaper|too (?:high|expensive)|pay less|cut (?:my )?costs?|how much (?:could|can|will|would) i save|bring .*down|get .*lower|negotiate|negotiating|negotiation)\b/],
  ['price', /\b(?:msrp|sticker|selling price|sales price|retail price|ask(?:ing)? price|purchase price|discount|negotiated price|vehicle price|sale price|price|pricing)\b/],
  ['breakdown', /\b(?:break ?down|where (?:my|your) money|where does .*money go|all in|total (?:lease |cash )?(?:cost|payments?|spend)|true cost|total outlay|effective (?:monthly |per month )?(?:cost|payment)|overall cost|capitalized|cap cost|cap(?:italised)? cost|amortization|pay in total|cost through return|real cost|full cost|actually pay)\b/],
  ['payment', /\b(?:payment|payments|monthly|calculator|calculate|mismatch|match|quote check|quoted|quote higher|different than|different from|discrepancy|numbers dont|doesnt add up)\b/],
  ['good', /\b(?:good|fair|great|bad|reasonable|decent|competitive|rip ?off|overpaying|overcharging|worth it|evaluate|how (?:is|does) (?:my|this) (?:deal|lease|quote)|rate my (?:deal|lease|quote)|deal score|red flags?|am i getting)\b/],
  ['start', /\b(?:get(?:ting)? started|start|begin|first step|where do i go|how to use|how do i use|new to|basics|help|home|dashboard|dials?|controls?|introduction|teach me|what is a lease|how does leasing work|how does a lease work|whats next|next step)\b/],
  ['greeting', /^(?:(?:hi|hello|hey|yo|hiya|howdy|thanks|thank you|good morning|good evening|good afternoon|sup)\b[ !]*)+(?:coach|there|bot|helper|lease ?(?:dial|iq))?$/]
];

const topics = new Set(rules.map(([key])=>key));
const followUp = /^(?:(?:and|but|so|ok|okay|please) )?(?:(?:can|could|would) you )?(?:why|how|where|how much|explain(?: more| that| this| it| again)?|show me(?: how| where| that)?|what about (?:that|this|it)|what (?:does|is) (?:that|this|it)(?: mean| for| worth)?|what do i say|what should i (?:say|ask|do)|is (?:it|that) negotiable|can i negotiate (?:it|that)|how (?:does|do|can|is) (?:it|that|this|i) (?:work|calculated|change it|affect (?:me|this|my payment)|use it|find it)|(?:tell me |say )?more|more details|go on|give me an example|example)$/;
export function intent(text, previous='') {
  const q=normalize(text);
  if (!q) return 'unknown';
  if (followUp.test(q) && topics.has(previous) && !['greeting','map','tour'].includes(previous)) return previous;
  if (/^(?:(?:hi |hey |hello )?good (?:morning|evening|afternoon))$/.test(q)) return 'greeting';
  for (const [key,rule] of rules) if (rule.test(q)) return key;
  if (/\b(?:what (?:do|should|can) i (?:say|ask)|dealership|salesperson|dealer|salesman)\b/.test(q)) return 'prepare';
  if (/\b(?:quote|my deal|this deal)\b/.test(q)) return 'good';
  return 'unknown';
}
